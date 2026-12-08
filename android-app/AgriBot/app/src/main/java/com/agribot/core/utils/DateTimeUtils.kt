package com.agribot.core.utils

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

object DateTimeUtils {

    fun parseInstantOrNull(isoTimestamp: String?): Instant? {
        if (isoTimestamp.isNullOrBlank()) return null
        return runCatching { Instant.parse(isoTimestamp.trim()) }
            .recoverCatching {
                java.time.OffsetDateTime.parse(isoTimestamp.trim()).toInstant()
            }
            .recoverCatching {
                java.time.LocalDateTime.parse(isoTimestamp.trim())
                    .atZone(ZoneId.of("UTC"))
                    .toInstant()
            }
            .getOrNull()
    }

    fun isExpired(expiresAtIso: String?, now: Instant = Instant.now()): Boolean {
        val expiresInstant = parseInstantOrNull(expiresAtIso) ?: return false
        return !expiresInstant.isAfter(now)
    }

    fun formatLocalDateTime(isoTimestamp: String?, languageCode: String): String {
        val instant = parseInstantOrNull(isoTimestamp) ?: return ""
        val locale = when (languageCode) {
            "kn" -> Locale("kn", "IN")
            "hi" -> Locale("hi", "IN")
            "te" -> Locale("te", "IN")
            else -> Locale("en", "IN")
        }
        val formatter = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a", locale)
            .withZone(ZoneId.systemDefault())
        return formatter.format(instant)
    }

    fun nowUtcIso(): String = Instant.now().toString()
}
