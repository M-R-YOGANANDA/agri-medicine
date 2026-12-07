from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

AREA_UNITS = ["acres", "hectares"]


class FieldCreateRequest(BaseModel):
    farm_id: Optional[str] = None
    field_name: str
    original_registered_area: float
    area_unit: str
    district: str
    village: str
    location_lat: Optional[float] = None
    location_lon: Optional[float] = None
    boundary_geometry: Optional[dict] = None


class FarmCreateRequest(BaseModel):
    farm_name: str
    general_location: str


@router.post("/farms", status_code=201)
async def create_farm(request: FarmCreateRequest, current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer or farmer.get("verification_status") != "approved":
        raise HTTPException(status_code=403, detail="Farmer must be approved to create farms")

    farm = {
        "farmer_id": farmer["farmer_id"],
        "farm_name": request.farm_name,
        "general_location": request.general_location,
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    result = await db.farms.insert_one(farm)
    return {"message": "Farm created", "farm_id": str(result.inserted_id)}


@router.get("/farms")
async def list_farms(current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    farms = await db.farms.find({"farmer_id": farmer["farmer_id"]}).to_list(100)
    return serialize_list(farms)


@router.post("/", status_code=201)
async def create_field(request: FieldCreateRequest, current_user=Depends(require_roles("farmer")), db=Depends(get_db)):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer or farmer.get("verification_status") != "approved":
        raise HTTPException(status_code=403, detail="Farmer must be approved to register fields")

    if request.area_unit not in AREA_UNITS:
        raise HTTPException(status_code=400, detail=f"area_unit must be one of: {AREA_UNITS}")
    if request.original_registered_area <= 0:
        raise HTTPException(status_code=400, detail="Area must be positive")

    location_meta = {}
    if request.location_lat and request.location_lon:
        location_meta = {"lat": request.location_lat, "lon": request.location_lon}

    field = {
        "farmer_id": farmer["farmer_id"],
        "farm_id": request.farm_id,
        "field_name": request.field_name,
        "original_registered_area": request.original_registered_area,
        "area_unit": request.area_unit,
        "approved_active_area": request.original_registered_area,
        "district": request.district,
        "village": request.village,
        "location_metadata": location_meta,
        "boundary_geometry": request.boundary_geometry,
        "status": "active",
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    result = await db.fields.insert_one(field)
    return {"message": "Field registered", "field_id": str(result.inserted_id)}


@router.get("/")
async def list_fields(
    current_user=Depends(require_roles("farmer", "staff", "admin")),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer:
            return []
        query = {"farmer_id": farmer["farmer_id"]}
    else:
        query = {}

    skip = (page - 1) * page_size
    fields = await db.fields.find(query).skip(skip).limit(page_size).to_list(page_size)
    total = await db.fields.count_documents(query)
    return {
        "data": serialize_list(fields),
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{field_id}")
async def get_field(field_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    field = await db.fields.find_one({"_id": ObjectId(field_id)})
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")

    # Ownership check for farmers
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer or field.get("farmer_id") != farmer.get("farmer_id"):
            raise HTTPException(status_code=403, detail="Access denied")

    return serialize_doc(field)

