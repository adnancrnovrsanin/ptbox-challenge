package com.ptbox.challenge.service

import com.ptbox.challenge.entity.OsintTool
import com.ptbox.challenge.entity.ResultType
import com.ptbox.challenge.entity.ScanResult
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class OutputParserService {

    private val logger = LoggerFactory.getLogger(OutputParserService::class.java)

    // Regex patterns for parsing
    private val emailPattern = Regex("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}")
    private val ipv4Pattern = Regex("\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b")
    private val ipv6Pattern = Regex("(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}")
    private val subdomainPattern =
            Regex("([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}")
    private val asnPattern = Regex("AS\\d+")
    private val urlPattern = Regex("https?://[^\\s]+")
    private val linkedinPattern = Regex("linkedin\\.com/in/[a-zA-Z0-9-]+")

    // Emails to ignore (from tool banners/headers)
    private val ignoredEmails = setOf("cmartorella@edge-security.com", "info@owasp.org")

    fun parseOutput(tool: OsintTool, output: String, targetDomain: String): List<ScanResult> {
        return when (tool) {
            OsintTool.THE_HARVESTER -> parseTheHarvesterOutput(output, targetDomain)
            OsintTool.AMASS -> parseAmassOutput(output, targetDomain)
        }
    }

    private fun parseTheHarvesterOutput(output: String, targetDomain: String): List<ScanResult> {
        val results = mutableListOf<ScanResult>()
        val seenValues = mutableSetOf<String>()

        val lines = output.lines()
        var currentSection = ""

        for (line in lines) {
            val trimmedLine = line.trim()

            // Detect sections in theHarvester output
            when {
                trimmedLine.contains("Emails found:", ignoreCase = true) ||
                        trimmedLine.contains("[*] Emails found", ignoreCase = true) -> {
                    currentSection = "emails"
                }
                trimmedLine.contains("Hosts found:", ignoreCase = true) ||
                        trimmedLine.contains("[*] Hosts found", ignoreCase = true) -> {
                    currentSection = "hosts"
                }
                trimmedLine.contains("IPs found:", ignoreCase = true) ||
                        trimmedLine.contains("[*] IPs found", ignoreCase = true) -> {
                    currentSection = "ips"
                }
                trimmedLine.contains("ASNs found:", ignoreCase = true) -> {
                    currentSection = "asns"
                }
                trimmedLine.contains("URLs found:", ignoreCase = true) ||
                        trimmedLine.contains("Interesting URLs", ignoreCase = true) -> {
                    currentSection = "urls"
                }
                trimmedLine.contains("LinkedIn Users", ignoreCase = true) -> {
                    currentSection = "linkedin"
                }
                trimmedLine.startsWith("[*]") ||
                        trimmedLine.startsWith("[+]") ||
                        trimmedLine.isEmpty() -> {
                    // Skip header lines but don't reset section
                }
                else -> {
                    // Parse based on current section or content patterns
                    parseLineContent(trimmedLine, targetDomain, currentSection, results, seenValues)
                }
            }
        }

        // If no structured sections found, do general pattern matching
        if (results.isEmpty()) {
            parseGeneralPatterns(output, targetDomain, results, seenValues)
        }

        logger.info("Parsed ${results.size} results from theHarvester output")
        return results
    }

    private fun parseAmassOutput(output: String, targetDomain: String): List<ScanResult> {
        val results = mutableListOf<ScanResult>()
        val seenValues = mutableSetOf<String>()

        // Amass typically outputs one subdomain per line
        for (line in output.lines()) {
            val trimmedLine = line.trim()

            // Skip info/status lines and banner
            if (trimmedLine.startsWith("[") ||
                            trimmedLine.isEmpty() ||
                            trimmedLine.contains("Querying") ||
                            trimmedLine.contains("Starting") ||
                            trimmedLine.contains("OWASP") ||
                            trimmedLine.contains("Amass Project") ||
                            trimmedLine.contains("@owaspamass") ||
                            trimmedLine.contains("Attack Surface") ||
                            trimmedLine.startsWith(".") ||
                            trimmedLine.startsWith("+") ||
                            trimmedLine.startsWith("&") ||
                            trimmedLine.startsWith("*") ||
                            trimmedLine.startsWith("o") ||
                            trimmedLine.startsWith(":") ||
                            trimmedLine.contains("user's guide") ||
                            trimmedLine.contains("tutorial") ||
                            trimmedLine.contains("v4.")
            ) {
                continue
            }

            // Check if line contains a subdomain
            if (trimmedLine.contains(targetDomain, ignoreCase = true)) {
                val subdomain = extractSubdomain(trimmedLine, targetDomain)
                if (subdomain != null && seenValues.add(subdomain.lowercase())) {
                    results.add(
                            ScanResult(
                                    type = ResultType.SUBDOMAIN,
                                    value = subdomain,
                                    source = "amass"
                            )
                    )
                }
            }

            // Also extract IPs if present
            ipv4Pattern.findAll(trimmedLine).forEach { match ->
                val ip = match.value
                if (seenValues.add("ip:$ip")) {
                    results.add(
                            ScanResult(type = ResultType.IP_ADDRESS, value = ip, source = "amass")
                    )
                }
            }
        }

        logger.info("Parsed ${results.size} results from Amass output")
        return results
    }

    private fun parseLineContent(
            line: String,
            targetDomain: String,
            section: String,
            results: MutableList<ScanResult>,
            seenValues: MutableSet<String>
    ) {
        when (section) {
            "emails" -> {
                emailPattern.findAll(line).forEach { match ->
                    val email = match.value.lowercase()
                    if (!ignoredEmails.contains(email) && seenValues.add("email:$email")) {
                        results.add(
                                ScanResult(
                                        type = ResultType.EMAIL,
                                        value = email,
                                        source = "theHarvester"
                                )
                        )
                    }
                }
            }
            "hosts" -> {
                val subdomain = extractSubdomain(line, targetDomain)
                if (subdomain != null && seenValues.add("subdomain:${subdomain.lowercase()}")) {
                    results.add(
                            ScanResult(
                                    type = ResultType.SUBDOMAIN,
                                    value = subdomain,
                                    source = "theHarvester"
                            )
                    )
                }
            }
            "ips" -> {
                ipv4Pattern.findAll(line).forEach { match ->
                    val ip = match.value
                    if (seenValues.add("ip:$ip")) {
                        results.add(
                                ScanResult(
                                        type = ResultType.IP_ADDRESS,
                                        value = ip,
                                        source = "theHarvester"
                                )
                        )
                    }
                }
            }
            "asns" -> {
                asnPattern.findAll(line).forEach { match ->
                    val asn = match.value
                    if (seenValues.add("asn:$asn")) {
                        results.add(
                                ScanResult(
                                        type = ResultType.ASN,
                                        value = asn,
                                        source = "theHarvester"
                                )
                        )
                    }
                }
            }
            "urls" -> {
                urlPattern.findAll(line).forEach { match ->
                    val url = match.value
                    if (seenValues.add("url:$url")) {
                        results.add(
                                ScanResult(
                                        type = ResultType.URL,
                                        value = url,
                                        source = "theHarvester"
                                )
                        )
                    }
                }
            }
            "linkedin" -> {
                linkedinPattern.findAll(line).forEach { match ->
                    val profile = match.value
                    if (seenValues.add("linkedin:$profile")) {
                        results.add(
                                ScanResult(
                                        type = ResultType.LINKEDIN,
                                        value = "https://$profile",
                                        source = "theHarvester"
                                )
                        )
                    }
                }
            }
            else -> {
                // Try general pattern matching
                parseGeneralPatterns(line, targetDomain, results, seenValues)
            }
        }
    }

    private fun parseGeneralPatterns(
            text: String,
            targetDomain: String,
            results: MutableList<ScanResult>,
            seenValues: MutableSet<String>
    ) {
        // Find emails (excluding ignored ones from tool banners)
        emailPattern.findAll(text).forEach { match ->
            val email = match.value.lowercase()
            if (!ignoredEmails.contains(email) && seenValues.add("email:$email")) {
                results.add(
                        ScanResult(type = ResultType.EMAIL, value = email, source = "pattern-match")
                )
            }
        }

        // Find subdomains
        subdomainPattern.findAll(text).forEach { match ->
            val domain = match.value.lowercase()
            if (domain.endsWith(targetDomain.lowercase()) && seenValues.add("subdomain:$domain")) {
                results.add(
                        ScanResult(
                                type = ResultType.SUBDOMAIN,
                                value = domain,
                                source = "pattern-match"
                        )
                )
            }
        }

        // Find IPs
        ipv4Pattern.findAll(text).forEach { match ->
            val ip = match.value
            if (seenValues.add("ip:$ip")) {
                results.add(
                        ScanResult(
                                type = ResultType.IP_ADDRESS,
                                value = ip,
                                source = "pattern-match"
                        )
                )
            }
        }

        // Find LinkedIn profiles
        linkedinPattern.findAll(text).forEach { match ->
            val profile = match.value
            if (seenValues.add("linkedin:$profile")) {
                results.add(
                        ScanResult(
                                type = ResultType.LINKEDIN,
                                value = "https://$profile",
                                source = "pattern-match"
                        )
                )
            }
        }
    }

    private fun extractSubdomain(line: String, targetDomain: String): String? {
        // Try to extract a clean subdomain from the line
        val parts = line.split(Regex("\\s+"))
        for (part in parts) {
            val cleaned =
                    part.trim()
                            .lowercase()
                            .removePrefix("http://")
                            .removePrefix("https://")
                            .removeSuffix("/")
                            .removeSuffix(".")

            if (cleaned.endsWith(targetDomain.lowercase()) && cleaned.isNotEmpty()) {
                return cleaned
            }
        }
        return null
    }
}
