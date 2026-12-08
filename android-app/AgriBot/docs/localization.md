# Four-Language Localization Guide

AgriBot provides full UI, error, notification, and voice localization in:
1. **Kannada** (`kn-IN`) — `res/values-kn/strings.xml`
2. **English** (`en-IN`) — `res/values/strings.xml`
3. **Hindi** (`hi-IN`) — `res/values-hi/strings.xml`
4. **Telugu** (`te-IN`) — `res/values-te/strings.xml`

## How Localization Works
- Selected language is stored in `AgriBotLocalStore` (DataStore) and synchronized to `POST /api/mobile/device/update-language`.
- Foreground UI uses `AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(lang.bcp47Tag))`.
- Background notifications and TTS voice utterances use `LanguageManager.localizedContext(language)` (`context.createConfigurationContext(...)`) so background FCM pushes and WorkManager repeats always speak and render in the farmer's chosen language regardless of phone OS settings.
- `AndroidTextToSpeechManager.checkLanguageAvailability()` explicitly verifies `tts.isLanguageAvailable(locale)` and never falls back silently to the wrong language when Kannada, Hindi, or Telugu voice data is missing on the device; instead, it offers the farmer a one-tap button launching `TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA`.
