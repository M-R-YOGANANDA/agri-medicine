from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from app.core.database import get_db
from app.security.auth import get_current_user, require_roles
from app.core.utils import now_utc, serialize_doc, serialize_list, generate_id, audit_log_entry
from bson import ObjectId

router = APIRouter()

class InventoryItemCreate(BaseModel):
    product_id: str
    batch_id: str
    available_quantity: float
    unit: str
    expiry_date: Optional[str] = None

class InventoryAdjustment(BaseModel):
    adjustment_quantity: float  # can be positive or negative
    reason: str

class ShopRegisterRequest(BaseModel):
    shop_name: str
    address: str
    registration_reference: Optional[str] = None

@router.get("/dashboard")
async def get_shopkeeper_dashboard(current_user=Depends(require_roles("shopkeeper")), db=Depends(get_db)):
    user_id = str(current_user["_id"])
    shop = await db.shops.find_one({"owner_user_id": user_id})
    shop_id = shop.get("shop_id") if shop else None
    
    total_inventory_items = 0
    recent_sales = []
    low_stock_items = []
    
    if shop_id:
        total_inventory_items = await db.inventory.count_documents({"shop_id": shop_id})
        recent_sales = await db.purchases.find({"shop_id": shop_id}).sort("purchase_date", -1).limit(5).to_list(5)
        low_stock_items = await db.inventory.find({"shop_id": shop_id, "available_quantity": {"$lte": 10}}).limit(5).to_list(5)
        
    return {
        "shop": serialize_doc(shop) if shop else None,
        "stats": {
            "total_inventory_items": total_inventory_items,
            "recent_sales_count": len(recent_sales),
            "low_stock_count": len(low_stock_items),
        },
        "recent_sales": serialize_list(recent_sales),
        "low_stock_items": serialize_list(low_stock_items),
    }

@router.post("/shop", status_code=201)
async def register_shop(
    request: ShopRegisterRequest,
    current_user=Depends(require_roles("shopkeeper")),
    db=Depends(get_db)
):
    user_id = str(current_user["_id"])
    existing = await db.shops.find_one({"owner_user_id": user_id})
    if existing:
        raise HTTPException(status_code=400, detail="Shop already registered for this user")
        
    shop_id = generate_id("SHP")
    shop_doc = {
        "shop_id": shop_id,
        "shop_name": request.shop_name,
        "owner_user_id": user_id,
        "address": request.address,
        "registration_reference": request.registration_reference,
        "status": "active",
        "created_at": now_utc(),
    }
    await db.shops.insert_one(shop_doc)
    
    # Update user with assigned_shop_id
    await db.users.update_one({"_id": current_user["_id"]}, {"$set": {"assigned_shop_id": shop_id}})
    
    return {"message": "Shop registered successfully", "shop_id": shop_id}

@router.get("/farmer-lookup/{farmer_id}")
async def lookup_farmer(
    farmer_id: str,
    current_user=Depends(require_roles("shopkeeper", "staff", "admin")),
    db=Depends(get_db)
):
    farmer = await db.farmers.find_one({"farmer_id": farmer_id})
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
        
    fields = await db.fields.find({"farmer_id": farmer_id, "status": "active"}).to_list(50)
    crop_cycles = await db.crop_cycles.find({"farmer_id": farmer_id, "crop_status": {"$in": ["active", "planned"]}}).to_list(50)
    
    # Return authorized, non-sensitive farmer details for purchase validation
    return {
        "farmer_id": farmer["farmer_id"],
        "verification_status": farmer.get("verification_status"),
        "district": farmer.get("district"),
        "village": farmer.get("village"),
        "fields": [
            {
                "field_id": str(f["_id"]),
                "field_name": f["field_name"],
                "approved_active_area": f.get("approved_active_area", f["original_registered_area"]),
                "area_unit": f["area_unit"],
            }
            for f in fields
        ],
        "crop_cycles": [
            {
                "crop_cycle_id": c["crop_cycle_id"],
                "crop_name": c["crop_name"],
                "crop_variety": c.get("crop_variety"),
                "field_id": c["field_id"],
                "current_active_area": c.get("current_active_area", c["original_planted_area"]),
                "area_unit": c["area_unit"],
                "crop_status": c["crop_status"],
            }
            for c in crop_cycles
        ]
    }

@router.get("/inventory")
async def list_inventory(
    current_user=Depends(require_roles("shopkeeper")),
    db=Depends(get_db),
    page: int = 1,
    page_size: int = 20,
):
    user_id = str(current_user["_id"])
    shop = await db.shops.find_one({"owner_user_id": user_id})
    if not shop:
        return {"data": [], "total": 0, "page": page, "page_size": page_size}
        
    skip = (page - 1) * page_size
    items = await db.inventory.find({"shop_id": shop["shop_id"]}).skip(skip).limit(page_size).to_list(page_size)
    total = await db.inventory.count_documents({"shop_id": shop["shop_id"]})
    
    # Populate product names
    enriched = []
    for item in items:
        p = await db.products.find_one({"product_id": item["product_id"]})
        doc = serialize_doc(item)
        doc["product_name"] = p["product_name"] if p else "Unknown Product"
        doc["product_category"] = p.get("product_category") if p else "Unknown"
        enriched.append(doc)
        
    return {"data": enriched, "total": total, "page": page, "page_size": page_size}

@router.post("/inventory", status_code=201)
async def add_inventory_item(
    request: InventoryItemCreate,
    current_user=Depends(require_roles("shopkeeper")),
    db=Depends(get_db)
):
    user_id = str(current_user["_id"])
    shop = await db.shops.find_one({"owner_user_id": user_id})
    if not shop:
        raise HTTPException(status_code=400, detail="Shopkeeper must have a registered shop")
        
    product = await db.products.find_one({"product_id": request.product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found in master catalogue")
        
    if request.available_quantity < 0:
        raise HTTPException(status_code=400, detail="Initial quantity cannot be negative")
        
    doc = {
        "shop_id": shop["shop_id"],
        "product_id": request.product_id,
        "batch_id": request.batch_id,
        "available_quantity": request.available_quantity,
        "unit": request.unit,
        "expiry_date": request.expiry_date,
        "updated_at": now_utc(),
        "created_at": now_utc(),
    }
    result = await db.inventory.insert_one(doc)
    
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=user_id,
        actor_role="shopkeeper",
        action="inventory_item_added",
        entity_type="inventory",
        entity_id=str(result.inserted_id),
        new_values={"product_id": request.product_id, "quantity": request.available_quantity}
    ))
    
    return {"message": "Inventory stock added", "inventory_id": str(result.inserted_id)}

@router.patch("/inventory/{inventory_id}/adjust")
async def adjust_inventory(
    inventory_id: str,
    request: InventoryAdjustment,
    current_user=Depends(require_roles("shopkeeper")),
    db=Depends(get_db)
):
    user_id = str(current_user["_id"])
    shop = await db.shops.find_one({"owner_user_id": user_id})
    if not shop:
        raise HTTPException(status_code=403, detail="Access denied")
        
    item = await db.inventory.find_one({"_id": ObjectId(inventory_id), "shop_id": shop["shop_id"]})
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
        
    new_quantity = item["available_quantity"] + request.adjustment_quantity
    if new_quantity < 0:
        raise HTTPException(status_code=400, detail="Adjustment would result in negative inventory")
        
    await db.inventory.update_one(
        {"_id": ObjectId(inventory_id)},
        {"$set": {"available_quantity": new_quantity, "updated_at": now_utc()}}
    )
    
    await db.audit_logs.insert_one(audit_log_entry(
        actor_user_id=user_id,
        actor_role="shopkeeper",
        action="inventory_adjusted",
        entity_type="inventory",
        entity_id=inventory_id,
        reason=request.reason,
        previous_values={"available_quantity": item["available_quantity"]},
        new_values={"available_quantity": new_quantity}
    ))
    
    return {"message": "Inventory adjusted successfully", "new_quantity": new_quantity}

