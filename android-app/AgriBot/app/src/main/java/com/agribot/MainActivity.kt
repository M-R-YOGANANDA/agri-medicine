package com.agribot

import android.os.Bundle
import android.widget.Toast
import androidx.activity.compose.setContent
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.agribot.core.network.SessionEventBus
import com.agribot.data.repository.AlertRepository
import com.agribot.data.repository.AuthRepository
import com.agribot.ui.navigation.AgriBotNavHost
import com.agribot.ui.theme.AgriBotTheme
import com.agribot.voice.LanguageManager
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import javax.inject.Inject

@AndroidEntryPoint
class MainActivity : AppCompatActivity() {

    @Inject lateinit var authRepository: AuthRepository
    @Inject lateinit var alertRepository: AlertRepository
    @Inject lateinit var sessionEventBus: SessionEventBus
    @Inject lateinit var languageManager: LanguageManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        lifecycleScope.launch {
            sessionEventBus.sessionExpired.collect {
                val lang = languageManager.getSelectedLanguage()
                val msg = languageManager.getString(lang, R.string.dashboard_session_expired)
                Toast.makeText(this@MainActivity, msg, Toast.LENGTH_LONG).show()
            }
        }

        setContent {
            AgriBotTheme {
                AgriBotNavHost(
                    authStateFlow = authRepository.isLoggedInFlow.map { it }
                )
            }
        }
    }

    override fun onResume() {
        super.onResume()
        lifecycleScope.launch {
            alertRepository.syncAlertsAndPendingAcks()
        }
    }
}
