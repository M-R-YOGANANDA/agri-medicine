package com.agribot.domain.model

import com.agribot.core.utils.DateTimeUtils
import java.time.Instant

enum class AlertPriority(val weight: Int) {
    CRITICAL(4),
    WARNING(3),
    ADVISORY(2),
    INFO(1);

    companion object {
        fun fromWire(value: String?): AlertPriority =
            when (value?.trim()?.uppercase()) {
                "CRITICAL", "URGENT", "HIGH" -> CRITICAL
                "WARNING", "MEDIUM" -> WARNING
                "ADVISORY" -> ADVISORY
                else -> INFO
            }
    }
}

enum class AlertColorBand {
    RED,
    ORANGE,
    GREEN,
    BLUE
}

enum class AlertStatus {
    ACTIVE,
    ACKNOWLEDGED,
    EXPIRED,
    CANCELLED;

    companion object {
        fun fromWire(value: String?): AlertStatus =
            when (value?.trim()?.uppercase()) {
                "ACKNOWLEDGED" -> ACKNOWLEDGED
                "EXPIRED" -> EXPIRED
                "CANCELLED", "CANCELED" -> CANCELLED
                else -> ACTIVE
            }
    }
}

enum class DeliveryTrackingState {
    SENT,
    DELIVERED,
    DISPLAYED,
    ACKNOWLEDGED
}

/**
 * Complete set of agricultural alert categories supported by AgriBot.
 * Business triggers and calculations are produced exclusively by FastAPI; Android only maps display semantics.
 */
enum class AlertType(
    val defaultPriority: AlertPriority,
    val defaultColorBand: AlertColorBand,
) {
    SPRAYING_SUITABLE(AlertPriority.ADVISORY, AlertColorBand.GREEN),
    AVOID_SPRAYING(AlertPriority.CRITICAL, AlertColorBand.RED),
    HEAVY_RAINFALL(AlertPriority.CRITICAL, AlertColorBand.RED),
    HIGH_TEMPERATURE(AlertPriority.WARNING, AlertColorBand.ORANGE),
    PESTICIDE_REMINDER(AlertPriority.WARNING, AlertColorBand.ORANGE),
    FERTILIZER_REMINDER(AlertPriority.WARNING, AlertColorBand.ORANGE),
    PURCHASE_REQUIREMENT(AlertPriority.WARNING, AlertColorBand.ORANGE),
    PURCHASE_VERIFICATION_HOLD(AlertPriority.CRITICAL, AlertColorBand.RED),
    PHI_RESTRICTION(AlertPriority.CRITICAL, AlertColorBand.RED),
    PHI_COMPLETED(AlertPriority.ADVISORY, AlertColorBand.GREEN),
    HARVEST_APPROACHING(AlertPriority.INFO, AlertColorBand.BLUE),
    HARVESTING_SUITABLE(AlertPriority.ADVISORY, AlertColorBand.GREEN),
    RAIN_DURING_HARVEST(AlertPriority.WARNING, AlertColorBand.ORANGE),
    DISEASE_PEST_RISK(AlertPriority.CRITICAL, AlertColorBand.RED),
    SOIL_TESTING_REMINDER(AlertPriority.INFO, AlertColorBand.BLUE),
    FAVORABLE_CROP_PRICE(AlertPriority.ADVISORY, AlertColorBand.GREEN),
    LAB_REPORT_AVAILABLE(AlertPriority.INFO, AlertColorBand.BLUE);

    companion object {
        fun fromWire(value: String?): AlertType {
            val normalized = value?.trim()?.uppercase() ?: return LAB_REPORT_AVAILABLE
            return when (normalized) {
                "SPRAYING_SUITABLE", "SPRAY_SUITABLE" -> SPRAYING_SUITABLE
                "AVOID_SPRAYING", "DO_NOT_SPRAY" -> AVOID_SPRAYING
                "HEAVY_RAINFALL", "HEAVY_RAIN_WARNING" -> HEAVY_RAINFALL
                "HIGH_TEMPERATURE", "HIGH_TEMP_WARNING" -> HIGH_TEMPERATURE
                "PESTICIDE_REMINDER", "SCHEDULED_PESTICIDE" -> PESTICIDE_REMINDER
                "FERTILIZER_REMINDER", "SCHEDULED_FERTILIZER" -> FERTILIZER_REMINDER
                "PURCHASE_REQUIREMENT", "PURCHASE_REQUIRED" -> PURCHASE_REQUIREMENT
                "PURCHASE_VERIFICATION_HOLD", "PURCHASE_HOLD" -> PURCHASE_VERIFICATION_HOLD
                "PHI_RESTRICTION", "HARVEST_RESTRICTED_PHI" -> PHI_RESTRICTION
                "PHI_COMPLETED", "PHI_COMPLETE" -> PHI_COMPLETED
                "HARVEST_APPROACHING", "HARVEST_DATE_APPROACHING" -> HARVEST_APPROACHING
                "HARVESTING_SUITABLE", "BEST_HARVEST_WINDOW" -> HARVESTING_SUITABLE
                "RAIN_DURING_HARVEST", "RAIN_DURING_HARVESTING" -> RAIN_DURING_HARVEST
                "DISEASE_PEST_RISK", "PEST_RISK_WARNING" -> DISEASE_PEST_RISK
                "SOIL_TESTING_REMINDER", "SOIL_TEST_REMINDER" -> SOIL_TESTING_REMINDER
                "FAVORABLE_CROP_PRICE", "GOOD_CROP_PRICE" -> FAVORABLE_CROP_PRICE
                "LAB_REPORT_AVAILABLE", "LAB_RESIDUE_REPORT" -> LAB_REPORT_AVAILABLE
                else -> entries.firstOrNull { it.name == normalized } ?: LAB_REPORT_AVAILABLE
            }
        }
    }
}

data class AgriculturalAlert(
    val alertId: String,
    val farmerId: String,
    val fieldId: String? = null,
    val fieldName: String? = null,
    val cropName: String? = null,
    val alertType: AlertType,
    val priority: AlertPriority,
    val status: AlertStatus,
    val titles: Map<String, String>,
    val messages: Map<String, String>,
    val voiceScripts: Map<String, String> = emptyMap(),
    val createdAtIso: String,
    val expiresAtIso: String? = null,
    val requiresAcknowledgment: Boolean = true,
    val acknowledged: Boolean = false,
    val acknowledgedAtIso: String? = null,
    val pendingSync: Boolean = false,
    val deliveryState: DeliveryTrackingState = DeliveryTrackingState.SENT,
    val speakAttemptCount: Int = 0,
    val repeatIntervalMinutesOverride: Long? = null,
) {
    fun isExpired(now: Instant = Instant.now()): Boolean =
        status == AlertStatus.EXPIRED || DateTimeUtils.isExpired(expiresAtIso, now)

    fun isCancelled(): Boolean = status == AlertStatus.CANCELLED

    fun shouldSpeakOrRepeat(now: Instant = Instant.now()): Boolean =
        !acknowledged &&
            !isExpired(now) &&
            !isCancelled() &&
            status == AlertStatus.ACTIVE

    fun resolveColorBand(): AlertColorBand = when {
        priority == AlertPriority.CRITICAL -> AlertColorBand.RED
        priority == AlertPriority.WARNING -> AlertColorBand.ORANGE
        alertType.defaultColorBand == AlertColorBand.GREEN && priority == AlertPriority.ADVISORY -> AlertColorBand.GREEN
        priority == AlertPriority.ADVISORY -> AlertColorBand.GREEN
        else -> AlertColorBand.BLUE
    }

    fun localizedTitle(language: AppLanguage): String? =
        titles[language.code]?.takeIf { it.isNotBlank() }
            ?: titles["en"]?.takeIf { it.isNotBlank() }

    fun localizedMessage(language: AppLanguage): String? =
        messages[language.code]?.takeIf { it.isNotBlank() }
            ?: messages["en"]?.takeIf { it.isNotBlank() }

    fun localizedVoiceScript(language: AppLanguage): String? =
        voiceScripts[language.code]?.takeIf { it.isNotBlank() }
            ?: voiceScripts["en"]?.takeIf { it.isNotBlank() }
}

data class FarmerProfile(
    val userId: String,
    val farmerId: String,
    val fullName: String,
    val phone: String?,
    val email: String?,
    val preferredLanguage: AppLanguage,
    val verificationStatus: String,
)

data class MobileAppConfig(
    val customerCarePhone: String? = null,
    val immediateAssistancePhone: String? = null,
    val criticalRepeatMinutes: Long = 2L,
    val warningRepeatMinutes: Long = 5L,
    val advisoryReminderMinutes: Long = 15L,
    val serverTimeUtc: String? = null,
)
