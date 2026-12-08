"""MongoDB index definitions for AgriBot mobile collections."""


async def ensure_mobile_indexes(db) -> None:
    await db.mobile_devices.create_index([("user_id", 1), ("device_id", 1)], unique=True)
    await db.mobile_devices.create_index([("farmer_id", 1), ("active", 1)])
    await db.mobile_alerts.create_index("alert_id", unique=True)
    await db.mobile_alerts.create_index([("farmer_id", 1), ("status", 1), ("expires_at", 1)])
    await db.mobile_alerts.create_index([("farmer_id", 1), ("created_at", -1)])
    await db.mobile_config.create_index("config_key", unique=True)
