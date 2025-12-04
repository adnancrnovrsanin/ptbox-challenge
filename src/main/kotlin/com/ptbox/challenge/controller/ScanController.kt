package com.ptbox.challenge.controller

import com.ptbox.challenge.dto.ScanDetailResponse
import com.ptbox.challenge.dto.ScanRequest
import com.ptbox.challenge.dto.ScanResponse
import com.ptbox.challenge.service.ScanService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/scans")
class ScanController(private val scanService: ScanService) {

    /** Initiate a new scan */
    @PostMapping
    fun initiateScan(@RequestBody request: ScanRequest): ResponseEntity<ScanResponse> {
        val scan = scanService.initiateScan(request)
        return ResponseEntity.status(HttpStatus.CREATED).body(ScanResponse.from(scan))
    }

    /** Get all scans (past and current) */
    @GetMapping
    fun getAllScans(): ResponseEntity<List<ScanResponse>> {
        val scans = scanService.getAllScans()
        return ResponseEntity.ok(scans.map { ScanResponse.from(it) })
    }

    /** Get a specific scan by ID */
    @GetMapping("/{id}")
    fun getScanById(@PathVariable id: Long): ResponseEntity<ScanDetailResponse> {
        val scan = scanService.getScanById(id) ?: return ResponseEntity.notFound().build()
        return ResponseEntity.ok(ScanDetailResponse.from(scan))
    }

    /** Cancel a running scan */
    @PostMapping("/{id}/cancel")
    fun cancelScan(@PathVariable id: Long): ResponseEntity<Map<String, Any>> {
        val cancelled = scanService.cancelScan(id)
        return if (cancelled) {
            ResponseEntity.ok(mapOf("success" to true, "message" to "Scan cancelled"))
        } else {
            ResponseEntity.badRequest()
                    .body(mapOf("success" to false, "message" to "Cannot cancel scan"))
        }
    }

    /** Delete a scan */
    @DeleteMapping("/{id}")
    fun deleteScan(@PathVariable id: Long): ResponseEntity<Map<String, Any>> {
        val deleted = scanService.deleteScan(id)
        return if (deleted) {
            ResponseEntity.ok(mapOf("success" to true, "message" to "Scan deleted"))
        } else {
            ResponseEntity.notFound().build()
        }
    }
}
