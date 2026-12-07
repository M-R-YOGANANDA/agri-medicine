from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles, hash_password
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

class UserStatusUpdate(BaseModel):
    account_status: str
    reason: Optional[str] = None

class CreateUserRequest(BaseModel):
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    role: str
    password: str
    assigned_shop_id: Optional[str] = None
    assigned_laboratory_id: Optional[str] = None

@router.get("/dashboard")
async def get_admin_dashboard(current_user=Depends(require_roles("admin")), db=Depends(get_db)):
    total_farmers = await db.farmers.count_documents({})
    pending_verifications = await db.farmers.count_documents({"verification_status": "submitted"})
    approved_farmers = await db.farmers.count_documents({"verification_status": "approved"})
    active_crop_cycles = await db.crop_cycles.count_documents({"crop_status": "active"})
    registered_shops = await db.shops.count_documents({})
    total_lab_requests = await db.lab_requests.count_documents({})
    pending_area_changes = await db.area_change_requests.count_documents({"status": "pending"})
    active_listings = await db.crop_listings.count_documents({"listing_status": "active"})
    
    recent_audits = await db.audit_logs.find({}).sort("created_at", -1).limit(10).to_list(10)
    
    return {
        "stats": {
            "total_farmers": total_farmers,
            "pending_verifications": pending_verifications,
            "approved_farmers": approved_farmers,
            "active_crop_cycles": active_crop_cycles,
            "registered_shops": registered_shops,
            "total_lab_requests": total_lab_requests,
            "pending_area_changes": pending_area_changes,
            "active_listings": active_listings,
        },
        "recent_audits": serialize_list(recent_audits),
        "system_status": {
            "environment": "active",
            "database": "connected",
            "server_time": now_utc().isoformat(),
        }
    }

@router.get("/users")
async def list_users(
    current_user=Depends(require_roles("admin")),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    role: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
):
    query = {}
    if role:
        query["role"] = role
    if status:
        query["account_status"] = status
    if search:
        query["$or"] = [
            {"full_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}},
        ]
        
    skip = (page - 1) * page_size
    users = await db.users.find(query).skip(skip).limit(page_size).to_list(page_size)
    total = await db.users.count_documents(query)
    
    cleaned_users = []
    for u in users:
        doc = serialize_doc(u)
        doc.pop("password_hash", None)
        cleaned_users.append(doc)
        
    return {
        "data": cleaned_users,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }

@router.post("/users", status_code=201)
async def create_user(
    request: CreateUserRequest,
    current_user=Depends(require_roles("admin")),
    db=Depends(get_db)
):
    valid_roles = ["farmer", "laboratory", "admin", "staff", "shopkeeper"]
    if request.role not in valid_roles:
        raise HTTPException(status_code=400, detail=f"Invalid role. Must be one of: {valid_roles}")
        
    query = {"$or": []}
    if request.email:
        query["$or"].append({"email": request.email.lower()})
    if request.phone:
        query["$or"].append({"phone": request.phone})
        
    if query["$or"]:
        existing = await db.users.find_one(query)
        if existing:
            raise HTTPException(status_code=409, detail="User with this email or phone already exists")
            
    user_doc = {
        "full_name": request.full_name,
        "email": request.email.lower() if request.email else None,
        "phone": request.phone,
        "password_hash": hash_password(request.password),
        "role": request.role,
        "account_status": "active",
        "verification_status": "approved" if request.role != "farmer" else "pending",
        "assigned_shop_id": request.assigned_shop_id,
        "assigned_laboratory_id": request.assigned_laboratory_id,
        "permissions": [],
        "created_at": now_utc(),
        "updated_at": now_utc(),
        "last_login_at": None,
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    # Audit log
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="admin",
        action="user_created",
        entity_type="user",
        entity_id=user_id,
        new_values={"role": request.role, "full_name": request.full_name}
    ))
    
    return {"message": "User created successfully", "user_id": user_id}

@router.patch("/users/{user_id}/status")
async def update_user_status(
    user_id: str,
    request: UserStatusUpdate,
    current_user=Depends(require_roles("admin")),
    db=Depends(get_db)
):
    valid_statuses = ["active", "suspended", "deactivated"]
    if request.account_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of: {valid_statuses}")
        
    target_user = await db.users.find_one({"_id": ObjectId(user_id)})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    old_status = target_user.get("account_status")
    await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"account_status": request.account_status, "updated_at": now_utc()}}
    )
    
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="admin",
        action="user_status_change",
        entity_type="user",
        entity_id=user_id,
        reason=request.reason or "",
        previous_values={"account_status": old_status},
        new_values={"account_status": request.account_status}
    ))
    
    return {"message": f"User status updated to {request.account_status}"}

@router.get("/audit-logs")
async def get_audit_logs(
    current_user=Depends(require_roles("admin")),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 25,
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
):
    query = {}
    if entity_type:
        query["entity_type"] = entity_type
    if action:
        query["action"] = action
        
    skip = (page - 1) * page_size
    logs = await db.audit_logs.find(query).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.audit_logs.count_documents(query)
    
    return {
        "data": serialize_list(logs),
        "total": total,
        "page": page,
        "page_size": page_size,
    }

