package com.ptbox.challenge.dto

import com.ptbox.challenge.entity.OsintTool

data class ScanRequest(
        val domain: String,
        val tool: OsintTool = OsintTool.THE_HARVESTER,

        // theHarvester specific options
        val sources: String? = null, // Comma-separated: "crtsh,duckduckgo,hackertarget"
        val limit: Int? = 500,

        // Amass specific options
        val passive: Boolean? = true,
        val timeout: Int? = null // theHarvester: seconds (default 600), Amass: minutes (default 10)
)
