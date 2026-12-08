package com.agribot

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertStatus
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import com.agribot.ui.components.AlertCard
import com.agribot.ui.theme.AgriBotTheme
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.Instant

class AgriBotComposeUiTest {

    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun alertCardDisplaysTitleMessageAndTriggersAcknowledge() {
        var acknowledged = false
        val alert = AgriculturalAlert(
            alertId = "UI-ALT-1",
            farmerId = "FMR-1",
            cropName = "Maize",
            fieldName = "Hosur North Field",
            alertType = AlertType.PHI_RESTRICTION,
            priority = AlertPriority.CRITICAL,
            status = AlertStatus.ACTIVE,
            titles = mapOf("en" to "Harvesting not allowed"),
            messages = mapOf("en" to "Waiting period still active."),
            createdAtIso = Instant.now().toString(),
        )

        composeRule.setContent {
            AgriBotTheme {
                AlertCard(
                    alert = alert,
                    title = "Harvesting not allowed",
                    message = "Waiting period still active.",
                    priorityLabel = "URGENT STOP",
                    language = AppLanguage.ENGLISH,
                    isCurrentlySpeaking = false,
                    onAcknowledge = { acknowledged = true },
                    onListenAgain = {},
                )
            }
        }

        composeRule.onNodeWithText("Harvesting not allowed").assertIsDisplayed()
        composeRule.onNodeWithText("URGENT STOP").assertIsDisplayed()
        composeRule.onNodeWithText("I Heard").performClick()
        assertTrue(acknowledged)
    }
}
