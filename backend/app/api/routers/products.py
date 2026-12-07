from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

PRODUCT_CATEGORIES = ["pesticide", "fertilizer", "seed", "bio_pesticide", "micronutrient", "other"]
VERIFICATION_STATUSES = ["pending", "verified", "rejected", "under_review"]


class ProductCreate(BaseModel):
    product_name: str
    product_category: str
    manufacturer: str
    active_ingredients: Optional[List[str]] = []
    formulation: Optional[str] = None
    registration_reference: Optional[str] = None


class ProductLabelCreate(BaseModel):
    product_id: str
    label_version: str
    approved_crops: List[str]
    approved_target_pests: Optional[List[str]] = []
    application_rate: Optional[float] = None
    rate_unit: Optional[str] = None
    application_method: Optional[str] = None
    mixing_instructions: Optional[str] = None
    pre_harvest_interval: Optional[int] = None
    re_entry_interval: Optional[int] = None
    restrictions: Optional[List[str]] = []
    official_source: Optional[str] = None
    effective_date: Optional[str] = None
    expiry_or_review_date: Optional[str] = None


@router.get("/")
async def list_products(
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
    category: Optional[str] = None,
    search: Optional[str] = None,
    verification_status: Optional[str] = None,
):
    query = {}
    if category:
        query["product_category"] = category
    if verification_status:
        query["verification_status"] = verification_status
    if search:
        query["$text"] = {"$search": search}

    skip = (page - 1) * page_size
    products = await db.products.find(query).skip(skip).limit(page_size).to_list(page_size)
    total = await db.products.count_documents(query)

    return {
        "data": serialize_list(products),
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{product_id}")
async def get_product(product_id: str, db=Depends(get_db)):
    product = await db.products.find_one({"product_id": product_id})
    if not product:
        # Try by _id
        try:
            product = await db.products.find_one({"_id": ObjectId(product_id)})
        except Exception:
            pass
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    label = await db.product_labels.find_one(
        {"product_id": str(product["_id"]) if "product_id" not in product else product["product_id"],
         "verification_status": "verified"},
        sort=[("effective_date", -1)]
    )

    return {
        "product": serialize_doc(product),
        "label": serialize_doc(label),
    }


@router.post("/", status_code=201, dependencies=[Depends(require_roles("admin"))])
async def create_product(request: ProductCreate, current_user=Depends(get_current_user), db=Depends(get_db)):
    if request.product_category not in PRODUCT_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Invalid product category")

    product_id = generate_id("PRD")
    product = {
        "product_id": product_id,
        "product_name": request.product_name,
        "product_category": request.product_category,
        "manufacturer": request.manufacturer,
        "active_ingredients": request.active_ingredients,
        "formulation": request.formulation,
        "registration_reference": request.registration_reference,
        "verification_status": "pending",
        "source_reference": None,
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.products.insert_one(product)

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="admin",
        action="product_created",
        entity_type="product",
        entity_id=product_id,
        new_values={"product_name": request.product_name},
    ))

    return {"message": "Product created", "product_id": product_id}


@router.post("/labels", status_code=201, dependencies=[Depends(require_roles("admin"))])
async def create_product_label(
    request: ProductLabelCreate,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    label = {
        "product_id": request.product_id,
        "label_version": request.label_version,
        "approved_crops": request.approved_crops,
        "approved_target_pests": request.approved_target_pests,
        "application_rate": request.application_rate,
        "rate_unit": request.rate_unit,
        "application_method": request.application_method,
        "mixing_instructions": request.mixing_instructions,
        "pre_harvest_interval": request.pre_harvest_interval,
        "re_entry_interval": request.re_entry_interval,
        "restrictions": request.restrictions,
        "official_source": request.official_source,
        "effective_date": request.effective_date,
        "expiry_or_review_date": request.expiry_or_review_date,
        "verification_status": "pending",
        "verified_by": None,
        "created_at": now_utc(),
    }
    result = await db.product_labels.insert_one(label)

    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=str(current_user["_id"]),
        actor_role="admin",
        action="product_label_created",
        entity_type="product_label",
        entity_id=str(result.inserted_id),
    ))

    return {"message": "Product label created", "label_id": str(result.inserted_id)}


@router.post("/validate-intended-use")
async def validate_intended_use(
    product_id: str,
    crop_name: str,
    intended_use: Optional[str] = None,
    current_user=Depends(require_roles("shopkeeper", "farmer", "staff", "admin")),
    db=Depends(get_db),
):
    """Validate if a product can be used on a specific crop."""
    product = await db.products.find_one({"product_id": product_id})
    if not product:
        try:
            product = await db.products.find_one({"_id": ObjectId(product_id)})
        except Exception:
            pass

    if not product:
        return {
            "result": "review_required",
            "reason": "Product not found in the system",
            "source": None,
        }

    pid = product.get("product_id", str(product["_id"]))
    label = await db.product_labels.find_one(
        {"product_id": pid, "verification_status": "verified"},
        sort=[("effective_date", -1)]
    )

    if not label:
        return {
            "result": "review_required",
            "reason": "No verified product label found. Cannot confirm intended use.",
            "product": serialize_doc(product),
            "label": None,
        }

    approved_crops = [c.lower() for c in label.get("approved_crops", [])]
    crop_lower = crop_name.lower()
    crop_approved = any(crop_lower in c or c in crop_lower for c in approved_crops)

    if not crop_approved:
        return {
            "result": "blocked",
            "reason": f"Product '{product['product_name']}' is not approved for use on '{crop_name}' per verified label (version {label.get('label_version', 'unknown')}). Approved crops: {', '.join(label.get('approved_crops', []))}",
            "product": serialize_doc(product),
            "label": serialize_doc(label),
        }

    restrictions = label.get("restrictions", [])
    if restrictions:
        return {
            "result": "warning",
            "reason": f"Product approved for {crop_name} but has restrictions: {'; '.join(restrictions)}",
            "product": serialize_doc(product),
            "label": serialize_doc(label),
        }

    return {
        "result": "allowed",
        "reason": f"Product '{product['product_name']}' is approved for use on '{crop_name}' per verified label.",
        "product": serialize_doc(product),
        "label": serialize_doc(label),
    }

