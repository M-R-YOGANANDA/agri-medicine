"""
AgriBot Notification Validation & Firebase Cloud Messaging Dispatch Service.
Creates idempotent mobile_alerts records and pushes localized data messages to all registered
devices owned by the target farmer when FIREBASE_CREDENTIALS_PATH is configured.
"""

from datetime import datetime, timedelta, timezone
import json
import logging
import os
from typing import Dict, Optional

from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

ALERT_DEFAULT_PRIORITY = {
    "SPRAYING_SUITABLE": "ADVISORY",
    "AVOID_SPRAYING": "CRITICAL",
    "HEAVY_RAINFALL": "CRITICAL",
    "HIGH_TEMPERATURE": "WARNING",
    "PESTICIDE_REMINDER": "WARNING",
    "FERTILIZER_REMINDER": "WARNING",
    "PURCHASE_REQUIREMENT": "WARNING",
    "PURCHASE_VERIFICATION_HOLD": "CRITICAL",
    "PHI_RESTRICTION": "CRITICAL",
    "PHI_COMPLETED": "ADVISORY",
    "HARVEST_APPROACHING": "INFO",
    "HARVESTING_SUITABLE": "ADVISORY",
    "RAIN_DURING_HARVEST": "WARNING",
    "DISEASE_PEST_RISK": "CRITICAL",
    "SOIL_TESTING_REMINDER": "INFO",
    "FAVORABLE_CROP_PRICE": "ADVISORY",
    "LAB_REPORT_AVAILABLE": "INFO",
}


class CreateMobileAlertPayload(BaseModel):
    alert_id: str = Field(..., min_length=4)
    farmer_id: str = Field(..., min_length=1)
    field_id: Optional[str] = None
    field_name: Optional[str] = None
    crop_name: Optional[str] = None
    alert_type: str
    priority: Optional[str] = None
    title: Dict[str, str]
    message: Dict[str, str]
    voice_text: Dict[str, str] = Field(default_factory=dict)
    expires_in_hours: int = 24
    requires_acknowledgment: bool = True
    repeat_interval_minutes: Optional[int] = None


def _get_firebase_messaging():
    creds_path = os.getenv("FIREBASE_CREDENTIALS_PATH", "").strip()
    if not creds_path or not os.path.exists(creds_path):
        return None
    try:
        import firebase_admin
        from firebase_admin import credentials, messaging

        if not firebase_admin._apps:
            cred = credentials.Certificate(creds_path)
            firebase_admin.initialize_app(cred)
        return messaging
    except Exception as exc:
        logger.warning("Firebase Admin unavailable (%s); alert persisted to DB only.", exc)
        return None


async def dispatch_farmer_alert(db, payload: CreateMobileAlertPayload) -> Dict:
    if payload.alert_type not in ALERT_DEFAULT_PRIORITY:
        raise ValueError(f"Unsupported alert_type: {payload.alert_type}")

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=payload.expires_in_hours)
    priority = payload.priority or ALERT_DEFAULT_PRIORITY[payload.alert_type]

    existing = await db.mobile_alerts.find_one({"alert_id": payload.alert_id})
    if existing:
        logger.info("Skipping duplicate mobile alert %s", payload.alert_id)
        return {"alert_id": payload.alert_id, "created": False, "push_sent": 0}

    doc = {
        "alert_id": payload.alert_id,
        "farmer_id": payload.farmer_id,
        "field_id": payload.field_id,
        "field_name": payload.field_name,
        "crop_name": payload.crop_name,
        "alert_type": payload.alert_type,
        "priority": priority,
        "status": "ACTIVE",
        "delivery_status": "SENT",
        "title": payload.title,
        "message": payload.message,
        "voice_text": payload.voice_text,
        "created_at": now,
        "expires_at": expires_at,
        "requires_acknowledgment": payload.requires_acknowledgment,
        "acknowledged": False,
        "acknowledged_at": None,
        "repeat_interval_minutes": payload.repeat_interval_minutes,
        "updated_at": now,
    }
    await db.mobile_alerts.insert_one(doc)

    devices = await db.mobile_devices.find(
        {"farmer_id": payload.farmer_id, "active": True}
    ).to_list(20)

    messaging = _get_firebase_messaging()
    sent_count = 0
    if messaging and devices:
        fcm_data = {
            "alert_id": payload.alert_id,
            "farmer_id": payload.farmer_id,
            "field_id": payload.field_id or "",
            "field_name": payload.field_name or "",
            "crop_name": payload.crop_name or "",
            "alert_type": payload.alert_type,
            "priority": priority,
            "status": "ACTIVE",
            "title_json": json.dumps(payload.title, ensure_ascii=False),
            "message_json": json.dumps(payload.message, ensure_ascii=False),
            "voice_json": json.dumps(payload.voice_text, ensure_ascii=False),
            "created_at": now.isoformat(),
            "expires_at": expires_at.isoformat(),
            "requires_acknowledgment": str(payload.requires_acknowledgment).lower(),
            "acknowledged": "false",
        }
        for device in devices:
            token = device.get("fcm_token")
            if not token:
                continue
            try:
                msg = messaging.Message(
                    token=token,
                    data=fcm_data,
                    android=messaging.AndroidConfig(priority="high"),
                )
                messaging.send(msg)
                sent_count += 1
            except Exception as exc:
                logger.warning("Failed sending FCM push to device %s: %s", device.get("device_id"), exc)

    return {
        "alert_id": payload.alert_id,
        "created": True,
        "push_sent": sent_count,
        "fcm_enabled": messaging is not None,
    }
