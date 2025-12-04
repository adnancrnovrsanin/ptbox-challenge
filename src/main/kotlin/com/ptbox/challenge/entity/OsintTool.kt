package com.ptbox.challenge.entity

enum class OsintTool(val displayName: String, val dockerImage: String) {
    THE_HARVESTER("theHarvester", "ghcr.io/laramies/theharvester:master"),
    AMASS("Amass", "caffix/amass:latest")
}
