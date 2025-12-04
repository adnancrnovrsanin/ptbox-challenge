package com.ptbox.challenge.dto

import com.ptbox.challenge.entity.ScanStatus

data class ScanUpdateMessage(
        val scanId: Long,
        val status: ScanStatus,
        val progress: Int,
        val message: String?,
        val resultCount: Int = 0
)
