# Voice Alert System Design

## Priority Queue & Non-Overlapping Speech
- `AlertQueue` orders pending alerts strictly by priority weight (`CRITICAL` = 4, `WARNING` = 3, `ADVISORY` = 2, `INFO` = 1) and timestamp.
- `VoiceAlertManager` drains the queue sequentially under a coroutine mutex using `CompletableDeferred` wired to `UtteranceProgressListener` callbacks, guaranteeing alerts never speak over one another.

## Acknowledgment-Gated Repetition
- Priority defaults (overridable by `GET /api/mobile/config`):
  - `CRITICAL`: every **2 minutes**
  - `WARNING`: every **5 minutes**
  - `ADVISORY` / `INFO`: reminder after **15 minutes**
- Repetition uses chained `WorkManager` `OneTimeWorkRequest` (`RepeatVoiceAlertWorker`) capped at `MAX_AUTO_SPEAK_ATTEMPTS_PER_ALERT` (12), avoiding infinite audio loops and honoring Android Doze/background execution rules.
- Every trigger checks:
  1. `!alert.acknowledged`
  2. `!alert.isExpired()`
  3. `!alert.isCancelled()`
  4. Device Do Not Disturb / Silent mode (`NotificationManager.currentInterruptionFilter` & `AudioManager`)
  5. Exact TTS language availability
- On tap of **I Heard / ಕೇಳಿದೆ / सुन लिया / విన్నాను** (from either dashboard or notification bar action), `AlertRepository.acknowledgeAlert()` immediately calls `VoiceAlertManager.stopForAcknowledgedAlert()`, cancels notifications and WorkManager jobs, marks `acknowledged = true`, and syncs to the server.
- `BootCompletedReceiver` + `BootRestoreWorker` restore pending alert notifications and repeat schedules automatically after device reboot.
