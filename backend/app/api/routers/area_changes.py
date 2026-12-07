from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

CHANGE_STATUSES = ["pending", "under_review", "approved", "rejected", "additional_info_required"]


class AreaChangeCreate(BaseModel):
    field_id: str
    crop_cycle_id: str
    previous_area: float
    proposed_active_area: float
    reported_failed_area: float
    area_unit: str
    reason: str
    gps_observations: Optional[List[dict]] = []


class AreaChangeReview(BaseModel):
    decision: str
    reason: str


@router.post("/", status_code=201)
async def create_area_change_request(
    request: AreaChangeCreate,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    # Validate
    if request.proposed_active_area < 0 or request.reported_failed_area < 0:
        raise HTTPException(status_code=400, detail="Areas must be non-negative")
    if abs((request.proposed_active_area + request.reported_failed_area) - request.previous_area) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Proposed area ({request.proposed_active_area}) + failed area ({request.reported_failed_area}) must equal previous area ({request.previous_area})"
        )

    # Check no pending request for same crop cycle
    existing = await db.area_change_requests.find_one({
        "crop_cycle_id": request.crop_cycle_id,
        "status": {"$in": ["pending", "under_review"]}
    })
    if existing:
        raise HTTPException(status_code=409, detail="A pending area change request already exists for this crop cycle")

    request_id = generate_id("ACR")
    acr = {
        "request_id": request_id,
        "field_id": request.field_id,
        "crop_cycle_id": request.crop_cycle_id,
        "farmer_id": farmer["farmer_id"],
        "previous_area": request.previous_area,
        "proposed_active_area": request.proposed_active_area,
        "reported_failed_area": request.reported_failed_area,
        "area_unit": request.area_unit,
        "reason": request.reason,
        "evidence_references": [],
        "gps_observations": request.gps_observations,
        "field_boundary_check_status": "pending",
        "requested_by": str(current_user["_id"]),
        "reviewer_id": None,
        "status": "pending",
        "review_reason": None,
        "created_at": now_utc(),
        "reviewed_at": None,
    }
    await db.area_change_requests.insert_one(acr)

    # Notify admins/staff
    admins = await db.users.find({"role": {"$in": ["admin", "staff"]}, "account_status": "active"}).to_list(10)
    for admin in admins:
        await db.notifications.insert_one({
            "recipient_user_id": str(admin["_id"]),
            "category": "area_change",
            "title": "New Area Change Request",
            "message": f"Farmer {farmer['farmer_id']} submitted an area change request for crop cycle {request.crop_cycle_id}.",
            "related_entity_type": "area_change_request",
            "related_entity_id": request_id,
            "read_at": None,
            "created_at": now_utc(),
        })

    return {"message": "Area change request submitted", "request_id": request_id}


@router.get("/")
async def list_area_changes(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
    page: int = 1,
    status: Optional[str] = None,
):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        query = {"farmer_id": farmer["farmer_id"]} if farmer else {}
    else:
        query = {}
    if status:
        query["status"] = status

    skip = (page - 1) * 20
    requests = await db.area_change_requests.find(query).sort("created_at", -1).skip(skip).limit(20).to_list(20)
    total = await db.area_change_requests.count_documents(query)
    return {"data": serialize_list(requests), "total": total}


@router.post("/{request_id}/approve")
async def approve_area_change(
    request_id: str,
    review: AreaChangeReview,
    current_user=Depends(require_roles("admin", "staff")),
    db=Depends(get_db),
):
    acr = await db.area_change_requests.find_one({"request_id": request_id})
    if not acr:
        raise HTTPException(status_code=404, detail="Area change request not found")
    if acr["status"] not in ["pending", "under_review"]:
        raise HTTPException(status_code=400, detail="Request is not in a reviewable state")
    if acr["requested_by"] == str(current_user["_id"]):
        raise HTTPException(status_code=403, detail="Cannot approve your own request")

    await db.area_change_requests.update_one(
        {"request_id": request_id},
        {"$set": {
            "status": "approved",
            "reviewer_id": str(current_user["_id"]),
            "review_reason": review.reason,
            "reviewed_at": now_utc(),
        }}
    )

    # Update crop cycle active area
    await db.crop_cycles.update_one(
        {"crop_cycle_id": acr["crop_cycle_id"]},
        {"$set": {
            "current_active_area": acr["proposed_active_area"],
            "failed_area": acr["reported_failed_area"],
            "updated_at": now_utc(),
        }}
    )

    # Update field approved area
    await db.fields.update_one(
        {"_id": ObjectId(acr["field_id"])},
        {"$set": {"approved_active_area": acr["proposed_active_area"], "updated_at": now_utc()}}
    )

    # Audit
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user["role"],
        action="area_change_approved",
        entity_type="area_change_request",
        entity_id=request_id,
        reason=review.reason,
        previous_values={"area": acr["previous_area"]},
        new_values={"area": acr["proposed_active_area"]},
    ))

    # Notify farmer
    farmer = await db.farmers.find_one({"farmer_id": acr["farmer_id"]})
    if farmer:
        await db.notifications.insert_one({
            "recipient_user_id": farmer["user_id"],
            "category": "area_change",
            "title": "Area Change Request Approved",
            "message": f"Your area change request has been approved. Active area updated to {acr['proposed_active_area']} {acr['area_unit']}.",
            "related_entity_type": "area_change_request",
            "related_entity_id": request_id,
            "read_at": None,
            "created_at": now_utc(),
        })

    return {"message": "Area change approved and applied"}


@router.post("/{request_id}/reject")
async def reject_area_change(
    request_id: str,
    review: AreaChangeReview,
    current_user=Depends(require_roles("admin", "staff")),
    db=Depends(get_db),
):
    acr = await db.area_change_requests.find_one({"request_id": request_id})
    if not acr:
        raise HTTPException(status_code=404, detail="Area change request not found")

    await db.area_change_requests.update_one(
        {"request_id": request_id},
        {"$set": {
            "status": "rejected",
            "reviewer_id": str(current_user["_id"]),
            "review_reason": review.reason,
            "reviewed_at": now_utc(),
        }}
    )

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user["role"],
        action="area_change_rejected",
        entity_type="area_change_request",
        entity_id=request_id,
        reason=review.reason,
    ))

    farmer = await db.farmers.find_one({"farmer_id": acr["farmer_id"]})
    if farmer:
        await db.notifications.insert_one({
            "recipient_user_id": farmer["user_id"],
            "category": "area_change",
            "title": "Area Change Request Rejected",
            "message": f"Your area change request was rejected. Reason: {review.reason}",
            "related_entity_type": "area_change_request",
            "related_entity_id": request_id,
            "read_at": None,
            "created_at": now_utc(),
        })

    return {"message": "Area change rejected"}

