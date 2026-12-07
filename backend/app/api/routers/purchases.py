from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id
from bson import ObjectId

router = APIRouter()


class PurchaseCreate(BaseModel):
    farmer_id: str
    product_id: str
    product_category: str
    crop_cycle_id: Optional[str] = None
    field_id: Optional[str] = None
    quantity: float
    unit: str
    purchase_date: str
    invoice_reference: Optional[str] = None
    intended_use: Optional[str] = None
    batch_number: Optional[str] = None


@router.post("/", status_code=201)
async def create_purchase(
    request: PurchaseCreate,
    current_user=Depends(require_roles("shopkeeper", "farmer")),
    db=Depends(get_db),
):
    if current_user["role"] == "shopkeeper":
        # Get shop for this shopkeeper
        shop = await db.shops.find_one({"owner_user_id": str(current_user["_id"])})
        if not shop:
            raise HTTPException(status_code=400, detail="No shop associated with this account")
        shop_id = shop["shop_id"]
    else:
        shop_id = None

    # Validate farmer exists
    farmer = await db.farmers.find_one({"farmer_id": request.farmer_id})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    # Validate product
    product = await db.products.find_one({"product_id": request.product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if request.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be positive")

    # Validate intended use
    validation_result = "not_checked"
    warnings = []
    if request.crop_cycle_id:
        cycle = await db.crop_cycles.find_one({"crop_cycle_id": request.crop_cycle_id})
        if cycle:
            # Check crop approval
            label = await db.product_labels.find_one(
                {"product_id": request.product_id, "verification_status": "verified"},
                sort=[("effective_date", -1)]
            )
            if label:
                approved = [c.lower() for c in label.get("approved_crops", [])]
                crop = cycle.get("crop_name", "").lower()
                if not any(crop in a or a in crop for a in approved):
                    warnings.append(f"Product may not be approved for {cycle.get('crop_name')}")
                    validation_result = "warning"
                else:
                    validation_result = "allowed"
            else:
                validation_result = "review_required"
                warnings.append("No verified product label available")

    purchase_id = generate_id("PUR")
    purchase = {
        "purchase_id": purchase_id,
        "farmer_id": request.farmer_id,
        "shop_id": shop_id,
        "product_id": request.product_id,
        "product_category": request.product_category,
        "crop_cycle_id": request.crop_cycle_id,
        "field_id": request.field_id,
        "quantity": request.quantity,
        "unit": request.unit,
        "purchase_date": request.purchase_date,
        "invoice_reference": request.invoice_reference,
        "batch_number": request.batch_number,
        "intended_use": request.intended_use,
        "validation_status": validation_result,
        "warnings": warnings,
        "created_by": str(current_user["_id"]),
        "created_at": now_utc(),
    }
    await db.purchases.insert_one(purchase)

    # Update inventory if shopkeeper
    if shop_id:
        await db.inventory.update_one(
            {"shop_id": shop_id, "product_id": request.product_id},
            {"$inc": {"available_quantity": -request.quantity}, "$set": {"updated_at": now_utc()}},
            upsert=False
        )

    # Notify farmer of warnings
    if warnings and farmer:
        await db.notifications.insert_one({
            "recipient_user_id": farmer["user_id"],
            "category": "purchase",
            "title": "Purchase Recorded with Warnings",
            "message": f"Purchase {purchase_id} recorded. Warnings: {'; '.join(warnings)}",
            "related_entity_type": "purchase",
            "related_entity_id": purchase_id,
            "read_at": None,
            "created_at": now_utc(),
        })

    return {
        "message": "Purchase recorded",
        "purchase_id": purchase_id,
        "validation_status": validation_result,
        "warnings": warnings,
    }


@router.get("/")
async def list_purchases(
    current_user=Depends(get_current_user),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    farmer_id: Optional[str] = None,
    product_category: Optional[str] = None,
):
    if current_user["role"] == "farmer":
        farmer = await db.farmers.find_one({"user_id": str(current_user["_id"])})
        query = {"farmer_id": farmer["farmer_id"]} if farmer else {}
    elif current_user["role"] == "shopkeeper":
        shop = await db.shops.find_one({"owner_user_id": str(current_user["_id"])})
        query = {"shop_id": shop["shop_id"]} if shop else {}
    else:
        query = {}
        if farmer_id:
            query["farmer_id"] = farmer_id

    if product_category:
        query["product_category"] = product_category

    skip = (page - 1) * page_size
    purchases = await db.purchases.find(query).sort("created_at", -1).skip(skip).limit(page_size).to_list(page_size)
    total = await db.purchases.count_documents(query)

    return {
        "data": serialize_list(purchases),
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/calculate-quantity")
async def calculate_recommended_quantity(
    product_id: str,
    crop_cycle_id: str,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    """Calculate label-based guidance for product quantity."""
    product = await db.products.find_one({"product_id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    cycle = await db.crop_cycles.find_one({"crop_cycle_id": crop_cycle_id})
    if not cycle:
        raise HTTPException(status_code=404, detail="Crop cycle not found")

    label = await db.product_labels.find_one(
        {"product_id": product_id, "verification_status": "verified"},
        sort=[("effective_date", -1)]
    )

    if not label:
        return {
            "result": "review_required",
            "reason": "No verified product label available. Cannot calculate quantity.",
            "product": serialize_doc(product),
        }

    if not label.get("application_rate") or not label.get("rate_unit"):
        return {
            "result": "review_required",
            "reason": "Product label does not specify a verified application rate.",
            "product": serialize_doc(product),
            "label": serialize_doc(label),
        }

    area = cycle.get("current_active_area", cycle.get("original_planted_area"))
    area_unit = cycle.get("area_unit", "acres")
    rate = label["application_rate"]
    rate_unit = label["rate_unit"]

    # Area-based calculation
    calculated_quantity = area * rate

    return {
        "result": "calculated",
        "calculation": {
            "area_used": area,
            "area_unit": area_unit,
            "product": product["product_name"],
            "label_rate": rate,
            "rate_unit": rate_unit,
            "calculation_method": "area_based",
            "calculated_quantity": calculated_quantity,
            "warnings": label.get("restrictions", []),
            "label_version": label.get("label_version"),
            "source": label.get("official_source", "Verified product label"),
        },
        "note": "This is label-based guidance only. Actual quantities may vary based on conditions.",
    }

