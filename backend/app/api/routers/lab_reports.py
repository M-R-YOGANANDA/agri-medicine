from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

REPORT_STATUSES = ["draft", "under_review", "published", "corrected", "superseded"]


class LabReportCreate(BaseModel):
    request_id: str
    sample_id: Optional[str] = None
    test_name: str
    test_date: str
    results: dict
    units: Optional[str] = None
    reference_standard_id: Optional[str] = None
    method: Optional[str] = None
    interpretation: str
    limitations: Optional[str] = None


@router.post("/", status_code=201)
async def create_lab_report(
    request: LabReportCreate,
    current_user=Depends(require_roles("laboratory")),
    db=Depends(get_db),
):
    req = await db.lab_requests.find_one({"request_id": request.request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Lab request not found")

    report_id = generate_id("RPT")
    report = {
        "report_id": report_id,
        "request_id": request.request_id,
        "sample_id": request.sample_id,
        "test_name": request.test_name,
        "test_date": request.test_date,
        "results": request.results,
        "units": request.units,
        "reference_standard_id": request.reference_standard_id,
        "method": request.method,
        "interpretation": request.interpretation,
        "limitations": request.limitations,
        "reviewed_by": str(current_user["_id"]),
        "report_version": 1,
        "report_status": "draft",
        "attachment_references": [],
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.lab_reports.insert_one(report)

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="laboratory",
        action="lab_report_created",
        entity_type="lab_report",
        entity_id=report_id,
    ))

    return {"message": "Lab report created", "report_id": report_id}


@router.post("/{report_id}/publish")
async def publish_report(
    report_id: str,
    current_user=Depends(require_roles("laboratory", "admin")),
    db=Depends(get_db),
):
    report = await db.lab_reports.find_one({"report_id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    if report["report_status"] not in ["draft", "under_review"]:
        raise HTTPException(status_code=400, detail="Report cannot be published from its current status")

    await db.lab_reports.update_one(
        {"report_id": report_id},
        {"$set": {"report_status": "published", "updated_at": now_utc()}}
    )

    # Update request status
    await db.lab_requests.update_one(
        {"request_id": report["request_id"]},
        {
            "$set": {"status": "report_ready", "updated_at": now_utc()},
            "$push": {"status_history": {"status": "report_ready", "timestamp": now_utc().isoformat()}}
        }
    )

    # Notify farmer
    req = await db.lab_requests.find_one({"request_id": report["request_id"]})
    if req:
        farmer = await db.farmers.find_one({"farmer_id": req["farmer_id"]})
        if farmer:
            await db.notifications.insert_one({
                "recipient_user_id": farmer["user_id"],
                "category": "laboratory",
                "title": "Laboratory Report Ready",
                "message": f"Your laboratory report for request {req['request_id']} is now available.",
                "related_entity_type": "lab_report",
                "related_entity_id": report_id,
                "read_at": None,
                "created_at": now_utc(),
            })

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role=current_user["role"],
        action="lab_report_published",
        entity_type="lab_report",
        entity_id=report_id,
    ))

    return {"message": "Report published"}


@router.get("/{report_id}")
async def get_report(report_id: str, current_user=Depends(get_current_user), db=Depends(get_db)):
    report = await db.lab_reports.find_one({"report_id": report_id})
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    # Authorization: farmer can only see published reports for their requests
    if current_user["role"] == "farmer":
        req = await db.lab_requests.find_one({"request_id": report["request_id"]})
        if req:
            farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
            if not farmer or req["farmer_id"] != farmer["farmer_id"]:
                raise HTTPException(status_code=403, detail="Access denied")
        if report["report_status"] != "published":
            raise HTTPException(status_code=403, detail="Report not yet published")

    return serialize_doc(report)


@router.get("/")
async def list_lab_reports(
    current_user=Depends(require_roles("laboratory", "admin")),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
):
    skip = (page - 1) * page_size
    reports = await db.lab_reports.find({}).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.lab_reports.count_documents({})
    return {"data": serialize_list(reports), "total": total, "page": page, "page_size": page_size}

