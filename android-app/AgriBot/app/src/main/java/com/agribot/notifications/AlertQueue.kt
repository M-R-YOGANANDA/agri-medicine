package com.agribot.notifications

import com.agribot.domain.model.AgriculturalAlert
import java.time.Instant
import java.util.PriorityQueue
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Thread-safe priority queue ensuring CRITICAL alerts are spoken before WARNING/ADVISORY alerts,
 * preventing overlapping announcements and duplicate entries for the same alert_id.
 */
@Singleton
class AlertQueue @Inject constructor() {

    private val comparator = Comparator<AgriculturalAlert> { a, b ->
        val priorityDiff = b.priority.weight.compareTo(a.priority.weight)
        if (priorityDiff != 0) priorityDiff else a.createdAtIso.compareTo(b.createdAtIso)
    }

    private val queue = PriorityQueue(comparator)
    private val queuedIds = HashSet<String>()

    @Synchronized
    fun enqueue(alert: AgriculturalAlert, now: Instant = Instant.now()): Boolean {
        if (!alert.shouldSpeakOrRepeat(now)) return false
        if (queuedIds.contains(alert.alertId)) return false
        queuedIds.add(alert.alertId)
        queue.add(alert)
        return true
    }

    @Synchronized
    fun pollNextValid(now: Instant = Instant.now()): AgriculturalAlert? {
        while (queue.isNotEmpty()) {
            val next = queue.poll() ?: break
            queuedIds.remove(next.alertId)
            if (next.shouldSpeakOrRepeat(now)) {
                return next
            }
        }
        return null
    }

    @Synchronized
    fun remove(alertId: String) {
        if (!queuedIds.remove(alertId)) return
        queue.removeAll { it.alertId == alertId }
    }

    @Synchronized
    fun clear() {
        queue.clear()
        queuedIds.clear()
    }

    @Synchronized
    fun size(): Int = queue.size
}
