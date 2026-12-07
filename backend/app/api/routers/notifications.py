from fastapi import APIRouter, Depends, HTTPException, status
from typing import Optional
from app.core.database import get_db
from app.security.auth import get_current_user
from app.core.utils import now_utc, serialize_doc, serialize_list
from bson import ObjectId

router = APIRouter()

@router.get("/")
async def get_user_notifications(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
):
    user_id = str(current_user["_id"])
    query = {"recipient_user_id": user_id}
    if unread_only:
        query["read_at"] = None
        
    skip = (page - 1) * page_size
    notifications = await db.notifications.find(query).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.notifications.count_documents(query)
    unread_count = await db.notifications.count_documents({"recipient_user_id": user_id, "read_at": None})
    
    return {
        "data": serialize_list(notifications),
        "total": total,
        "unread_count": unread_count,
        "page": page,
        "page_size": page_size,
    }

@router.patch("/{notification_id}/read")
async def mark_as_read(
    notification_id: str,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    result = await db.notifications.update_one(
        {"_id": ObjectId(notification_id), "recipient_user_id": user_id},
        {"$set": {"read_at": now_utc()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
        
    return {"message": "Notification marked as read"}

@router.post("/mark-all-read")
async def mark_all_as_read(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    user_id = str(current_user["_id"])
    await db.notifications.update_many(
        {"recipient_user_id": user_id, "read_at": None},
        {"$set": {"read_at": now_utc()}}
    )
    return {"message": "All notifications marked as read"}

