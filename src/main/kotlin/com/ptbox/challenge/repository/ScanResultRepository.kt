package com.ptbox.challenge.repository

import com.ptbox.challenge.entity.ResultType
import com.ptbox.challenge.entity.ScanResult
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface ScanResultRepository : JpaRepository<ScanResult, Long> {
    fun findByScanId(scanId: Long): List<ScanResult>
    fun findByScanIdAndType(scanId: Long, type: ResultType): List<ScanResult>
    fun countByScanId(scanId: Long): Long
}
