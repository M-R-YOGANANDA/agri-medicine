package com.agribot.voice

import android.content.Context
import android.content.res.Configuration
import com.agribot.R
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Resolves localized resources and alert copy strictly for the farmer's selected language,
 * independent of the Android OS system locale (including in background FCM / WorkManager execution).
 */
@Singleton
class LanguageManager @Inject constructor(
    @ApplicationContext private val appContext: Context,
    private val localStore: AgriBotLocalStore,
) {
    val selectedLanguageFlow: Flow<AppLanguage> = localStore.selectedLanguageFlow

    suspend fun getSelectedLanguage(): AppLanguage = localStore.getSelectedLanguage()

    suspend fun setSelectedLanguage(language: AppLanguage) {
        localStore.setSelectedLanguage(language)
    }

    fun localizedContext(language: AppLanguage): Context {
        val config = Configuration(appContext.resources.configuration)
        config.setLocale(language.toLocale())
        return appContext.createConfigurationContext(config)
    }

    fun getString(language: AppLanguage, resId: Int, vararg formatArgs: Any): String {
        val ctx = localizedContext(language)
        return if (formatArgs.isEmpty()) ctx.getString(resId) else ctx.getString(resId, *formatArgs)
    }

    fun resolveAlertTitle(alert: AgriculturalAlert, language: AppLanguage): String {
        alert.localizedTitle(language)?.let { return it }
        val resId = when (alert.alertType) {
            AlertType.SPRAYING_SUITABLE -> R.string.alert_title_spraying_suitable
            AlertType.AVOID_SPRAYING -> R.string.alert_title_avoid_spraying
            AlertType.HEAVY_RAINFALL -> R.string.alert_title_heavy_rainfall
            AlertType.HIGH_TEMPERATURE -> R.string.alert_title_high_temperature
            AlertType.PESTICIDE_REMINDER -> R.string.alert_title_pesticide_reminder
            AlertType.FERTILIZER_REMINDER -> R.string.alert_title_fertilizer_reminder
            AlertType.PURCHASE_REQUIREMENT -> R.string.alert_title_purchase_requirement
            AlertType.PURCHASE_VERIFICATION_HOLD -> R.string.alert_title_purchase_hold
            AlertType.PHI_RESTRICTION -> R.string.alert_title_phi_restriction
            AlertType.PHI_COMPLETED -> R.string.alert_title_phi_completed
            AlertType.HARVEST_APPROACHING -> R.string.alert_title_harvest_approaching
            AlertType.HARVESTING_SUITABLE -> R.string.alert_title_harvesting_suitable
            AlertType.RAIN_DURING_HARVEST -> R.string.alert_title_rain_during_harvest
            AlertType.DISEASE_PEST_RISK -> R.string.alert_title_disease_pest_risk
            AlertType.SOIL_TESTING_REMINDER -> R.string.alert_title_soil_testing
            AlertType.FAVORABLE_CROP_PRICE -> R.string.alert_title_favorable_price
            AlertType.LAB_REPORT_AVAILABLE -> R.string.alert_title_lab_report
        }
        return getString(language, resId)
    }

    fun resolveAlertMessage(alert: AgriculturalAlert, language: AppLanguage): String {
        alert.localizedMessage(language)?.let { return it }
        val resId = when (alert.alertType) {
            AlertType.SPRAYING_SUITABLE -> R.string.alert_msg_spraying_suitable
            AlertType.AVOID_SPRAYING -> R.string.alert_msg_avoid_spraying
            AlertType.HEAVY_RAINFALL -> R.string.alert_msg_heavy_rainfall
            AlertType.HIGH_TEMPERATURE -> R.string.alert_msg_high_temperature
            AlertType.PESTICIDE_REMINDER -> R.string.alert_msg_pesticide_reminder
            AlertType.FERTILIZER_REMINDER -> R.string.alert_msg_fertilizer_reminder
            AlertType.PURCHASE_REQUIREMENT -> R.string.alert_msg_purchase_requirement
            AlertType.PURCHASE_VERIFICATION_HOLD -> R.string.alert_msg_purchase_hold
            AlertType.PHI_RESTRICTION -> R.string.alert_msg_phi_restriction
            AlertType.PHI_COMPLETED -> R.string.alert_msg_phi_completed
            AlertType.HARVEST_APPROACHING -> R.string.alert_msg_harvest_approaching
            AlertType.HARVESTING_SUITABLE -> R.string.alert_msg_harvesting_suitable
            AlertType.RAIN_DURING_HARVEST -> R.string.alert_msg_rain_during_harvest
            AlertType.DISEASE_PEST_RISK -> R.string.alert_msg_disease_pest_risk
            AlertType.SOIL_TESTING_REMINDER -> R.string.alert_msg_soil_testing
            AlertType.FAVORABLE_CROP_PRICE -> R.string.alert_msg_favorable_price
            AlertType.LAB_REPORT_AVAILABLE -> R.string.alert_msg_lab_report
        }
        return getString(language, resId)
    }

    fun resolveVoiceUtterance(alert: AgriculturalAlert, language: AppLanguage): String {
        val explicitVoice = alert.localizedVoiceScript(language)
        if (!explicitVoice.isNullOrBlank()) return explicitVoice

        val title = resolveAlertTitle(alert, language)
        val message = resolveAlertMessage(alert, language)
        val contextParts = buildList {
            if (!alert.cropName.isNullOrBlank()) {
                add(getString(language, R.string.dashboard_crop_only_label, alert.cropName))
            }
            if (!alert.fieldName.isNullOrBlank()) {
                add(getString(language, R.string.dashboard_field_only_label, alert.fieldName))
            }
        }
        return if (contextParts.isEmpty()) {
            "$title. $message"
        } else {
            "${contextParts.joinToString(". ")}. $title. $message"
        }
    }

    fun resolvePriorityLabel(priority: AlertPriority, language: AppLanguage): String = when (priority) {
        AlertPriority.CRITICAL -> getString(language, R.string.priority_critical)
        AlertPriority.WARNING -> getString(language, R.string.priority_warning)
        AlertPriority.ADVISORY -> getString(language, R.string.priority_advisory)
        AlertPriority.INFO -> getString(language, R.string.priority_info)
    }
}
