package com.ptbox.challenge.dto

import com.ptbox.challenge.entity.OsintTool
import com.ptbox.challenge.entity.ResultType
import com.ptbox.challenge.entity.Scan
import com.ptbox.challenge.entity.ScanResult
import com.ptbox.challenge.entity.ScanStatus
import java.time.Instant

data class ScanResponse(
        val id: Long,
        val domain: String,
        val tool: OsintTool,
        val status: ScanStatus,
        val startTime: Instant,
        val endTime: Instant?,
        val progress: Int,
        val errorMessage: String?,
        val resultCount: Int,
        val sources: String?,
        val limit: Int?,
        val passive: Boolean,
        val timeout: Int?
) {
    companion object {
        fun from(scan: Scan): ScanResponse {
            return ScanResponse(
                    id = scan.id,
                    domain = scan.domain,
                    tool = scan.tool,
                    status = scan.status,
                    startTime = scan.startTime,
                    endTime = scan.endTime,
                    progress = scan.progress,
                    errorMessage = scan.errorMessage,
                    resultCount = scan.results.size,
                    sources = scan.sources,
                    limit = scan.limit,
                    passive = scan.passive,
                    timeout = scan.timeout
            )
        }
    }
}

data class ScanDetailResponse(
        val id: Long,
        val domain: String,
        val tool: OsintTool,
        val status: ScanStatus,
        val startTime: Instant,
        val endTime: Instant?,
        val progress: Int,
        val errorMessage: String?,
        val rawOutput: String?,
        val sources: String?,
        val limit: Int?,
        val passive: Boolean,
        val timeout: Int?,
        val results: ResultsSummary
) {
    companion object {
        fun from(scan: Scan): ScanDetailResponse {
            val resultsByType = scan.results.groupBy { it.type }
            return ScanDetailResponse(
                    id = scan.id,
                    domain = scan.domain,
                    tool = scan.tool,
                    status = scan.status,
                    startTime = scan.startTime,
                    endTime = scan.endTime,
                    progress = scan.progress,
                    errorMessage = scan.errorMessage,
                    rawOutput = scan.rawOutput,
                    sources = scan.sources,
                    limit = scan.limit,
                    passive = scan.passive,
                    timeout = scan.timeout,
                    results =
                            ResultsSummary(
                                    subdomains =
                                            resultsByType[ResultType.SUBDOMAIN]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList(),
                                    emails =
                                            resultsByType[ResultType.EMAIL]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList(),
                                    ipAddresses =
                                            resultsByType[ResultType.IP_ADDRESS]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList(),
                                    asns =
                                            resultsByType[ResultType.ASN]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList(),
                                    urls =
                                            resultsByType[ResultType.URL]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList(),
                                    linkedinProfiles =
                                            resultsByType[ResultType.LINKEDIN]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList(),
                                    other =
                                            resultsByType[ResultType.OTHER]?.map {
                                                ScanResultDto.from(it)
                                            }
                                                    ?: emptyList()
                            )
            )
        }
    }
}

data class ResultsSummary(
        val subdomains: List<ScanResultDto>,
        val emails: List<ScanResultDto>,
        val ipAddresses: List<ScanResultDto>,
        val asns: List<ScanResultDto>,
        val urls: List<ScanResultDto>,
        val linkedinProfiles: List<ScanResultDto>,
        val other: List<ScanResultDto>
) {
    val totalCount: Int
        get() =
                subdomains.size +
                        emails.size +
                        ipAddresses.size +
                        asns.size +
                        urls.size +
                        linkedinProfiles.size +
                        other.size
}

data class ScanResultDto(
        val id: Long,
        val type: ResultType,
        val value: String,
        val source: String?
) {
    companion object {
        fun from(result: ScanResult): ScanResultDto {
            return ScanResultDto(
                    id = result.id,
                    type = result.type,
                    value = result.value,
                    source = result.source
            )
        }
    }
}
