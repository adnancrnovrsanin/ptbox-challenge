package com.ptbox.challenge.service

import com.ptbox.challenge.dto.ScanUpdateMessage
import com.ptbox.challenge.entity.OsintTool
import com.ptbox.challenge.entity.ScanResult
import com.ptbox.challenge.entity.ScanStatus
import com.ptbox.challenge.repository.ScanRepository
import com.ptbox.challenge.repository.ScanResultRepository
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap
import org.slf4j.LoggerFactory
import org.springframework.messaging.simp.SimpMessagingTemplate
import org.springframework.scheduling.annotation.Async
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class ScanExecutorService(
        private val scanRepository: ScanRepository,
        private val scanResultRepository: ScanResultRepository,
        private val dockerService: DockerService,
        private val outputParserService: OutputParserService,
        private val messagingTemplate: SimpMessagingTemplate
) {
    private val logger = LoggerFactory.getLogger(ScanExecutorService::class.java)
    private val runningScans = ConcurrentHashMap<Long, String>() // scanId -> containerId

    @Async
    fun executeScanAsync(scanId: Long) {
        try {
            executeScan(scanId)
        } catch (e: Exception) {
            logger.error("Error executing scan $scanId: ${e.message}", e)
            updateScanStatus(scanId, ScanStatus.FAILED, e.message)
        }
    }

    fun executeScan(scanId: Long) {
        // Get scan info (without transaction - just read)
        val scanInfo =
                getScanInfo(scanId) ?: throw IllegalArgumentException("Scan not found: $scanId")

        // Check if Docker is available
        if (!dockerService.isDockerAvailable()) {
            logger.warn("Docker not available, using mock results for scan $scanId")
            executeMockScan(scanId, scanInfo)
            return
        }

        try {
            // Update status to running
            updateScanToRunning(scanId)
            sendUpdate(scanId, ScanStatus.RUNNING, 0, "Starting scan...")

            val options = buildOptionsFromInfo(scanInfo)

            val output =
                    dockerService.runContainer(
                            tool = scanInfo.tool,
                            domain = scanInfo.domain,
                            options = options,
                            outputCallback = { line ->
                                logger.debug("Scan $scanId output: $line")
                                sendUpdate(scanId, ScanStatus.RUNNING, null, line)
                            },
                            progressCallback = { progress ->
                                sendUpdate(scanId, ScanStatus.RUNNING, progress, "Scanning...")
                            }
                    )

            // Parse results
            val results = outputParserService.parseOutput(scanInfo.tool, output, scanInfo.domain)

            // Save results in a transaction
            completeScan(scanId, output, results)

            sendUpdate(
                    scanId,
                    ScanStatus.COMPLETED,
                    100,
                    "Scan completed. Found ${results.size} results.",
                    results.size
            )

            logger.info("Scan $scanId completed with ${results.size} results")
        } catch (e: Exception) {
            logger.error("Scan $scanId failed: ${e.message}", e)
            failScan(scanId, e.message)
            sendUpdate(scanId, ScanStatus.FAILED, 0, "Scan failed: ${e.message}")
        } finally {
            runningScans.remove(scanId)
        }
    }

    // Data class to hold scan info without keeping entity attached
    private data class ScanInfo(
            val id: Long,
            val domain: String,
            val tool: OsintTool,
            val sources: String?,
            val limit: Int?,
            val passive: Boolean,
            val timeout: Int?
    )

    @Transactional(readOnly = true)
    private fun getScanInfo(scanId: Long): ScanInfo? {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return null
        return ScanInfo(
                id = scan.id,
                domain = scan.domain,
                tool = scan.tool,
                sources = scan.sources,
                limit = scan.limit,
                passive = scan.passive,
                timeout = scan.timeout
        )
    }

    @Transactional
    fun updateScanToRunning(scanId: Long) {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return
        scan.status = ScanStatus.RUNNING
        scanRepository.save(scan)
    }

    @Transactional
    fun completeScan(scanId: Long, output: String, results: List<ScanResult>) {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return
        scan.rawOutput = output
        scan.status = ScanStatus.COMPLETED
        scan.endTime = Instant.now()
        scan.progress = 100

        // Save scan first
        scanRepository.save(scan)

        // Save results with scan reference
        results.forEach { result ->
            result.scan = scan
            scanResultRepository.save(result)
        }
    }

    @Transactional
    fun failScan(scanId: Long, errorMessage: String?) {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return
        scan.status = ScanStatus.FAILED
        scan.endTime = Instant.now()
        scan.errorMessage = errorMessage
        scanRepository.save(scan)
    }

    private fun executeMockScan(scanId: Long, scanInfo: ScanInfo) {
        logger.info("Executing mock scan for ${scanInfo.domain}")

        updateScanToRunning(scanId)
        sendUpdate(scanId, ScanStatus.RUNNING, 0, "Starting mock scan...")

        // Simulate scanning progress
        for (progress in listOf(10, 25, 50, 75, 90)) {
            Thread.sleep(500)
            sendUpdate(scanId, ScanStatus.RUNNING, progress, "Scanning...")
        }

        // Generate mock results based on the tool
        val mockOutput = generateMockOutput(scanInfo.tool, scanInfo.domain)
        val results = outputParserService.parseOutput(scanInfo.tool, mockOutput, scanInfo.domain)

        // Save in transaction
        completeScan(scanId, mockOutput, results)

        sendUpdate(
                scanId,
                ScanStatus.COMPLETED,
                100,
                "Mock scan completed. Found ${results.size} results.",
                results.size
        )

        logger.info("Mock scan $scanId completed with ${results.size} results")
    }

    private fun generateMockOutput(tool: OsintTool, domain: String): String {
        return when (tool) {
            OsintTool.THE_HARVESTER ->
                    """
                *******************************************************************
                *  _   _                                            _             *
                * | |_| |__   ___    /\  /\__ _ _ ____   _____  ___| |_ ___ _ __  *
                * | __|  _ \ / _ \  / /_/ / _` | '__\ \ / / _ \/ __| __/ _ \ '__| *
                * | |_| | | |  __/ / __  / (_| | |   \ V /  __/\__ \ ||  __/ |    *
                *  \__|_| |_|\___| \/ /_/ \__,_|_|    \_/ \___||___/\__\___|_|    *
                *                                                                 *
                * theHarvester 4.4.0                                              *
                *******************************************************************

                [*] Target: $domain
                
                [*] Searching CRTsh
                [*] Searching DNSDumpster
                
                [*] Emails found: 3
                ------------------
                admin@$domain
                info@$domain
                support@$domain
                
                [*] Hosts found: 5
                ------------------
                www.$domain
                mail.$domain
                api.$domain
                dev.$domain
                staging.$domain
                
                [*] IPs found: 3
                ------------------
                192.168.1.1
                10.0.0.1
                172.16.0.1
            """.trimIndent()
            OsintTool.AMASS ->
                    """
                $domain
                www.$domain
                mail.$domain
                api.$domain
                cdn.$domain
                
                The enumeration has finished
            """.trimIndent()
        }
    }

    private fun buildOptionsFromInfo(scanInfo: ScanInfo): Map<String, Any> {
        val options = mutableMapOf<String, Any>()

        when (scanInfo.tool) {
            OsintTool.THE_HARVESTER -> {
                scanInfo.sources?.let { options["sources"] = it }
                scanInfo.limit?.let { options["limit"] = it }
                options["timeout"] = scanInfo.timeout ?: 600 // seconds
            }
            OsintTool.AMASS -> {
                options["passive"] = scanInfo.passive
                options["timeout"] = scanInfo.timeout ?: 10 // minutes
            }
        }

        return options
    }

    private fun sendUpdate(
            scanId: Long,
            status: ScanStatus,
            progress: Int?,
            message: String,
            resultCount: Int? = null
    ) {
        val update =
                ScanUpdateMessage(
                        scanId = scanId,
                        status = status,
                        progress = progress ?: 0,
                        message = message,
                        resultCount = resultCount ?: 0
                )
        messagingTemplate.convertAndSend("/topic/scans/$scanId", update)
        messagingTemplate.convertAndSend("/topic/scans", update)
    }

    @Transactional
    fun updateScanStatus(scanId: Long, status: ScanStatus, errorMessage: String?) {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return
        scan.status = status
        scan.errorMessage = errorMessage
        scan.endTime = Instant.now()
        scanRepository.save(scan)
        sendUpdate(scanId, status, 0, errorMessage ?: "Status updated")
    }

    fun cancelScan(scanId: Long): Boolean {
        val containerId = runningScans[scanId]
        if (containerId != null) {
            dockerService.stopContainer(containerId)
            runningScans.remove(scanId)
            return true
        }
        return false
    }

    fun registerRunningContainer(scanId: Long, containerId: String) {
        runningScans[scanId] = containerId
    }
}
