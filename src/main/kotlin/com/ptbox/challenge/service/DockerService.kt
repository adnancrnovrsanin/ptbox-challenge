package com.ptbox.challenge.service

import com.github.dockerjava.api.DockerClient
import com.github.dockerjava.api.async.ResultCallback
import com.github.dockerjava.api.command.PullImageResultCallback
import com.github.dockerjava.api.model.Frame
import com.github.dockerjava.api.model.HostConfig
import com.github.dockerjava.api.model.PullResponseItem
import com.ptbox.challenge.entity.OsintTool
import java.util.concurrent.TimeUnit
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class DockerService(private val dockerClient: DockerClient) {
    private val logger = LoggerFactory.getLogger(DockerService::class.java)

    fun pullImage(imageName: String) {
        logger.info("Pulling Docker image: $imageName")
        try {
            dockerClient
                    .pullImageCmd(imageName)
                    .exec(
                            object : PullImageResultCallback() {
                                override fun onNext(item: PullResponseItem?) {
                                    logger.debug("Pull progress: ${item?.status}")
                                    super.onNext(item)
                                }
                            }
                    )
                    .awaitCompletion(10, TimeUnit.MINUTES)
            logger.info("Successfully pulled image: $imageName")
        } catch (e: Exception) {
            logger.error("Failed to pull image $imageName: ${e.message}")
            throw e
        }
    }

    fun imageExists(imageName: String): Boolean {
        return try {
            dockerClient.listImagesCmd().withImageNameFilter(imageName).exec().isNotEmpty()
        } catch (e: Exception) {
            logger.warn("Error checking if image exists: ${e.message}")
            false
        }
    }

    fun runContainer(
            tool: OsintTool,
            domain: String,
            options: Map<String, Any>,
            outputCallback: (String) -> Unit,
            progressCallback: (Int) -> Unit
    ): String {
        val imageName = tool.dockerImage

        // Ensure image exists
        if (!imageExists(imageName)) {
            outputCallback("Pulling Docker image: $imageName...")
            pullImage(imageName)
        }

        val command = buildCommand(tool, domain, options)
        logger.info("Running container with command: ${command.joinToString(" ")}")

        val createContainerCmd =
                dockerClient
                        .createContainerCmd(imageName)
                        .withHostConfig(
                                HostConfig.newHostConfig()
                                        .withAutoRemove(true)
                                        .withNetworkMode("bridge")
                        )

        // theHarvester image needs entrypoint override to use CLI instead of REST API
        if (tool == OsintTool.THE_HARVESTER) {
            createContainerCmd.withEntrypoint("theHarvester")
        }

        createContainerCmd.withCmd(command)

        val containerId = createContainerCmd.exec().id

        logger.info("Created container: $containerId")
        outputCallback("Starting scan container...")

        // Start the container
        dockerClient.startContainerCmd(containerId).exec()

        // Collect output in real-time
        val outputBuffer = StringBuilder()
        var lineCount = 0

        val callback =
                object : ResultCallback.Adapter<Frame>() {
                    override fun onNext(frame: Frame?) {
                        frame?.let {
                            val line = String(it.payload).trim()
                            if (line.isNotEmpty()) {
                                outputBuffer.appendLine(line)
                                outputCallback(line)
                                lineCount++
                                // Estimate progress based on output lines (rough approximation)
                                val estimatedProgress = minOf((lineCount * 2), 95)
                                progressCallback(estimatedProgress)
                            }
                        }
                    }
                }

        // Follow container logs
        dockerClient
                .logContainerCmd(containerId)
                .withStdOut(true)
                .withStdErr(true)
                .withFollowStream(true)
                .withTailAll()
                .exec(callback)

        // Wait for container to finish (with timeout)
        val timeoutMinutes =
                when (tool) {
                    OsintTool.AMASS -> options["timeout"] as? Int ?: 10
                    OsintTool.THE_HARVESTER -> (options["timeout"] as? Int ?: 600) / 60
                }

        try {
            // Wait for container to complete
            val waitCallback =
                    object :
                            ResultCallback.Adapter<
                                    com.github.dockerjava.api.model.WaitResponse>() {}
            dockerClient.waitContainerCmd(containerId).exec(waitCallback)
            waitCallback.awaitCompletion(timeoutMinutes.toLong(), TimeUnit.MINUTES)
            logger.info("Container $containerId finished")
        } catch (e: Exception) {
            logger.warn("Container wait timed out or failed: ${e.message}")
            // Try to stop the container if it's still running
            try {
                dockerClient.stopContainerCmd(containerId).withTimeout(5).exec()
            } catch (stopEx: Exception) {
                logger.debug("Container already stopped or removed: ${stopEx.message}")
            }
        }

        // Give a moment for final log lines to be captured
        callback.awaitCompletion(5, TimeUnit.SECONDS)

        return outputBuffer.toString()
    }

    private fun buildCommand(
            tool: OsintTool,
            domain: String,
            options: Map<String, Any>
    ): List<String> {
        return when (tool) {
            OsintTool.THE_HARVESTER -> buildTheHarvesterCommand(domain, options)
            OsintTool.AMASS -> buildAmassCommand(domain, options)
        }
    }

    private fun buildTheHarvesterCommand(domain: String, options: Map<String, Any>): List<String> {
        val command = mutableListOf("-d", domain)

        // Add data sources (free sources that don't require API keys)
        val sources =
                options["sources"] as? String
                        ?: "crtsh,dnsdumpster,duckduckgo,hackertarget,rapiddns,urlscan,otx,threatminer,waybackarchive"
        command.addAll(listOf("-b", sources))

        // Add limit
        val limit = options["limit"] as? Int ?: 500
        command.addAll(listOf("-l", limit.toString()))

        return command
    }

    private fun buildAmassCommand(domain: String, options: Map<String, Any>): List<String> {
        val command = mutableListOf("enum", "-d", domain)

        // Active mode for more thorough scanning (passive is now default)
        val passive = options["passive"] as? Boolean ?: true
        if (!passive) {
            command.add("-active")
        }

        // Timeout in minutes
        val timeout = options["timeout"] as? Int ?: 10
        command.addAll(listOf("-timeout", timeout.toString()))

        return command
    }

    fun stopContainer(containerId: String) {
        try {
            dockerClient.stopContainerCmd(containerId).exec()
            logger.info("Stopped container: $containerId")
        } catch (e: Exception) {
            logger.warn("Error stopping container $containerId: ${e.message}")
        }
    }

    fun isDockerAvailable(): Boolean {
        return try {
            dockerClient.pingCmd().exec()
            true
        } catch (e: Exception) {
            logger.warn("Docker is not available: ${e.message}")
            false
        }
    }
}
