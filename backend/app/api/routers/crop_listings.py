from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id
from bson import ObjectId

router = APIRouter()

LISTING_STATUSES = ["draft", "active", "sold", "withdrawn"]

CLASSIFICATIONS = [
    "organic_certification_verified",
    "conventional_records_available",
    "low_pesticide_use",
    "residue_test_compliant",
    "residue_testing_pending",
    "residue_testing_not_available",
    "additional_verification_required",
    "insufficient_data",
]


class CropListingCreate(BaseModel):
    crop_cycle_id: str
    crop_name: str
    harvest_date: Optional[str] = None
    quantity_available: float
    unit: str
    general_location: str
    certification_references: Optional[List[str]] = []


@router.post("/", status_code=201)
async def create_listing(
    request: CropListingCreate,
    current_user=Depends(require_roles("farmer")),
    db=Depends(get_db),
):
    farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    cycle = await db.crop_cycles.find_one({"crop_cycle_id": request.crop_cycle_id, "farmer_id": farmer["farmer_id"]})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found or not owned by farmer")

    if cycle.get("crop_status") not in ["harvested", "active"]:
        raise HTTPException(status_code=400, detail="Only harvested or active crops can be listed")

    listing_id = generate_id("LST")

    # Determine lab status
    lab_requests = await db.lab_requests.find({"crop_cycle_id": request.crop_cycle_id}).to_list(10)
    if lab_requests:
        any_ready = any(r["status"] == "report_ready" for r in lab_requests)
        lab_status = "report_available" if any_ready else "testing_in_progress"
    else:
        lab_status = "not_requested"

    # Determine classification
    classification = await _determine_classification(farmer["farmer_id"], request.crop_cycle_id, request.certification_references, db)

    listing = {
        "listing_id": listing_id,
        "farmer_id": farmer["farmer_id"],
        "crop_cycle_id": request.crop_cycle_id,
        "crop_name": request.crop_name,
        "harvest_date": request.harvest_date or cycle.get("actual_harvest_date"),
        "quantity_available": request.quantity_available,
        "unit": request.unit,
        "general_location": farmer.get("district", ""),
        "certification_references": request.certification_references,
        "laboratory_status": lab_status,
        "traceability_status": "records_available",
        "listing_status": "active",
        "classification": classification,
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.crop_listings.insert_one(listing)
    return {"message": "Crop listing created", "listing_id": listing_id, "classification": classification}


async def _determine_classification(farmer_id: str, crop_cycle_id: str, cert_refs: List[str], db) -> str:
    # Check certifications
    if cert_refs:
        cert = await db.certifications.find_one({
            "farmer_id": farmer_id,
            "certification_type": "organic",
            "verification_status": "verified",
        })
        if cert:
            return "organic_certification_verified"

    # Check residue tests
    lab_requests = await db.lab_requests.find({
        "crop_cycle_id": crop_cycle_id,
        "request_type": "pesticide_residue_testing",
    }).to_list(10)

    if lab_requests:
        for req in lab_requests:
            if req["status"] == "report_ready":
                return "residue_test_compliant"
        return "residue_testing_pending"

    # Check applications
    apps = await db.applications.count_documents({"crop_cycle_id": crop_cycle_id})
    if apps == 0:
        return "conventional_records_available"

    return "residue_testing_not_available"


@router.get("/")
async def list_listings(
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    status: Optional[str] = None,
):
    query = {}
    if status:
        query["listing_status"] = status
    else:
        query["listing_status"] = "active"

    skip = (page - 1) * page_size
    listings = await db.crop_listings.find(query).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.crop_listings.count_documents(query)
    return {"data": serialize_list(listings), "total": total, "page": page}


@router.get("/{listing_id}")
async def get_listing(listing_id: str, db=Depends(get_db)):
    listing = await db.crop_listings.find_one({"listing_id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return serialize_doc(listing)


@router.get("/{listing_id}/summary")
async def get_buyer_summary(listing_id: str, db=Depends(get_db)):
    """Public buyer-facing summary - only approved info."""
    listing = await db.crop_listings.find_one({"listing_id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    # Only return safe public fields
    return {
        "listing_id": listing["listing_id"],
        "crop_name": listing["crop_name"],
        "harvest_date": listing.get("harvest_date"),
        "quantity_available": listing["quantity_available"],
        "unit": listing["unit"],
        "general_location": listing.get("general_location"),
        "laboratory_status": listing.get("laboratory_status"),
        "traceability_status": listing.get("traceability_status"),
        "classification": listing.get("classification"),
        "listing_status": listing["listing_status"],
        "note": "This summary shows publicly available information only. Full production records are maintained privately.",
    }

