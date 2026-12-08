package com.agribot.ui.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.agribot.ui.dashboard.AlertDashboardScreen
import com.agribot.ui.login.LoginScreen
import com.agribot.ui.theme.AgriColors
import kotlinx.coroutines.flow.Flow

/**
 * Strictly two screens:
 * - LoginScreen when farmer has not logged in.
 * - AlertDashboardScreen once farmer session is active.
 */
@Composable
fun AgriBotNavHost(
    authStateFlow: Flow<Boolean?>,
) {
    val isLoggedIn by authStateFlow.collectAsStateWithLifecycle(initialValue = null)

    when (isLoggedIn) {
        null -> {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(AgriColors.Background),
                contentAlignment = Alignment.Center,
            ) {
                CircularProgressIndicator(color = AgriColors.PrimaryGreen)
            }
        }
        false -> LoginScreen()
        true -> AlertDashboardScreen()
    }
}
