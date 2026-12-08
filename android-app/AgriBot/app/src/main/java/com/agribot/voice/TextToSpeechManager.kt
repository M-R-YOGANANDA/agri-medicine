package com.agribot.voice

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.agribot.domain.model.AppLanguage
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.util.concurrent.ConcurrentHashMap
import javax.inject.Inject
import javax.inject.Singleton

sealed interface TtsLanguageAvailability {
    data object Checking : TtsLanguageAvailability
    data class Available(val language: AppLanguage) : TtsLanguageAvailability
    data class MissingVoiceData(val language: AppLanguage) : TtsLanguageAvailability
    data class Unsupported(val language: AppLanguage) : TtsLanguageAvailability
    data class EngineUnavailable(val language: AppLanguage) : TtsLanguageAvailability
}

enum class SpeakOutcome {
    SPOKEN,
    LANGUAGE_UNAVAILABLE,
    MUTED_BY_DND_OR_SILENT,
    ENGINE_ERROR,
    INTERRUPTED
}

interface SpeechSynthesizer {
    val availabilityFlow: StateFlow<TtsLanguageAvailability>
    suspend fun checkLanguageAvailability(language: AppLanguage): TtsLanguageAvailability
    suspend fun speakBlocking(utteranceId: String, text: String, language: AppLanguage): SpeakOutcome
    fun stopImmediately()
    fun buildInstallVoiceDataIntent(): Intent
}

/**
 * Wraps Android TextToSpeech cleanly:
 * - Never silently falls back to a different language when the farmer's selected language voice pack is absent.
 * - Respects user Do Not Disturb & ringer/media volume settings.
 * - Serializes utterance completion via UtteranceProgressListener so alerts never overlap.
 */
@Singleton
class AndroidTextToSpeechManager @Inject constructor(
    @ApplicationContext private val context: Context,
) : SpeechSynthesizer {

    private val _availabilityFlow =
        MutableStateFlow<TtsLanguageAvailability>(TtsLanguageAvailability.Checking)
    override val availabilityFlow: StateFlow<TtsLanguageAvailability> = _availabilityFlow.asStateFlow()

    private val initMutex = Mutex()
    private var tts: TextToSpeech? = null
    private var initResult: Int? = null
    private val inFlightUtterances = ConcurrentHashMap<String, CompletableDeferred<SpeakOutcome>>()

    private suspend fun ensureInitialized(): TextToSpeech? = initMutex.withLock {
        val existing = tts
        if (existing != null && initResult == TextToSpeech.SUCCESS) {
            return@withLock existing
        }

        val deferred = CompletableDeferred<Int>()
        var createdTts: TextToSpeech? = null
        withContext(Dispatchers.Main) {
            createdTts = TextToSpeech(context) { status ->
                deferred.complete(status)
            }
        }

        val status = withTimeoutOrNull(8_000L) { deferred.await() } ?: TextToSpeech.ERROR
        initResult = status
        if (status == TextToSpeech.SUCCESS && createdTts != null) {
            createdTts.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ASSISTANCE_ACCESSIBILITY)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            createdTts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}

                override fun onDone(utteranceId: String?) {
                    utteranceId?.let { inFlightUtterances.remove(it)?.complete(SpeakOutcome.SPOKEN) }
                }

                @Deprecated("Required for older Android API callbacks")
                override fun onError(utteranceId: String?) {
                    utteranceId?.let { inFlightUtterances.remove(it)?.complete(SpeakOutcome.ENGINE_ERROR) }
                }

                override fun onError(utteranceId: String?, errorCode: Int) {
                    utteranceId?.let { inFlightUtterances.remove(it)?.complete(SpeakOutcome.ENGINE_ERROR) }
                }

                override fun onStop(utteranceId: String?, interrupted: Boolean) {
                    utteranceId?.let {
                        inFlightUtterances.remove(it)?.complete(
                            if (interrupted) SpeakOutcome.INTERRUPTED else SpeakOutcome.SPOKEN
                        )
                    }
                }
            })
            tts = createdTts
            createdTts
        } else {
            withContext(Dispatchers.Main) { createdTts?.shutdown() }
            tts = null
            null
        }
    }

    override suspend fun checkLanguageAvailability(language: AppLanguage): TtsLanguageAvailability {
        val engine = ensureInitialized()
        if (engine == null) {
            val state = TtsLanguageAvailability.EngineUnavailable(language)
            _availabilityFlow.value = state
            return state
        }

        val result = withContext(Dispatchers.Main) {
            runCatching { engine.isLanguageAvailable(language.toLocale()) }
                .getOrDefault(TextToSpeech.LANG_NOT_SUPPORTED)
        }

        val availability = when (result) {
            TextToSpeech.LANG_AVAILABLE,
            TextToSpeech.LANG_COUNTRY_AVAILABLE,
            TextToSpeech.LANG_COUNTRY_VAR_AVAILABLE -> TtsLanguageAvailability.Available(language)
            TextToSpeech.LANG_MISSING_DATA -> TtsLanguageAvailability.MissingVoiceData(language)
            else -> TtsLanguageAvailability.Unsupported(language)
        }
        _availabilityFlow.value = availability
        return availability
    }

    override suspend fun speakBlocking(
        utteranceId: String,
        text: String,
        language: AppLanguage,
    ): SpeakOutcome {
        if (isSilencedByDeviceSettings()) {
            return SpeakOutcome.MUTED_BY_DND_OR_SILENT
        }

        val availability = checkLanguageAvailability(language)
        if (availability !is TtsLanguageAvailability.Available) {
            return SpeakOutcome.LANGUAGE_UNAVAILABLE
        }

        val engine = tts ?: return SpeakOutcome.ENGINE_ERROR

        val setLangStatus = withContext(Dispatchers.Main) {
            engine.setLanguage(language.toLocale())
        }
        if (setLangStatus < TextToSpeech.LANG_AVAILABLE) {
            _availabilityFlow.value = TtsLanguageAvailability.MissingVoiceData(language)
            return SpeakOutcome.LANGUAGE_UNAVAILABLE
        }

        val doneDeferred = CompletableDeferred<SpeakOutcome>()
        inFlightUtterances[utteranceId] = doneDeferred

        val speakCalled = withContext(Dispatchers.Main) {
            engine.setSpeechRate(0.92f) // Clearer, slightly measured cadence for farmers
            val params = Bundle().apply {
                putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId)
            }
            engine.speak(text, TextToSpeech.QUEUE_FLUSH, params, utteranceId)
        }

        if (speakCalled != TextToSpeech.SUCCESS) {
            inFlightUtterances.remove(utteranceId)
            return SpeakOutcome.ENGINE_ERROR
        }

        return withTimeoutOrNull(45_000L) { doneDeferred.await() } ?: SpeakOutcome.ENGINE_ERROR
    }

    override fun stopImmediately() {
        runCatching {
            tts?.stop()
        }
        val keys = inFlightUtterances.keys.toList()
        for (key in keys) {
            inFlightUtterances.remove(key)?.complete(SpeakOutcome.INTERRUPTED)
        }
    }

    override fun buildInstallVoiceDataIntent(): Intent =
        Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

    private fun isSilencedByDeviceSettings(): Boolean {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        val dndFilter = nm?.currentInterruptionFilter ?: NotificationManager.INTERRUPTION_FILTER_ALL
        if (dndFilter == NotificationManager.INTERRUPTION_FILTER_NONE ||
            dndFilter == NotificationManager.INTERRUPTION_FILTER_ALARMS
        ) {
            return true
        }
        val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        if (audioManager != null) {
            val streamVol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
            val alarmMode = audioManager.ringerMode == AudioManager.RINGER_MODE_SILENT
            if (streamVol == 0 && alarmMode) {
                return true
            }
        }
        return false
    }
}
