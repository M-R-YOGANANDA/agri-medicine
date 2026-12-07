from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()


class ApplicationPlanCreate(BaseModel):
    crop_cycle_id: str
    field_id: str
    product_id: str
    planned_area: float
    area_unit: str
    planned_quantity: float
    quantity_unit: str
    planned_date: str


class ApplicationCreate(BaseModel):
    crop_cycle_id: str
    field_id: str
    product_id: str
    purchase_id: Optional[str] = None
    actual_application_date: str
    actual_treated_area: float
    area_unit: str
    actual_quantity: float
    quantity_unit: str
    application_method: Optional[str] = None


@router.post("/plans", status_code=201)
async def create_application_plan(
    request: ApplicationPlanCreate,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    # Validate crop cycle ownership
    cycle = await db.crop_cycles.find_one({"crop_cycle_id": request.crop_cycle_id, "farmer_id": farmer["farmer_id"]})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found or not owned by this farmer")

    # Validate product label
    label = await db.product_labels.find_one(
        {"product_id": request.product_id, "verification_status": "verified"},
        sort=[("effective_date", -1)]
    )
    validation_status = "verified" if label else "label_not_verified"

    plan_id = generate_id("PLN")
    plan = {
        "plan_id": plan_id,
        "farmer_id": farmer["farmer_id"],
        "crop_cycle_id": request.crop_cycle_id,
        "field_id": request.field_id,
        "product_id": request.product_id,
        "planned_area": request.planned_area,
        "area_unit": request.area_unit,
        "planned_quantity": request.planned_quantity,
        "quantity_unit": request.quantity_unit,
        "planned_date": request.planned_date,
        "label_version": label.get("label_version") if label else None,
        "validation_status": validation_status,
        "confirmation_status": "pending",
        "created_at": now_utc(),
    }
    await db.application_plans.insert_one(plan)
    return {"message": "Application plan created", "plan_id": plan_id}


@router.get("/plans")
async def list_plans(current_user=Depends(get_current_user), db=Depends(get_db), page: int = 1):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        query = {"farmer_id": farmer["farmer_id"]} if farmer else {}
    else:
        query = {}
    skip = (page - 1) * 20
    plans = await db.application_plans.find(query).skip(skip).limit(20).to_list(20)
    total = await db.application_plans.count_documents(query)
    return {"data": serialize_list(plans), "total": total}


@router.post("/", status_code=201)
async def record_application(
    request: ApplicationCreate,
    current_user=Depends(require_roles("farmer", "staff")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])}) if current_user["role"] == "farmer" else None

    cycle = await db.crop_cycles.find_one({"crop_cycle_id": request.crop_cycle_id})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")

    if farmer and cycle["farmer_id"] != farmer["farmer_id"]:
        raise HTTPException(status_code=403, detail="Access denied")

    if request.actual_treated_area <= 0 or request.actual_quantity <= 0:
        raise HTTPException(status_code=400, detail="Area and quantity must be positive")

    app_id = generate_id("APP")
    application = {
        "application_id": app_id,
        "farmer_id": cycle["farmer_id"],
        "crop_cycle_id": request.crop_cycle_id,
        "field_id": request.field_id,
        "product_id": request.product_id,
        "purchase_id": request.purchase_id,
        "actual_application_date": request.actual_application_date,
        "actual_treated_area": request.actual_treated_area,
        "area_unit": request.area_unit,
        "actual_quantity": request.actual_quantity,
        "quantity_unit": request.quantity_unit,
        "application_method": request.application_method,
        "reported_by": str(current_user["_id"]),
        "evidence_references": [],
        "created_at": now_utc(),
    }
    await db.applications.insert_one(application)
    return {"message": "Application recorded", "application_id": app_id}


@router.get("/")
async def list_applications(current_user=Depends(get_current_user), db=Depends(get_db), page: int = 1, crop_cycle_id: Optional[str] = None):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        query = {"farmer_id": farmer["farmer_id"]} if farmer else {}
    else:
        query = {}
    if crop_cycle_id:
        query["crop_cycle_id"] = crop_cycle_id
    skip = (page - 1) * 20
    apps = await db.applications.find(query).sort("actual_application_date", -1).skip(skip).limit(20).to_list(20)
    total = await db.applications.count_documents(query)
    return {"data": serialize_list(apps), "total": total}

