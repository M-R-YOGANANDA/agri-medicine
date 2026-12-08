package com.agribot.notifications

import android.content.Context
import com.agribot.BuildConfig
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.tasks.await
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Safely checks whether Firebase Cloud Messaging is genuinely configured via google-services.json.
 * Never fabricates tokens or pretends live FCM works before google-services.json is added.
 */
@Singleton
class FirebaseConfigChecker @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    fun isFirebaseConfigured(): Boolean {
        if (!BuildConfig.FIREBASE_CONFIGURED) return false
        return runCatching { FirebaseApp.getApps(context).isNotEmpty() }.getOrDefault(false)
    }

    suspend fun fetchFcmTokenOrNull(): String? {
        if (!isFirebaseConfigured()) return null
        return runCatching {
            FirebaseMessaging.getInstance().token.await()
        }.getOrNull()
    }
}
