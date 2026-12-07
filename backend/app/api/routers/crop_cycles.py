from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id
from bson import ObjectId

router = APIRouter()

CROP_STATUSES = ["planned", "active", "harvested", "failed", "cancelled"]


class CropCycleCreateRequest(BaseModel):
    field_id: str
    crop_name: str
    crop_variety: Optional[str] = None
    intended_planting_date: str
    original_planted_area: float
    area_unit: str
    original_estimated_harvest_date: Optional[str] = None


class CropCycleUpdateRequest(BaseModel):
    actual_sowing_date: Optional[str] = None
    current_estimated_harvest_date: Optional[str] = None
    crop_status: Optional[str] = None


@router.post("/", status_code=201)
async def create_crop_cycle(
    request: CropCycleCreateRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer or farmer.get("verification_status") != "approved":
        raise HTTPException(status_code=403, detail="Farmer must be approved to register crop cycles")

    # Validate field ownership
    field = await db.fields.find_one({"_id": ObjectId(request.field_id)})
    if not field or field.get("farmer_id") != farmer["farmer_id"]:
        raise HTTPException(status_code=404, detail="Field not found or not owned by this farmer")

    if request.original_planted_area > field.get("approved_active_area", field["original_registered_area"]):
        raise HTTPException(
            status_code=400,
            detail="Planted area cannot exceed approved active field area"
        )

    crop_cycle_id = generate_id("CRP")
    cycle = {
        "crop_cycle_id": crop_cycle_id,
        "farmer_id": farmer["farmer_id"],
        "field_id": request.field_id,
        "crop_name": request.crop_name,
        "crop_variety": request.crop_variety,
        "intended_planting_date": request.intended_planting_date,
        "actual_sowing_date": None,
        "original_planted_area": request.original_planted_area,
        "current_active_area": request.original_planted_area,
        "failed_area": 0.0,
        "area_unit": request.area_unit,
        "original_estimated_harvest_date": request.original_estimated_harvest_date,
        "current_estimated_harvest_date": request.original_estimated_harvest_date,
        "actual_harvest_date": None,
        "crop_status": "planned",
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.crop_cycles.insert_one(cycle)
    return {"message": "Crop cycle created", "crop_cycle_id": crop_cycle_id}


@router.get("/")
async def list_crop_cycles(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    field_id: Optional[str] = None,
    status: Optional[str] = None,
):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        query = {"farmer_id": farmer["farmer_id"]} if farmer else {"farmer_id": "none"}
    else:
        query = {}

    if field_id:
        query["field_id"] = field_id
    if status:
        query["crop_status"] = status

    skip = (page - 1) * page_size
    cycles = await db.crop_cycles.find(query).skip(skip).limit(page_size).to_list(page_size)
    total = await db.crop_cycles.count_documents(query)

    return {
        "data": serialize_list(cycles),
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{crop_cycle_id}")
async def get_crop_cycle(crop_cycle_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    cycle = await db.crop_cycles.find_one({"crop_cycle_id": crop_cycle_id})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")

    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer or cycle["farmer_id"] != farmer["farmer_id"]:
            raise HTTPException(status_code=403, detail="Access denied")

    return serialize_doc(cycle)


@router.patch("/{crop_cycle_id}")
async def update_crop_cycle(
    crop_cycle_id: str,
    request: CropCycleUpdateRequest,
    current_user=Depends(require_roles("farmer", "staff", "admin")),
    db=Depends(get_db),
):
    cycle = await db.crop_cycles.find_one({"crop_cycle_id": crop_cycle_id})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")

    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer or cycle["farmer_id"] != farmer["farmer_id"]:
            raise HTTPException(status_code=403, detail="Access denied")

    update = {"updated_at": now_utc()}
    if request.actual_sowing_date:
        update["actual_sowing_date"] = request.actual_sowing_date
        update["crop_status"] = "active"
    if request.current_estimated_harvest_date:
        update["current_estimated_harvest_date"] = request.current_estimated_harvest_date
    if request.crop_status:
        if request.crop_status not in CROP_STATUSES:
            raise HTTPException(status_code=400, detail=f"Invalid status: {request.crop_status}")
        update["crop_status"] = request.crop_status

    await db.crop_cycles.update_one({"crop_cycle_id": crop_cycle_id}, {"$set": update})
    return {"message": "Crop cycle updated"}

