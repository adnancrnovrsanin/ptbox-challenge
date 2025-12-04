package com.ptbox.challenge.entity

import jakarta.persistence.*

@Entity
@Table(name = "scan_results")
class ScanResult(
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long = 0,
        @ManyToOne(fetch = FetchType.LAZY)
        @JoinColumn(name = "scan_id", nullable = false)
        var scan: Scan? = null,
        @Enumerated(EnumType.STRING)
        @Column(nullable = false)
        var type: ResultType = ResultType.OTHER,
        @Column(name = "result_value", nullable = false, columnDefinition = "TEXT")
        var value: String = "",
        var source: String? = null // Which data source found this result
)
