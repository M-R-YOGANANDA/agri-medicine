import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from bson import ObjectId


def generate_id(prefix: str = "") -> str:
    """Generate a unique human-readable ID."""
    uid = str(uuid.uuid4()).replace("-", "")[:12].upper()
    return f"{prefix}-{uid}" if prefix else uid


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def serialize_doc(doc: Optional[Dict]) -> Optional[Dict]:
    """Convert MongoDB document to JSON-serializable dict."""
    if doc is None:
        return None
    result = {}
    for key, value in doc.items():
        if key == "_id":
            result["id"] = str(value)
        elif isinstance(value, ObjectId):
            result[key] = str(value)
        elif isinstance(value, datetime):
            result[key] = value.isoformat()
        elif isinstance(value, list):
            result[key] = [serialize_doc(item) if isinstance(item, dict) else
                           str(item) if isinstance(item, ObjectId) else
                           item.isoformat() if isinstance(item, datetime) else item
                           for item in value]
        elif isinstance(value, dict):
            result[key] = serialize_doc(value)
        else:
            result[key] = value
    return result


def serialize_list(docs: list) -> list:
    return [serialize_doc(doc) for doc in docs]


def paginate(page: int = 1, page_size: int = 20):
    skip = (page - 1) * page_size
    return {"skip": skip, "limit": page_size}


def audit_log_entry(
    actor_user_id: str,
    actor_role: str,
    action: str,
    entity_type: str,
    entity_id: str,
    reason: str = "",
    previous_values: Dict = None,
    new_values: Dict = None,
    request_id: str = "",
) -> Dict:
    return {
        "actor_user_id": actor_user_id,
        "actor_role": actor_role,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "previous_values": previous_values or {},
        "new_values": new_values or {},
        "reason": reason,
        "request_id": request_id,
        "created_at": now_utc(),
    }

