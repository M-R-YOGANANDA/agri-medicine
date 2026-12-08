package com.agribot.ui.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.agribot.core.network.BackendConnectionCoordinator
import com.agribot.core.network.ServerConnectionState
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.data.repository.AlertRepository
import com.agribot.data.repository.AuthRepository
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import com.agribot.domain.model.MobileAppConfig
import com.agribot.notifications.FirebaseConfigChecker
import com.agribot.notifications.LocalDevAlertSimulator
import com.agribot.voice.LanguageManager
import com.agribot.voice.TtsLanguageAvailability
import com.agribot.voice.VoiceAlertManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

data class DashboardUiState(
    val farmerName: String = "",
    val selectedLanguage: AppLanguage = AppLanguage.ENGLISH,
    val alerts: List<AgriculturalAlert> = emptyList(),
    val activeUnacknowledgedCount: Int = 0,
    val isOnline: Boolean = true,
    val connectionState: ServerConnectionState = ServerConnectionState.SearchingForServer,
    val savedManualUrl: String? = null,
    val isRefreshing: Boolean = false,
    val config: MobileAppConfig = MobileAppConfig(),
    val ttsAvailability: TtsLanguageAvailability = TtsLanguageAvailability.Checking,
    val currentlySpeakingAlertId: String? = null,
    val showLocalDevSimulator: Boolean = false,
)

@HiltViewModel
class DashboardViewModel @Inject constructor(
    private val localStore: AgriBotLocalStore,
    private val alertRepository: AlertRepository,
    private val authRepository: AuthRepository,
    private val voiceAlertManager: VoiceAlertManager,
    private val languageManager: LanguageManager,
    private val firebaseConfigChecker: FirebaseConfigChecker,
    private val localDevAlertSimulator: LocalDevAlertSimulator,
    private val connectionCoordinator: BackendConnectionCoordinator,
) : ViewModel() {

    private val isRefreshingFlow = MutableStateFlow(false)

    private val coreAlertsTriple = combine(
        localStore.sessionFlow,
        localStore.selectedLanguageFlow,
        alertRepository.alertsFlow,
    ) { session, lang, alerts ->
        Triple(session, lang, alerts)
    }

    private val statusTriple = combine(
        alertRepository.isOnlineFlow,
        alertRepository.configFlow,
        voiceAlertManager.ttsAvailabilityFlow,
    ) { online, config, tts ->
        Triple(online, config, tts)
    }

    private val liveStatusTriple = combine(
        connectionCoordinator.connectionState,
        voiceAlertManager.currentlySpeakingAlertId,
        isRefreshingFlow,
        connectionCoordinator.manualServerUrlFlow,
    ) { connState, speakingId, refreshing, savedManual ->
        listOf(connState, speakingId, refreshing, savedManual)
    }

    val uiState: StateFlow<DashboardUiState> = combine(
        coreAlertsTriple,
        statusTriple,
        liveStatusTriple,
    ) { (session, lang, alerts), (online, config, tts), liveList ->
        val connState = liveList[0] as ServerConnectionState
        val speakingId = liveList[1] as String?
        val refreshing = liveList[2] as Boolean
        val savedManual = liveList[3] as String?
        val firebaseConfigured = firebaseConfigChecker.isFirebaseConfigured()
        DashboardUiState(
            farmerName = session?.fullName.orEmpty(),
            selectedLanguage = lang,
            alerts = alerts,
            activeUnacknowledgedCount = alerts.count { !it.acknowledged },
            isOnline = online,
            connectionState = connState,
            savedManualUrl = savedManual,
            isRefreshing = refreshing,
            config = config,
            ttsAvailability = tts,
            currentlySpeakingAlertId = speakingId,
            showLocalDevSimulator = localDevAlertSimulator.isSimulatorAvailable(firebaseConfigured),
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = DashboardUiState(),
    )

    init {
        viewModelScope.launch {
            voiceAlertManager.refreshTtsAvailability()
        }
        viewModelScope.launch {
            connectionCoordinator.connectionState.collect { connState ->
                if (connState is ServerConnectionState.Connected) {
                    refreshAlerts()
                }
            }
        }
    }

    fun refreshAlerts() {
        viewModelScope.launch {
            isRefreshingFlow.value = true
            try {
                if (connectionCoordinator.connectionState.value !is ServerConnectionState.Connected) {
                    connectionCoordinator.triggerManualRetry()
                }
                alertRepository.syncAlertsAndPendingAcks()
                voiceAlertManager.refreshTtsAvailability()
            } finally {
                isRefreshingFlow.value = false
            }
        }
    }

    fun retryServerDiscovery() {
        connectionCoordinator.triggerManualRetry()
    }

    fun applyManualServerUrl(rawUrl: String) {
        viewModelScope.launch {
            connectionCoordinator.saveManualFallbackAndConnect(rawUrl)
        }
    }

    fun acknowledgeAlert(alertId: String) {
        viewModelScope.launch {
            alertRepository.acknowledgeAlert(alertId, source = "android_dashboard")
        }
    }

    fun listenAgain(alert: AgriculturalAlert) {
        voiceAlertManager.speakManualReplay(alert)
    }

    fun resolveTitle(alert: AgriculturalAlert, language: AppLanguage): String =
        languageManager.resolveAlertTitle(alert, language)

    fun resolveMessage(alert: AgriculturalAlert, language: AppLanguage): String =
        languageManager.resolveAlertMessage(alert, language)

    fun resolvePriorityLabel(alert: AgriculturalAlert, language: AppLanguage): String =
        languageManager.resolvePriorityLabel(alert.priority, language)

    fun buildInstallTtsIntent() = voiceAlertManager.buildInstallVoiceDataIntent()

    fun refreshTtsStatus() {
        viewModelScope.launch {
            voiceAlertManager.refreshTtsAvailability()
        }
    }

    fun emitLocalSimulatedAlert(type: AlertType) {
        viewModelScope.launch {
            localDevAlertSimulator.emitLocalTestAlert(type)
        }
    }

    fun logout() {
        viewModelScope.launch {
            authRepository.logout()
        }
    }
}
