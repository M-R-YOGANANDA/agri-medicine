from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import hash_password, get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId
import re
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


class FarmerRegisterRequest(BaseModel):
    full_name: str
    phone: str
    email: Optional[str] = None
    password: str
    address: str
    village: str
    district: str
    state: str
    preferred_language: Optional[str] = "en"

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        if not re.match(r"^\+?[1-9]\d{9,14}$", v.replace(" ", "")):
            raise ValueError("Invalid phone number format")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register_farmer(request: FarmerRegisterRequest, db=Depends(get_db)):
    # Check duplicates
    query = {"$or": [{"phone": request.phone}]}
    if request.email:
        query["$or"].append({"email": request.email.lower()})
    existing = await db.users.find_one(query)
    if existing:
        raise HTTPException(status_code=409, detail="Phone or email already registered")

    farmer_id = generate_id("FMR")
    user_doc = {
        "full_name": request.full_name,
        "email": request.email.lower() if request.email else None,
        "phone": request.phone,
        "password_hash": hash_password(request.password),
        "role": "farmer",
        "account_status": "active",
        "verification_status": "pending",
        "permissions": [],
        "created_at": now_utc(),
        "updated_at": now_utc(),
        "last_login_at": None,
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    farmer_doc = {
        "user_id": user_id,
        "farmer_id": farmer_id,
        "address": request.address,
        "village": request.village,
        "district": request.district,
        "state": request.state,
        "preferred_language": request.preferred_language,
        "verification_status": "pending",
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.farmers.insert_one(farmer_doc)

    # Create welcome notification
    await db.notifications.insert_one({
        "recipient_user_id": user_id,
        "category": "registration",
        "title": "Welcome to Smart Agri Management",
        "message": f"Your farmer registration is complete. Farmer ID: {farmer_id}. Please upload your land documents for verification.",
        "related_entity_type": "farmer",
        "related_entity_id": farmer_id,
        "read_at": None,
        "created_at": now_utc(),
    })

    return {
        "message": "Farmer registered successfully",
        "farmer_id": farmer_id,
        "user_id": user_id,
        "verification_status": "pending",
    }


@router.get("/dashboard")
async def get_farmer_dashboard(current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    user_id = str(current_user["_id"])
    farmer = await db.farmers.find_one({"user_id": user_id})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found")

    farmer_id = farmer["farmer_id"]

    # Gather dashboard data
    fields_count = await db.fields.count_documents({"farmer_id": farmer_id})
    active_crops = await db.crop_cycles.count_documents({"farmer_id": farmer_id, "crop_status": "active"})
    pending_docs = await db.farmer_documents.count_documents({"farmer_id": farmer_id, "verification_status": "pending"})
    recent_purchases = await db.purchases.find(
        {"farmer_id": farmer_id}
    ).sort("created_at", -1).limit(5).to_list(5)
    upcoming_plans = await db.application_plans.find(
        {"farmer_id": farmer_id, "confirmation_status": "pending"}
    ).sort("planned_date", 1).limit(5).to_list(5)
    lab_requests = await db.lab_requests.find(
        {"farmer_id": farmer_id, "status": {"$nin": ["closed", "rejected"]}}
    ).sort("created_at", -1).limit(5).to_list(5)
    unread_notifications = await db.notifications.count_documents(
        {"recipient_user_id": user_id, "read_at": None}
    )
    crop_failures = await db.area_change_requests.count_documents(
        {"farmer_id": farmer_id, "status": "pending"}
    )

    return {
        "farmer": serialize_doc(farmer),
        "verification_status": farmer.get("verification_status"),
        "stats": {
            "fields_count": fields_count,
            "active_crops": active_crops,
            "pending_documents": pending_docs,
            "unread_notifications": unread_notifications,
            "pending_area_changes": crop_failures,
        },
        "recent_purchases": serialize_list(recent_purchases),
        "upcoming_plans": serialize_list(upcoming_plans),
        "lab_requests": serialize_list(lab_requests),
    }


@router.get("/profile")
async def get_farmer_profile(current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found")
    user = serialize_doc(current_user)
    user.pop("password_hash", None)
    return {"user": user, "farmer": serialize_doc(farmer)}


@router.patch("/profile")
async def update_farmer_profile(
    address: Optional[str] = None,
    village: Optional[str] = None,
    district: Optional[str] = None,
    state: Optional[str] = None,
    preferred_language: Optional[str] = None,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    update = {}
    if address: update["address"] = address
    if village: update["village"] = village
    if district: update["district"] = district
    if state: update["state"] = state
    if preferred_language: update["preferred_language"] = preferred_language

    if update:
        update["updated_at"] = now_utc()
        await db.farmers.update_one(
            {"user_id": str(current_user["_id"])},
            {"$set": update}
        )
    return {"message": "Profile updated"}


@router.get("/verification-status")
async def get_verification_status(current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found")

    documents = await db.farmer_documents.find(
        {"farmer_id": farmer["farmer_id"]}
    ).to_list(100)

    return {
        "farmer_id": farmer["farmer_id"],
        "verification_status": farmer.get("verification_status"),
        "documents": serialize_list(documents),
    }


@router.post("/documents")
async def upload_document(
    document_type: str = Form(...),
    file: UploadFile = File(...),
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found")

    # Validate file type
    from app.core.config import settings
    allowed_types = settings.ALLOWED_DOCUMENT_TYPES
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{file.content_type}' not allowed. Allowed: {', '.join(allowed_types)}"
        )

    # Validate file size
    content = await file.read()
    max_size = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail=f"File too large. Maximum size: {settings.MAX_UPLOAD_SIZE_MB}MB")

    # Store file
    from app.integrations.storage import store_file
    storage_key = await store_file(content, file.filename, file.content_type, "documents")

    doc = {
        "farmer_id": farmer["farmer_id"],
        "document_type": document_type,
        "private_storage_key": storage_key,
        "original_filename": file.filename,
        "content_type": file.content_type,
        "file_size": len(content),
        "submitted_at": now_utc(),
        "verification_status": "submitted",
        "reviewed_by": None,
        "reviewed_at": None,
        "review_reason": None,
        "document_version": 1,
    }
    result = await db.farmer_documents.insert_one(doc)

    # Update farmer verification status if draft
    if farmer.get("verification_status") == "pending":
        await db.farmers.update_one(
            {"farmer_id": farmer["farmer_id"]},
            {"$set": {"verification_status": "submitted", "updated_at": now_utc()}}
        )

    return {"message": "Document uploaded successfully", "document_id": str(result.inserted_id)}


@router.get("/documents")
async def get_documents(current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found")
    docs = await db.farmer_documents.find({"farmer_id": farmer["farmer_id"]}).to_list(100)
    # Strip storage keys from response
    result = []
    for doc in docs:
        d = serialize_doc(doc)
        d.pop("private_storage_key", None)
        result.append(d)
    return result


# ---- Admin: get all farmers ----
@router.get("/", dependencies=[Depends(require_roles("admin", "staff"))])
async def list_farmers(
    page: int = 1,
    page_size: int = 20,
    verification_status: Optional[str] = None,
    district: Optional[str] = None,
    db=Depends(get_db),
):
    query = {}
    if verification_status:
        query["verification_status"] = verification_status
    if district:
        query["district"] = district

    skip = (page - 1) * page_size
    farmers = await db.farmers.find(query).skip(skip).limit(page_size).to_list(page_size)
    total = await db.farmers.count_documents(query)

    return {
        "data": serialize_list(farmers),
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }


@router.get("/{farmer_id}", dependencies=[Depends(require_roles("admin", "staff", "shopkeeper"))])
async def get_farmer(farmer_id: str, db=Depends(get_db)):
    farmer = await db.farmers.find_one({"farmer_id": farmer_id})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    result = serialize_doc(farmer)
    return result


@router.post("/{farmer_id}/verify", dependencies=[Depends(require_roles("admin", "staff"))])
async def verify_farmer(
    farmer_id: str,
    decision: str,
    reason: Optional[str] = None,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    valid_decisions = ["approved", "rejected", "additional_info_required", "suspended"]
    if decision not in valid_decisions:
        raise HTTPException(status_code=400, detail=f"Invalid decision. Must be one of: {valid_decisions}")

    farmer = await db.farmers.find_one({"farmer_id": farmer_id})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    old_status = farmer.get("verification_status")
    await db.farmers.update_one(
        {"farmer_id": farmer_id},
        {"$set": {"verification_status": decision, "updated_at": now_utc()}}
    )

    # Update user verification_status
    await db.users.update_one(
        {"_id": ObjectId(farmer["user_id"])},
        {"$set": {"verification_status": decision}}
    )

    # Audit log
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user.get("role"),
        action="farmer_verification",
        entity_type="farmer",
        entity_id=farmer_id,
        reason=reason or "",
        previous_values={"verification_status": old_status},
        new_values={"verification_status": decision},
    ))

    # Notify farmer
    msg_map = {
        "approved": "Your farmer registration has been approved. You can now access all features.",
        "rejected": f"Your farmer registration was rejected. Reason: {reason or 'Not specified'}",
        "additional_info_required": f"Additional information required for verification. {reason or ''}",
        "suspended": f"Your account has been suspended. Reason: {reason or 'Not specified'}",
    }
    await db.notifications.insert_one({
        "recipient_user_id": farmer["user_id"],
        "category": "verification",
        "title": f"Verification Status: {decision.replace('_', ' ').title()}",
        "message": msg_map.get(decision, ""),
        "related_entity_type": "farmer",
        "related_entity_id": farmer_id,
        "read_at": None,
        "created_at": now_utc(),
    })

    return {"message": f"Farmer {farmer_id} verification status updated to '{decision}'"}

