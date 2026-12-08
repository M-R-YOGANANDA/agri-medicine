package com.agribot.domain.model

import java.util.Locale

enum class AppLanguage(
    val code: String,
    val bcp47Tag: String,
    val nativeDisplayName: String,
) {
    KANNADA("kn", "kn-IN", "ಕನ್ನಡ"),
    ENGLISH("en", "en-IN", "English"),
    HINDI("hi", "hi-IN", "हिन्दी"),
    TELUGU("te", "te-IN", "తెలుగు");

    fun toLocale(): Locale = Locale.forLanguageTag(bcp47Tag)

    companion object {
        fun fromCode(code: String?): AppLanguage =
            entries.firstOrNull { it.code.equals(code, ignoreCase = true) } ?: ENGLISH
    }
}
