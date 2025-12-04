package com.ptbox.challenge.service

import com.ptbox.challenge.dto.ScanRequest
import com.ptbox.challenge.dto.ScanUpdateMessage
import com.ptbox.challenge.entity.Scan
import com.ptbox.challenge.entity.ScanStatus
import com.ptbox.challenge.repository.ScanRepository
import com.ptbox.challenge.repository.ScanResultRepository
import java.time.Instant
import org.slf4j.LoggerFactory
import org.springframework.messaging.simp.SimpMessagingTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class ScanService(
        private val scanRepository: ScanRepository,
        private val scanResultRepository: ScanResultRepository,
        private val scanExecutorService: ScanExecutorService,
        private val messagingTemplate: SimpMessagingTemplate
) {
    private val logger = LoggerFactory.getLogger(ScanService::class.java)

    @Transactional
    fun initiateScan(request: ScanRequest): Scan {
        val scan =
                Scan(
                        domain = request.domain.lowercase().trim(),
                        tool = request.tool,
                        status = ScanStatus.PENDING,
                        startTime = Instant.now(),
                        sources = request.sources,
                        limit = request.limit,
                        passive = request.passive ?: true,
                        timeout = request.timeout
                )

        val savedScan = scanRepository.save(scan)
        logger.info(
                "Created scan ${savedScan.id} for domain ${savedScan.domain} using ${savedScan.tool}"
        )

        // Start async scan execution in separate service (allows @Async to work)
        scanExecutorService.executeScanAsync(savedScan.id)

        return savedScan
    }

    fun getAllScans(): List<Scan> {
        return scanRepository.findAllByOrderByStartTimeDesc()
    }

    fun getScanById(id: Long): Scan? {
        return scanRepository.findById(id).orElse(null)
    }

    @Transactional
    fun cancelScan(scanId: Long): Boolean {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return false

        if (scan.status != ScanStatus.RUNNING && scan.status != ScanStatus.PENDING) {
            return false
        }

        // Stop Docker container if running
        scanExecutorService.cancelScan(scanId)

        scan.status = ScanStatus.CANCELLED
        scan.endTime = Instant.now()
        scanRepository.save(scan)

        sendUpdate(scanId, ScanStatus.CANCELLED, scan.progress, "Scan cancelled by user")

        return true
    }

    @Transactional
    fun deleteScan(scanId: Long): Boolean {
        val scan = scanRepository.findById(scanId).orElse(null) ?: return false

        // Cancel if running
        if (scan.status == ScanStatus.RUNNING) {
            cancelScan(scanId)
        }

        scanRepository.delete(scan)
        return true
    }

    private fun sendUpdate(
            scanId: Long,
            status: ScanStatus,
            progress: Int,
            message: String?,
            resultCount: Int = 0
    ) {
        val update =
                ScanUpdateMessage(
                        scanId = scanId,
                        status = status,
                        progress = progress,
                        message = message,
                        resultCount = resultCount
                )
        messagingTemplate.convertAndSend("/topic/scans/$scanId", update)
        messagingTemplate.convertAndSend("/topic/scans", update)
    }
}
