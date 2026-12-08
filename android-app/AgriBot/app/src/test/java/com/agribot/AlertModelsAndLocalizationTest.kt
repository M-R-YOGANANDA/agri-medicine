package com.agribot

import android.content.Context
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.test.core.app.ApplicationProvider
import com.agribot.core.security.SecretCipher
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertColorBand
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertStatus
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import com.agribot.notifications.AgriBotMessagingService
import com.agribot.voice.LanguageManager
import kotlinx.coroutines.test.TestScope
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.time.Instant
import java.time.temporal.ChronoUnit

@RunWith(RobolectricTestRunner::class)
class AlertModelsAndLocalizationTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    private fun createLanguageManager(): LanguageManager {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val scope = TestScope()
        val ds = PreferenceDataStoreFactory.create(scope = scope) {
            tempFolder.newFile("lang_test.preferences_pb")
        }
        val cipher = object : SecretCipher {
            override fun encrypt(plainText: String) = plainText
            override fun decrypt(cipherText: String) = cipherText
        }
        return LanguageManager(context, AgriBotLocalStore(ds, cipher, json))
    }

    @Test
    fun allFourLanguagesTranslateAckButtonAndAllAlertTypes() {
        val lm = createLanguageManager()

        assertEquals("ಕೇಳಿದೆ", lm.getString(AppLanguage.KANNADA, R.string.dashboard_ack_button))
        assertEquals("I Heard", lm.getString(AppLanguage.ENGLISH, R.string.dashboard_ack_button))
        assertEquals("सुन लिया", lm.getString(AppLanguage.HINDI, R.string.dashboard_ack_button))
        assertEquals("విన్నాను", lm.getString(AppLanguage.TELUGU, R.string.dashboard_ack_button))

        for (type in AlertType.entries) {
            val alert = AgriculturalAlert(
                alertId = "ALT-${type.name}",
                farmerId = "FMR-1",
                cropName = "Paddy",
                fieldName = "Plot 1",
                alertType = type,
                priority = type.defaultPriority,
                status = AlertStatus.ACTIVE,
                titles = emptyMap(),
                messages = emptyMap(),
                createdAtIso = Instant.now().toString(),
            )
            for (lang in AppLanguage.entries) {
                val title = lm.resolveAlertTitle(alert, lang)
                val msg = lm.resolveAlertMessage(alert, lang)
                val voice = lm.resolveVoiceUtterance(alert, lang)
                assertTrue("Title empty for $type in $lang", title.isNotBlank())
                assertTrue("Message empty for $type in $lang", msg.isNotBlank())
                assertTrue("Voice script empty for $type in $lang", voice.contains(title))
            }
        }
    }

    @Test
    fun alertColorSemanticsAndExpirationBehaveProperly() {
        val criticalPhi = AgriculturalAlert(
            alertId = "ALT-PHI-1",
            farmerId = "FMR-1",
            alertType = AlertType.PHI_RESTRICTION,
            priority = AlertPriority.CRITICAL,
            status = AlertStatus.ACTIVE,
            titles = emptyMap(),
            messages = emptyMap(),
            createdAtIso = Instant.now().minus(1, ChronoUnit.HOURS).toString(),
            expiresAtIso = Instant.now().plus(2, ChronoUnit.HOURS).toString(),
        )
        assertEquals(AlertColorBand.RED, criticalPhi.resolveColorBand())
        assertTrue(criticalPhi.shouldSpeakOrRepeat())

        val expired = criticalPhi.copy(expiresAtIso = Instant.now().minus(1, ChronoUnit.MINUTES).toString())
        assertTrue(expired.isExpired())
        assertFalse(expired.shouldSpeakOrRepeat())

        val cancelled = criticalPhi.copy(status = AlertStatus.CANCELLED)
        assertFalse(cancelled.shouldSpeakOrRepeat())

        val sprayingGood = criticalPhi.copy(
            alertType = AlertType.SPRAYING_SUITABLE,
            priority = AlertPriority.ADVISORY,
        )
        assertEquals(AlertColorBand.GREEN, sprayingGood.resolveColorBand())
    }

    @Test
    fun fcmDataMapParsesLocalizedAlertCleanly() {
        val data = mapOf(
            "alert_id" to "ALT-FCM-99",
            "farmer_id" to "FMR-007",
            "crop_name" to "Arecanut",
            "field_name" to "Puttur Garden",
            "alert_type" to "HEAVY_RAINFALL",
            "priority" to "CRITICAL",
            "status" to "ACTIVE",
            "title_kn" to "ಭಾರೀ ಮಳೆ ಎಚ್ಚರಿಕೆ",
            "title_en" to "Heavy rain expected",
            "message_en" to "Avoid spraying today.",
            "created_at" to Instant.now().toString(),
        )
        val parsed = AgriBotMessagingService.parseDataMap(data, json)
        assertNotNull(parsed)
        assertEquals("ALT-FCM-99", parsed!!.alertId)
        assertEquals("FMR-007", parsed.farmerId)
        assertEquals(AlertType.HEAVY_RAINFALL, parsed.alertType)
        assertEquals(AlertPriority.CRITICAL, parsed.priority)
        assertEquals("ಭಾರೀ ಮಳೆ ಎಚ್ಚರಿಕೆ", parsed.localizedTitle(AppLanguage.KANNADA))
        assertFalse(parsed.acknowledged)
    }
}
