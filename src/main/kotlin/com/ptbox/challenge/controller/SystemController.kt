package com.ptbox.challenge.controller

import com.ptbox.challenge.entity.OsintTool
import com.ptbox.challenge.service.DockerService
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api")
class SystemController(private val dockerService: DockerService) {

    /** Health check endpoint */
    @GetMapping("/health")
    fun health(): ResponseEntity<Map<String, Any>> {
        val dockerAvailable = dockerService.isDockerAvailable()
        return ResponseEntity.ok(
                mapOf(
                        "status" to "UP",
                        "docker" to if (dockerAvailable) "available" else "unavailable"
                )
        )
    }

    /** Get available OSINT tools and their configurations */
    @GetMapping("/tools")
    fun getTools(): ResponseEntity<List<ToolInfo>> {
        val tools =
                OsintTool.entries.map { tool ->
                    ToolInfo(
                            id = tool.name,
                            name = tool.displayName,
                            dockerImage = tool.dockerImage,
                            description = getToolDescription(tool),
                            useCases = getToolUseCases(tool),
                            options = getToolOptions(tool)
                    )
                }
        return ResponseEntity.ok(tools)
    }

    private fun getToolDescription(tool: OsintTool): String {
        return when (tool) {
            OsintTool.THE_HARVESTER ->
                    """
                theHarvester is a powerful open-source intelligence gathering tool used for email harvesting, 
                subdomain discovery, and gathering other valuable information about a target domain. 
                It queries multiple public data sources including search engines, PGP key servers, 
                and SHODAN computer database.
            """.trimIndent()
            OsintTool.AMASS ->
                    """
                OWASP Amass is a network mapping and attack surface discovery tool. It uses information 
                gathering and active reconnaissance techniques to obtain subdomain names. It performs 
                scraping of data sources, recursive brute forcing, crawling of web archives, 
                permuting/altering names, and reverse DNS sweeping.
            """.trimIndent()
        }
    }

    private fun getToolUseCases(tool: OsintTool): List<String> {
        return when (tool) {
            OsintTool.THE_HARVESTER ->
                    listOf(
                            "Email address discovery for social engineering assessments",
                            "Subdomain enumeration for attack surface mapping",
                            "Finding employee names and contact information",
                            "Identifying IP addresses associated with a domain",
                            "Discovering LinkedIn profiles related to an organization"
                    )
            OsintTool.AMASS ->
                    listOf(
                            "Comprehensive subdomain enumeration",
                            "Attack surface discovery and mapping",
                            "Network infrastructure reconnaissance",
                            "Building a comprehensive domain asset inventory",
                            "Finding related domains and subdomains through passive techniques"
                    )
        }
    }

    private fun getToolOptions(tool: OsintTool): List<ToolOption> {
        return when (tool) {
            OsintTool.THE_HARVESTER ->
                    listOf(
                            ToolOption(
                                    name = "sources",
                                    type = "string",
                                    description = "Comma-separated list of data sources to query",
                                    defaultValue =
                                            "baidu,bing,crtsh,dnsdumpster,duckduckgo,hackertarget,rapiddns,subdomaincenter,urlscan",
                                    required = false
                            ),
                            ToolOption(
                                    name = "limit",
                                    type = "number",
                                    description = "Maximum number of results to retrieve",
                                    defaultValue = "500",
                                    required = false
                            )
                    )
            OsintTool.AMASS ->
                    listOf(
                            ToolOption(
                                    name = "passive",
                                    type = "boolean",
                                    description =
                                            "Use only passive reconnaissance (no direct queries to target)",
                                    defaultValue = "true",
                                    required = false
                            ),
                            ToolOption(
                                    name = "timeout",
                                    type = "number",
                                    description = "Maximum time in seconds for the enumeration",
                                    defaultValue = "600",
                                    required = false
                            )
                    )
        }
    }
}

data class ToolInfo(
        val id: String,
        val name: String,
        val dockerImage: String,
        val description: String,
        val useCases: List<String>,
        val options: List<ToolOption>
)

data class ToolOption(
        val name: String,
        val type: String,
        val description: String,
        val defaultValue: String,
        val required: Boolean
)
