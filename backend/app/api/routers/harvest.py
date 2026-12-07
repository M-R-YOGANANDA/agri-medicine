from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId
from datetime import datetime, date

router = APIRouter()


class HarvestDateChangeRequest(BaseModel):
    new_date: str
    reason: str


class ConfirmHarvestRequest(BaseModel):
    actual_harvest_date: str
    harvested_area: Optional[float] = None
    harvested_quantity: Optional[float] = None
    quantity_unit: Optional[str] = None


@router.post("/{crop_cycle_id}/harvest-date-change-requests", status_code=201)
async def request_harvest_date_change(
    crop_cycle_id: str,
    request: HarvestDateChangeRequest,
    current_user=Depends(require_roles("farmer", "staff", "admin")),
    db=Depends(get_db),
):
    cycle = await db.crop_cycles.find_one({"crop_cycle_id": crop_cycle_id})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")

    # Authorization check for farmer
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer or cycle["farmer_id"] != farmer["farmer_id"]:
            raise HTTPException(status_code=403, detail="Access denied")

    # Check PHI for each application
    phi_violations = []
    applications = await db.applications.find({"crop_cycle_id": crop_cycle_id}).to_list(100)
    try:
        new_harvest = datetime.strptime(request.new_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    for app in applications:
        label = await db.product_labels.find_one(
            {"product_id": app["product_id"], "verification_status": "verified"},
            sort=[("effective_date", -1)]
        )
        if label and label.get("pre_harvest_interval"):
            phi_days = label["pre_harvest_interval"]
            try:
                app_date = datetime.strptime(app["actual_application_date"][:10], "%Y-%m-%d").date()
                earliest_harvest = app_date + __import__("datetime").timedelta(days=phi_days)
                if new_harvest < earliest_harvest:
                    phi_violations.append({
                        "application_id": app["application_id"],
                        "product_id": app["product_id"],
                        "application_date": str(app_date),
                        "phi_days": phi_days,
                        "earliest_safe_harvest": str(earliest_harvest),
                        "proposed_harvest": str(new_harvest),
                    })
            except Exception:
                pass

    # Record the change
    history_entry = {
        "crop_cycle_id": crop_cycle_id,
        "previous_estimate": cycle.get("current_estimated_harvest_date"),
        "new_estimate": request.new_date,
        "reason": request.reason,
        "weather_reference": None,
        "requested_by": str(current_user["_id"]),
        "reviewed_by": None,
        "approval_status": "pending" if phi_violations else "auto_approved",
        "phi_violations": phi_violations,
        "created_at": now_utc(),
    }
    await db.harvest_date_history.insert_one(history_entry)

    if phi_violations:
        return {
            "message": "Harvest date change request submitted but PHI violations detected",
            "phi_violations": phi_violations,
            "status": "pending_review",
        }

    # Auto-approve if no PHI issues
    await db.crop_cycles.update_one(
        {"crop_cycle_id": crop_cycle_id},
        {"$set": {"current_estimated_harvest_date": request.new_date, "updated_at": now_utc()}}
    )

    # Notify farmer
    farmer = await db.farmers.find_one({"farmer_id": cycle["farmer_id"]})
    if farmer:
        await db.notifications.insert_one({
            "recipient_user_id": farmer["user_id"],
            "category": "harvest",
            "title": "Harvest Date Updated",
            "message": f"Estimated harvest date for {cycle['crop_name']} updated to {request.new_date}.",
            "related_entity_type": "crop_cycle",
            "related_entity_id": crop_cycle_id,
            "read_at": None,
            "created_at": now_utc(),
        })

    return {"message": "Harvest date updated", "new_date": request.new_date, "phi_violations": []}


@router.get("/{crop_cycle_id}/harvest-history")
async def get_harvest_history(crop_cycle_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    cycle = await db.crop_cycles.find_one({"crop_cycle_id": crop_cycle_id})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")

    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer or cycle["farmer_id"] != farmer["farmer_id"]:
            raise HTTPException(status_code=403, detail="Access denied")

    history = await db.harvest_date_history.find({"crop_cycle_id": crop_cycle_id}).sort("created_at", -1).to_list(50)
    return {"crop_cycle": serialize_doc(cycle), "history": serialize_list(history)}


@router.post("/{crop_cycle_id}/confirm-harvest")
async def confirm_harvest(
    crop_cycle_id: str,
    request: ConfirmHarvestRequest,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    cycle = await db.crop_cycles.find_one({"crop_cycle_id": crop_cycle_id, "farmer_id": farmer["farmer_id"]})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found or access denied")

    if cycle["crop_status"] not in ["active", "planned"]:
        raise HTTPException(status_code=400, detail="Cannot confirm harvest: crop cycle is not active")

    # Final PHI check
    phi_violations = []
    applications = await db.applications.find({"crop_cycle_id": crop_cycle_id}).to_list(100)
    try:
        harvest_date = datetime.strptime(request.actual_harvest_date[:10], "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    for app in applications:
        label = await db.product_labels.find_one(
            {"product_id": app["product_id"], "verification_status": "verified"},
            sort=[("effective_date", -1)]
        )
        if label and label.get("pre_harvest_interval"):
            phi_days = label["pre_harvest_interval"]
            try:
                app_date = datetime.strptime(app["actual_application_date"][:10], "%Y-%m-%d").date()
                earliest = app_date + __import__("datetime").timedelta(days=phi_days)
                if harvest_date < earliest:
                    phi_violations.append({
                        "product_id": app["product_id"],
                        "application_date": str(app_date),
                        "phi_days": phi_days,
                        "earliest_safe_harvest": str(earliest),
                    })
            except Exception:
                pass

    if phi_violations:
        return {
            "message": "Cannot confirm harvest - PHI violations detected",
            "phi_violations": phi_violations,
            "confirmed": False,
        }

    await db.crop_cycles.update_one(
        {"crop_cycle_id": crop_cycle_id},
        {"$set": {
            "actual_harvest_date": request.actual_harvest_date,
            "crop_status": "harvested",
            "updated_at": now_utc(),
        }}
    )

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="farmer",
        action="harvest_confirmed",
        entity_type="crop_cycle",
        entity_id=crop_cycle_id,
        new_values={"actual_harvest_date": request.actual_harvest_date},
    ))

    return {"message": "Harvest confirmed", "confirmed": True, "phi_violations": []}

