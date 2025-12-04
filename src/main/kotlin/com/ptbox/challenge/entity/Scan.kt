package com.ptbox.challenge.entity

import jakarta.persistence.*
import java.time.Instant

@Entity
@Table(name = "scans")
class Scan(
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long = 0,
        @Column(nullable = false) var domain: String = "",
        @Enumerated(EnumType.STRING)
        @Column(nullable = false)
        var tool: OsintTool = OsintTool.THE_HARVESTER,
        @Enumerated(EnumType.STRING)
        @Column(nullable = false)
        var status: ScanStatus = ScanStatus.PENDING,
        @Column(nullable = false) var startTime: Instant = Instant.now(),
        var endTime: Instant? = null,
        @Column(columnDefinition = "TEXT") var rawOutput: String? = null,
        @Column(columnDefinition = "TEXT") var errorMessage: String? = null,
        var progress: Int = 0,
        var containerId: String? = null,

        // theHarvester specific options
        var sources: String? = null, // Comma-separated list of sources
        @Column(name = "result_limit") var limit: Int? = null,

        // Amass specific options
        var passive: Boolean = true,
        var timeout: Int? = null,
        @OneToMany(
                mappedBy = "scan",
                cascade = [CascadeType.ALL],
                orphanRemoval = true,
                fetch = FetchType.LAZY
        )
        var results: MutableList<ScanResult> = mutableListOf()
) {
    fun addResult(result: ScanResult) {
        results.add(result)
        result.scan = this
    }
}
