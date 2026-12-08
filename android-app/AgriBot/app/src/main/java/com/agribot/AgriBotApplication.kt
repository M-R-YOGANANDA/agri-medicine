package com.agribot

import android.app.Application
import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import androidx.hilt.work.HiltWorkerFactory
import androidx.work.Configuration
import com.agribot.core.network.BackendConnectionCoordinator
import com.agribot.core.network.ServerConnectionState
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.data.repository.AlertRepository
import com.agribot.notifications.AgriBotNotificationManager
import dagger.hilt.android.HiltAndroidApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltAndroidApp
class AgriBotApplication : Application(), Configuration.Provider {

    @Inject lateinit var workerFactory: HiltWorkerFactory
    @Inject lateinit var localStore: AgriBotLocalStore
    @Inject lateinit var notificationManager: AgriBotNotificationManager
    @Inject lateinit var connectionCoordinator: BackendConnectionCoordinator
    @Inject lateinit var alertRepository: AlertRepository

    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder()
            .setWorkerFactory(workerFactory)
            .build()

    override fun onCreate() {
        super.onCreate()
        connectionCoordinator.startMonitoring()

        appScope.launch {
            val savedLang = localStore.getSelectedLanguage()
            notificationManager.ensureNotificationChannels(savedLang)
            launch(Dispatchers.Main) {
                AppCompatDelegate.setApplicationLocales(
                    LocaleListCompat.forLanguageTags(savedLang.bcp47Tag)
                )
            }
        }

        // Automatically resynchronize alerts & offline acks whenever LAN discovery reconnects while logged in
        appScope.launch {
            connectionCoordinator.connectionState.collect { state ->
                if (state is ServerConnectionState.Connected && localStore.isLoggedInFlow.first()) {
                    alertRepository.syncAlertsAndPendingAcks()
                }
            }
        }
    }
}
