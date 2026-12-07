from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

class InspectionCreate(BaseModel):
    field_id: str
    crop_cycle_id: Optional[str] = None
    farmer_id: str
    inspection_date: str
    observed_location: Optional[Dict[str, float]] = None
    observations: str
    recommendation: str
    status: str = "completed"

class AgriculturalAdviceCreate(BaseModel):
    farmer_id: str
    crop_cycle_id: Optional[str] = None
    advice_category: str
    explanation: str
    official_reference: Optional[str] = None
    follow_up_required: bool = False

@router.get("/dashboard")
async def get_staff_dashboard(current_user=Depends(require_roles("staff", "admin")), db=Depends(get_db)):
    staff_id = str(current_user["_id"])
    
    pending_inspections = await db.field_inspections.count_documents({"status": "pending"})
    recent_inspections = await db.field_inspections.find({}).sort("inspection_date", -1).limit(5).to_list(5)
    pending_area_changes = await db.area_change_requests.find({"status": "pending"}).sort("created_at", -1).limit(5).to_list(5)
    recent_health_reports = await db.crop_health_reports.find({"status": "submitted"}).sort("created_at", -1).limit(5).to_list(5)
    
    total_assigned_farmers = await db.farmers.count_documents({})
    total_fields = await db.fields.count_documents({})
    
    return {
        "stats": {
            "pending_inspections": pending_inspections,
            "total_farmers": total_assigned_farmers,
            "total_fields": total_fields,
            "pending_area_requests": len(pending_area_changes),
        },
        "recent_inspections": serialize_list(recent_inspections),
        "pending_area_changes": serialize_list(pending_area_changes),
        "recent_health_reports": serialize_list(recent_health_reports),
    }

@router.get("/inspections")
async def list_inspections(
    current_user=Depends(require_roles("staff", "admin")),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    field_id: Optional[str] = None,
    farmer_id: Optional[str] = None,
):
    query = {}
    if field_id:
        query["field_id"] = field_id
    if farmer_id:
        query["farmer_id"] = farmer_id
        
    skip = (page - 1) * page_size
    inspections = await db.field_inspections.find(query).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.field_inspections.count_documents(query)
    
    return {
        "data": serialize_list(inspections),
        "total": total,
        "page": page,
        "page_size": page_size,
    }

@router.post("/inspections", status_code=201)
async def create_inspection(
    request: InspectionCreate,
    current_user=Depends(require_roles("staff", "admin")),
    db=Depends(get_db)
):
    inspection_id = generate_id("INS")
    doc = {
        "inspection_id": inspection_id,
        "field_id": request.field_id,
        "crop_cycle_id": request.crop_cycle_id,
        "farmer_id": request.farmer_id,
        "staff_id": str(current_user["_id"]),
        "inspection_date": request.inspection_date,
        "observed_location": request.observed_location,
        "observations": request.observations,
        "evidence_references": [],
        "recommendation": request.recommendation,
        "status": request.status,
        "created_at": now_utc(),
    }
    await db.field_inspections.insert_one(doc)
    
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user.get("role", "staff"),
        action="inspection_recorded",
        entity_type="field_inspection",
        entity_id=inspection_id,
    ))
    
    return {"message": "Field inspection recorded", "inspection_id": inspection_id}

@router.post("/advice", status_code=201)
async def provide_guidance(
    request: AgriculturalAdviceCreate,
    current_user=Depends(require_roles("staff", "admin")),
    db=Depends(get_db)
):
    farmer = await db.farmers.find_one({"farmer_id": request.farmer_id})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
        
    advice_id = generate_id("ADV")
    advice_doc = {
        "advice_id": advice_id,
        "farmer_id": request.farmer_id,
        "crop_cycle_id": request.crop_cycle_id,
        "staff_id": str(current_user["_id"]),
        "advice_category": request.advice_category,
        "explanation": request.explanation,
        "official_reference": request.official_reference,
        "follow_up_required": request.follow_up_required,
        "created_at": now_utc(),
    }
    await db.agricultural_advice.insert_one(advice_doc)
    
    # Notify farmer
    await db.notifications.insert_one({
        "recipient_user_id": farmer["user_id"],
        "category": "advice",
        "title": f"Agricultural Advice: {request.advice_category.replace('_', ' ').title()}",
        "message": request.explanation,
        "related_entity_type": "advice",
        "related_entity_id": advice_id,
        "read_at": None,
        "created_at": now_utc(),
    })
    
    return {"message": "Agricultural advice delivered", "advice_id": advice_id}

