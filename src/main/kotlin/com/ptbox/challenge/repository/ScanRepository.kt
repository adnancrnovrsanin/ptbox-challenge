package com.ptbox.challenge.repository

import com.ptbox.challenge.entity.Scan
import com.ptbox.challenge.entity.ScanStatus
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface ScanRepository : JpaRepository<Scan, Long> {
    fun findByStatus(status: ScanStatus): List<Scan>
    fun findByDomainContainingIgnoreCase(domain: String): List<Scan>
    fun findAllByOrderByStartTimeDesc(): List<Scan>
}
