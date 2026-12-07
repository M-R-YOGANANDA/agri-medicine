from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

class StandardCreate(BaseModel):
    authority: str
    title: str
    official_source: str
    version: str
    effective_date: str
    applicable_crop_or_commodity: str
    applicable_product_or_analyte: str
    rule_type: str  # mrl, phi, organic_requirement, fertilizer_spec
    value: float
    unit: str

class StandardUpdate(BaseModel):
    title: Optional[str] = None
    value: Optional[float] = None
    unit: Optional[str] = None
    verification_status: Optional[str] = None
    superseded_by: Optional[str] = None

@router.get("/")
async def list_standards(
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    crop: Optional[str] = None,
    analyte: Optional[str] = None,
    rule_type: Optional[str] = None,
):
    query = {}
    if crop:
        query["applicable_crop_or_commodity"] = {"$regex": crop, "$options": "i"}
    if analyte:
        query["applicable_product_or_analyte"] = {"$regex": analyte, "$options": "i"}
    if rule_type:
        query["rule_type"] = rule_type
        
    skip = (page - 1) * page_size
    standards = await db.standards.find(query).skip(skip).limit(page_size).to_list(page_size)
    total = await db.standards.count_documents(query)
    
    return {
        "data": serialize_list(standards),
        "total": total,
        "page": page,
        "page_size": page_size,
    }

@router.get("/{standard_id}")
async def get_standard(standard_id: str, db=Depends(get_db)):
    standard = await db.standards.find_one({"standard_id": standard_id})
    if not standard:
        try:
            standard = await db.standards.find_one({"_id": ObjectId(standard_id)})
        except Exception:
            pass
    if not standard:
        raise HTTPException(status_code=404, detail="Agricultural standard not found")
        
    return serialize_doc(standard)

@router.post("/", status_code=201)
async def create_standard(
    request: StandardCreate,
    current_user=Depends(require_roles("admin")),
    db=Depends(get_db)
):
    standard_id = generate_id("STD")
    doc = {
        "standard_id": standard_id,
        "authority": request.authority,
        "title": request.title,
        "official_source": request.official_source,
        "version": request.version,
        "effective_date": request.effective_date,
        "applicable_crop_or_commodity": request.applicable_crop_or_commodity,
        "applicable_product_or_analyte": request.applicable_product_or_analyte,
        "rule_type": request.rule_type,
        "value": request.value,
        "unit": request.unit,
        "verification_status": "verified",
        "reviewed_by": str(current_user["_id"]),
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.standards.insert_one(doc)
    
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="admin",
        action="standard_created",
        entity_type="standard",
        entity_id=standard_id,
        new_values={"title": request.title, "rule_type": request.rule_type}
    ))
    
    return {"message": "Agricultural standard created", "standard_id": standard_id}

@router.patch("/{standard_id}")
async def update_standard(
    standard_id: str,
    request: StandardUpdate,
    current_user=Depends(require_roles("admin")),
    db=Depends(get_db)
):
    standard = await db.standards.find_one({"standard_id": standard_id})
    if not standard:
        raise HTTPException(status_code=404, detail="Standard not found")
        
    update = {"updated_at": now_utc()}
    if request.title is not None: update["title"] = request.title
    if request.value is not None: update["value"] = request.value
    if request.unit is not None: update["unit"] = request.unit
    if request.verification_status is not None: update["verification_status"] = request.verification_status
    if request.superseded_by is not None: update["superseded_by"] = request.superseded_by
    
    await db.standards.update_one({"standard_id": standard_id}, {"$set": update})
    
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="admin",
        action="standard_updated",
        entity_type="standard",
        entity_id=standard_id,
        new_values=update
    ))
    
    return {"message": "Standard updated"}

