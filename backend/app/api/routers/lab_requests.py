from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

REQUEST_STATUSES = [
    "received", "under_review", "additional_info_required",
    "sample_required", "sample_received", "under_testing",
    "expert_review_required", "report_ready", "closed", "rejected"
]

REQUEST_TYPES = [
    "pest_identification", "disease_investigation", "soil_testing",
    "water_testing", "pesticide_residue_testing", "nutrient_analysis", "other"
]


class LabRequestCreate(BaseModel):
    crop_cycle_id: str
    field_id: str
    request_type: str
    description: str
    priority: str = "normal"


class LabRequestStatusUpdate(BaseModel):
    new_status: str
    reason: Optional[str] = None
    additional_info: Optional[str] = None


@router.post("/", status_code=201)
async def create_lab_request(
    request: LabRequestCreate,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found")

    if request.request_type not in REQUEST_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid request type")

    request_id = generate_id("LAB")
    lab_req = {
        "request_id": request_id,
        "farmer_id": farmer["farmer_id"],
        "field_id": request.field_id,
        "crop_cycle_id": request.crop_cycle_id,
        "laboratory_id": None,
        "request_type": request.request_type,
        "description": request.description,
        "evidence_references": [],
        "application_history_references": [],
        "priority": request.priority,
        "status": "received",
        "status_history": [{"status": "received", "timestamp": now_utc().isoformat(), "note": "Request submitted"}],
        "assigned_to": None,
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.lab_requests.insert_one(lab_req)

    return {"message": "Laboratory request submitted", "request_id": request_id}


@router.get("/")
async def list_lab_requests(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    status: Optional[str] = None,
    priority: Optional[str] = None,
):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        query = {"farmer_id": farmer["farmer_id"]} if farmer else {"farmer_id": "none"}
    elif current_user["role"] == "laboratory":
        lab_user = await db.lab_users.find_one({"user_id": str(current_user["_id"])})
        query = {"laboratory_id": lab_user["laboratory_id"]} if lab_user else {}
    else:
        query = {}

    if status:
        query["status"] = status
    if priority:
        query["priority"] = priority

    skip = (page - 1) * page_size
    requests = await db.lab_requests.find(query).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.lab_requests.count_documents(query)

    return {
        "data": serialize_list(requests),
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{request_id}")
async def get_lab_request(request_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    req = await db.lab_requests.find_one({"request_id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Lab request not found")

    # Authorization
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        if not farmer or req["farmer_id"] != farmer["farmer_id"]:
            raise HTTPException(status_code=403, detail="Access denied")
    elif current_user["role"] == "laboratory":
        lab_user = await db.lab_users.find_one({"user_id": str(current_user["_id"])})
        if lab_user and req.get("laboratory_id") != lab_user.get("laboratory_id"):
            if req.get("laboratory_id") is not None:
                raise HTTPException(status_code=403, detail="This request belongs to a different laboratory")

    return serialize_doc(req)


@router.patch("/{request_id}/status")
async def update_lab_request_status(
    request_id: str,
    update: LabRequestStatusUpdate,
    current_user=Depends(require_roles("laboratory", "admin", "staff")),
    db=Depends(get_db),
):
    req = await db.lab_requests.find_one({"request_id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Lab request not found")

    if update.new_status not in REQUEST_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status")

    history_entry = {
        "status": update.new_status,
        "timestamp": now_utc().isoformat(),
        "updated_by": str(current_user["_id"]),
        "note": update.reason or "",
    }

    await db.lab_requests.update_one(
        {"request_id": request_id},
        {
            "$set": {"status": update.new_status, "updated_at": now_utc()},
            "$push": {"status_history": history_entry}
        }
    )

    # Notify farmer
    farmer_notif = {
        "received": "Your laboratory request has been received.",
        "under_review": "Your laboratory request is under review.",
        "additional_info_required": f"Additional information required: {update.reason or ''}",
        "sample_required": "A physical sample is required for your laboratory request.",
        "sample_received": "Your sample has been received by the laboratory.",
        "under_testing": "Your sample is under testing.",
        "report_ready": "Your laboratory report is ready.",
        "closed": "Your laboratory request has been closed.",
        "rejected": f"Your laboratory request was rejected. Reason: {update.reason or ''}",
    }

    # Get farmer user_id
    farmer = await db.farmers.find_one({"farmer_id": req["farmer_id"]})
    if farmer:
        await db.notifications.insert_one({
            "recipient_user_id": farmer["user_id"],
            "category": "laboratory",
            "title": f"Lab Request Update: {update.new_status.replace('_', ' ').title()}",
            "message": farmer_notif.get(update.new_status, f"Status updated to: {update.new_status}"),
            "related_entity_type": "lab_request",
            "related_entity_id": request_id,
            "read_at": None,
            "created_at": now_utc(),
        })

    return {"message": f"Status updated to '{update.new_status}'"}


@router.post("/{request_id}/samples", status_code=201)
async def add_sample(
    request_id: str,
    sample_type: str = Form(...),
    collection_date: str = Form(...),
    collection_details: str = Form(""),
    current_user=Depends(require_roles("laboratory", "staff")),
    db=Depends(get_db),
):
    req = await db.lab_requests.find_one({"request_id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Lab request not found")

    sample_id = generate_id("SMP")
    sample = {
        "sample_id": sample_id,
        "request_id": request_id,
        "sample_type": sample_type,
        "collection_date": collection_date,
        "collection_details": collection_details,
        "received_date": now_utc().isoformat(),
        "condition": "pending_check",
        "custody_history": [{"action": "received", "by": str(current_user["_id"]), "at": now_utc().isoformat()}],
        "status": "received",
        "created_at": now_utc(),
    }
    await db.lab_samples.insert_one(sample)

    # Update request status
    await db.lab_requests.update_one(
        {"request_id": request_id},
        {
            "$set": {"status": "sample_received", "updated_at": now_utc()},
            "$push": {"status_history": {"status": "sample_received", "timestamp": now_utc().isoformat(), "sample_id": sample_id}}
        }
    )

    return {"message": "Sample recorded", "sample_id": sample_id}

