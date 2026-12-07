"""
Smart Pesticide and Fertilizer Management System - Data Seeding Script
Crops: Maize, Paddy, Ginger, Turmeric, Arecanut, Coconut
Region: Karnataka, India
"""

import asyncio
import os
import sys
from datetime import datetime, timezone, timedelta

backend_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "backend")
sys.path.insert(0, backend_path)

from argon2 import PasswordHasher
from bson import ObjectId

ph = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2, hash_len=32, salt_len=16)

def now_utc():
    return datetime.now(timezone.utc)

def days_ago(n):
    return now_utc() - timedelta(days=n)

def days_from_now(n):
    return now_utc() + timedelta(days=n)

def hash_pw(password: str) -> str:
    return ph.hash(password)

def new_id():
    return ObjectId()


async def seed():
    print("Connecting to MongoDB...")
    from app.core.database import connect_db, get_db
    await connect_db()
    db = get_db()

    print("Clearing existing collections...")
    collections_to_clear = [
        "users", "farmers", "farms", "fields", "crop_cycles", "products", "product_labels",
        "shops", "inventory", "purchases", "application_plans", "applications",
        "lab_requests", "lab_samples", "lab_reports", "standards", "crop_listings",
        "notifications", "area_change_requests", "field_inspections", "audit_logs",
        "agricultural_advice", "harvest_date_history", "farmer_documents"
    ]
    for col in collections_to_clear:
        await db[col].delete_many({})
    print("  Collections cleared.")

    # =========================================================================
    # 1. USERS (5 roles)
    # =========================================================================
    print("Seeding users...")

    admin_id = new_id()
    staff_id = new_id()
    lab_id = new_id()
    farmer1_user_id = new_id()
    farmer2_user_id = new_id()
    farmer3_user_id = new_id()
    shop1_user_id = new_id()

    users = [
        {
            "_id": admin_id,
            "full_name": "Suresh Hegde",
            "email": "admin@agri.local",
            "phone": "+919449512300",
            "password_hash": hash_pw("Admin@123456"),
            "role": "admin",
            "account_status": "active",
            "verification_status": "approved",
            "permissions": ["all"],
            "created_at": days_ago(180),
            "updated_at": days_ago(1),
            "last_login_at": days_ago(1),
        },
        {
            "_id": staff_id,
            "full_name": "Mohan Gowda",
            "email": "staff@agri.local",
            "phone": "+919449512301",
            "password_hash": hash_pw("Staff@123456"),
            "role": "staff",
            "account_status": "active",
            "verification_status": "approved",
            "permissions": ["field_inspection", "guidance", "lab_requests"],
            "created_at": days_ago(150),
            "updated_at": days_ago(2),
            "last_login_at": days_ago(2),
        },
        {
            "_id": lab_id,
            "full_name": "Dr. Savitha Rao",
            "email": "lab@agri.local",
            "phone": "+919449512302",
            "password_hash": hash_pw("Lab@123456"),
            "role": "laboratory",
            "account_status": "active",
            "verification_status": "approved",
            "permissions": ["lab_reports", "lab_requests"],
            "created_at": days_ago(120),
            "updated_at": days_ago(3),
            "last_login_at": days_ago(3),
        },
        {
            "_id": farmer1_user_id,
            "full_name": "Ramesh Nayak",
            "email": "farmer@agri.local",
            "phone": "+919449512303",
            "password_hash": hash_pw("Farmer@123456"),
            "role": "farmer",
            "account_status": "active",
            "verification_status": "approved",
            "created_at": days_ago(100),
            "updated_at": days_ago(5),
            "last_login_at": days_ago(5),
        },
        {
            "_id": farmer2_user_id,
            "full_name": "Lakshmi Devi Naik",
            "email": "lakshmi.naik@agri.local",
            "phone": "+919449512304",
            "password_hash": hash_pw("Farmer@123456"),
            "role": "farmer",
            "account_status": "active",
            "verification_status": "approved",
            "created_at": days_ago(90),
            "updated_at": days_ago(4),
            "last_login_at": days_ago(4),
        },
        {
            "_id": farmer3_user_id,
            "full_name": "Krishnappa Shetty",
            "email": "krishna.shetty@agri.local",
            "phone": "+919449512305",
            "password_hash": hash_pw("Farmer@123456"),
            "role": "farmer",
            "account_status": "active",
            "verification_status": "approved",
            "created_at": days_ago(80),
            "updated_at": days_ago(7),
            "last_login_at": days_ago(7),
        },
        {
            "_id": shop1_user_id,
            "full_name": "Venkatesha Poojary",
            "email": "shop@agri.local",
            "phone": "+919449512306",
            "password_hash": hash_pw("Shop@123456"),
            "role": "shopkeeper",
            "account_status": "active",
            "verification_status": "approved",
            "created_at": days_ago(160),
            "updated_at": days_ago(6),
            "last_login_at": days_ago(6),
        },
    ]
    await db.users.insert_many(users)
    print(f"  {len(users)} users inserted.")

    # =========================================================================
    # 2. FARMERS
    # =========================================================================
    print("Seeding farmers...")

    farmer1_id = new_id()
    farmer2_id = new_id()
    farmer3_id = new_id()

    farmers = [
        {
            "_id": farmer1_id,
            "user_id": str(farmer1_user_id),
            "full_name": "Ramesh Nayak",
            "aadhaar_number": "4521 7832 1019",
            "address": "Sy No 45, Hosur Village, Shikaripura Taluk, Shivamogga District, Karnataka - 577427",
            "district": "Shivamogga",
            "taluk": "Shikaripura",
            "state": "Karnataka",
            "pincode": "577427",
            "land_documents": ["land_doc_ramesh_1.pdf"],
            "verification_status": "approved",
            "verified_by": str(admin_id),
            "verified_at": days_ago(90),
            "total_land_area_acres": 5.5,
            "created_at": days_ago(100),
            "updated_at": days_ago(5),
        },
        {
            "_id": farmer2_id,
            "user_id": str(farmer2_user_id),
            "full_name": "Lakshmi Devi Naik",
            "aadhaar_number": "6732 1094 5521",
            "address": "Sy No 12, Karkala Hobli, Udupi Taluk, Udupi District, Karnataka - 576101",
            "district": "Udupi",
            "taluk": "Udupi",
            "state": "Karnataka",
            "pincode": "576101",
            "land_documents": ["land_doc_lakshmi_1.pdf"],
            "verification_status": "approved",
            "verified_by": str(admin_id),
            "verified_at": days_ago(80),
            "total_land_area_acres": 3.2,
            "created_at": days_ago(90),
            "updated_at": days_ago(4),
        },
        {
            "_id": farmer3_id,
            "user_id": str(farmer3_user_id),
            "full_name": "Krishnappa Shetty",
            "aadhaar_number": "9101 2345 6782",
            "address": "Sy No 78, Puttur Town, Puttur Taluk, Dakshina Kannada District, Karnataka - 574201",
            "district": "Dakshina Kannada",
            "taluk": "Puttur",
            "state": "Karnataka",
            "pincode": "574201",
            "land_documents": ["land_doc_krishna_1.pdf"],
            "verification_status": "approved",
            "verified_by": str(admin_id),
            "verified_at": days_ago(70),
            "total_land_area_acres": 7.8,
            "created_at": days_ago(80),
            "updated_at": days_ago(7),
        },
    ]
    await db.farmers.insert_many(farmers)
    print(f"  {len(farmers)} farmers inserted.")

    # =========================================================================
    # 3. FIELDS
    # =========================================================================
    print("Seeding fields...")

    field1_id = new_id()  # Ramesh - Maize
    field2_id = new_id()  # Ramesh - Paddy
    field3_id = new_id()  # Lakshmi - Ginger
    field4_id = new_id()  # Lakshmi - Coconut
    field5_id = new_id()  # Krishnappa - Arecanut
    field6_id = new_id()  # Krishnappa - Turmeric

    fields = [
        {
            "_id": field1_id,
            "farmer_id": str(farmer1_id),
            "user_id": str(farmer1_user_id),
            "field_name": "Hosur North Field",
            "survey_number": "45/1A",
            "area_acres": 2.5,
            "location": {"type": "Point", "coordinates": [75.3497, 14.1623]},
            "district": "Shivamogga",
            "taluk": "Shikaripura",
            "soil_type": "Red Laterite",
            "water_source": "Borewell",
            "irrigation_type": "Drip",
            "status": "active",
            "created_at": days_ago(95),
            "updated_at": days_ago(10),
        },
        {
            "_id": field2_id,
            "farmer_id": str(farmer1_id),
            "user_id": str(farmer1_user_id),
            "field_name": "Hosur South Paddy Block",
            "survey_number": "45/2B",
            "area_acres": 3.0,
            "location": {"type": "Point", "coordinates": [75.3521, 14.1598]},
            "district": "Shivamogga",
            "taluk": "Shikaripura",
            "soil_type": "Black Cotton",
            "water_source": "Canal",
            "irrigation_type": "Flood",
            "status": "active",
            "created_at": days_ago(95),
            "updated_at": days_ago(15),
        },
        {
            "_id": field3_id,
            "farmer_id": str(farmer2_id),
            "user_id": str(farmer2_user_id),
            "field_name": "Karkala Ginger Plot",
            "survey_number": "12/3C",
            "area_acres": 1.5,
            "location": {"type": "Point", "coordinates": [74.9978, 13.2149]},
            "district": "Udupi",
            "taluk": "Udupi",
            "soil_type": "Red Loamy",
            "water_source": "River",
            "irrigation_type": "Sprinkler",
            "status": "active",
            "created_at": days_ago(85),
            "updated_at": days_ago(8),
        },
        {
            "_id": field4_id,
            "farmer_id": str(farmer2_id),
            "user_id": str(farmer2_user_id),
            "field_name": "Karkala Coconut Garden",
            "survey_number": "12/4D",
            "area_acres": 1.7,
            "location": {"type": "Point", "coordinates": [74.9990, 13.2130]},
            "district": "Udupi",
            "taluk": "Udupi",
            "soil_type": "Coastal Sandy Loam",
            "water_source": "Borewell",
            "irrigation_type": "Drip",
            "status": "active",
            "created_at": days_ago(85),
            "updated_at": days_ago(6),
        },
        {
            "_id": field5_id,
            "farmer_id": str(farmer3_id),
            "user_id": str(farmer3_user_id),
            "field_name": "Puttur Arecanut Garden",
            "survey_number": "78/1A",
            "area_acres": 4.5,
            "location": {"type": "Point", "coordinates": [75.5351, 12.7597]},
            "district": "Dakshina Kannada",
            "taluk": "Puttur",
            "soil_type": "Laterite",
            "water_source": "Borewell",
            "irrigation_type": "Drip",
            "status": "active",
            "created_at": days_ago(75),
            "updated_at": days_ago(9),
        },
        {
            "_id": field6_id,
            "farmer_id": str(farmer3_id),
            "user_id": str(farmer3_user_id),
            "field_name": "Puttur Turmeric Plot",
            "survey_number": "78/2B",
            "area_acres": 3.3,
            "location": {"type": "Point", "coordinates": [75.5380, 12.7570]},
            "district": "Dakshina Kannada",
            "taluk": "Puttur",
            "soil_type": "Red Laterite",
            "water_source": "Borewell",
            "irrigation_type": "Sprinkler",
            "status": "active",
            "created_at": days_ago(75),
            "updated_at": days_ago(11),
        },
    ]
    await db.fields.insert_many(fields)
    print(f"  {len(fields)} fields inserted.")

    # =========================================================================
    # 4. PRODUCTS (pesticides and fertilizers)
    # =========================================================================
    print("Seeding products...")

    prod1_id = new_id()  # Chlorpyrifos 20 EC
    prod2_id = new_id()  # Mancozeb 75 WP
    prod3_id = new_id()  # Imidacloprid 17.8 SL
    prod4_id = new_id()  # Carbendazim 50 WP
    prod5_id = new_id()  # Urea
    prod6_id = new_id()  # DAP
    prod7_id = new_id()  # Potassium Chloride
    prod8_id = new_id()  # Propiconazole 25 EC
    prod9_id = new_id()  # NPK 19-19-19

    products = [
        {
            "_id": prod1_id,
            "name": "Chlorpyrifos 20% EC",
            "common_name": "Chlorpyrifos",
            "type": "pesticide",
            "category": "insecticide",
            "active_ingredient": "Chlorpyrifos 20% w/v",
            "formulation": "EC",
            "manufacturer": "Coromandel International Ltd",
            "registration_number": "CIB-R-5023",
            "status": "approved",
            "approved_crops": ["maize", "paddy", "coconut", "arecanut"],
            "created_at": days_ago(200),
            "updated_at": days_ago(30),
        },
        {
            "_id": prod2_id,
            "name": "Mancozeb 75% WP",
            "common_name": "Mancozeb",
            "type": "pesticide",
            "category": "fungicide",
            "active_ingredient": "Mancozeb 75% w/w",
            "formulation": "WP",
            "manufacturer": "UPL Limited",
            "registration_number": "CIB-R-7841",
            "status": "approved",
            "approved_crops": ["paddy", "ginger", "turmeric", "maize"],
            "created_at": days_ago(200),
            "updated_at": days_ago(25),
        },
        {
            "_id": prod3_id,
            "name": "Imidacloprid 17.8% SL",
            "common_name": "Imidacloprid",
            "type": "pesticide",
            "category": "insecticide",
            "active_ingredient": "Imidacloprid 17.8% w/v",
            "formulation": "SL",
            "manufacturer": "Bayer CropScience",
            "registration_number": "CIB-R-9124",
            "status": "approved",
            "approved_crops": ["paddy", "maize", "coconut", "arecanut"],
            "created_at": days_ago(180),
            "updated_at": days_ago(20),
        },
        {
            "_id": prod4_id,
            "name": "Carbendazim 50% WP",
            "common_name": "Carbendazim",
            "type": "pesticide",
            "category": "fungicide",
            "active_ingredient": "Carbendazim 50% w/w",
            "formulation": "WP",
            "manufacturer": "BASF India Ltd",
            "registration_number": "CIB-R-6312",
            "status": "approved",
            "approved_crops": ["ginger", "turmeric", "paddy", "maize"],
            "created_at": days_ago(180),
            "updated_at": days_ago(15),
        },
        {
            "_id": prod5_id,
            "name": "Urea 46% N",
            "common_name": "Urea",
            "type": "fertilizer",
            "category": "nitrogenous",
            "active_ingredient": "Nitrogen 46% w/w",
            "formulation": "Granular",
            "manufacturer": "IFFCO",
            "registration_number": "FCO-UREA-001",
            "status": "approved",
            "approved_crops": ["maize", "paddy", "ginger", "turmeric", "arecanut", "coconut"],
            "created_at": days_ago(200),
            "updated_at": days_ago(30),
        },
        {
            "_id": prod6_id,
            "name": "DAP (Di-Ammonium Phosphate)",
            "common_name": "DAP",
            "type": "fertilizer",
            "category": "phosphatic",
            "active_ingredient": "N 18% + P2O5 46%",
            "formulation": "Granular",
            "manufacturer": "IFFCO",
            "registration_number": "FCO-DAP-001",
            "status": "approved",
            "approved_crops": ["maize", "paddy", "ginger", "turmeric", "arecanut", "coconut"],
            "created_at": days_ago(200),
            "updated_at": days_ago(30),
        },
        {
            "_id": prod7_id,
            "name": "Muriate of Potash (MOP)",
            "common_name": "Potassium Chloride",
            "type": "fertilizer",
            "category": "potassic",
            "active_ingredient": "K2O 60%",
            "formulation": "Granular",
            "manufacturer": "IFFCO",
            "registration_number": "FCO-MOP-001",
            "status": "approved",
            "approved_crops": ["maize", "paddy", "ginger", "turmeric", "arecanut", "coconut"],
            "created_at": days_ago(200),
            "updated_at": days_ago(30),
        },
        {
            "_id": prod8_id,
            "name": "Propiconazole 25% EC",
            "common_name": "Propiconazole",
            "type": "pesticide",
            "category": "fungicide",
            "active_ingredient": "Propiconazole 25% w/v",
            "formulation": "EC",
            "manufacturer": "Syngenta India Ltd",
            "registration_number": "CIB-R-8871",
            "status": "approved",
            "approved_crops": ["paddy", "maize", "ginger", "turmeric"],
            "created_at": days_ago(160),
            "updated_at": days_ago(10),
        },
        {
            "_id": prod9_id,
            "name": "NPK 19-19-19 Water Soluble",
            "common_name": "NPK 19:19:19",
            "type": "fertilizer",
            "category": "complex",
            "active_ingredient": "N 19% + P2O5 19% + K2O 19%",
            "formulation": "Water Soluble Powder",
            "manufacturer": "Coromandel International Ltd",
            "registration_number": "FCO-NPK-191919",
            "status": "approved",
            "approved_crops": ["maize", "paddy", "ginger", "turmeric", "arecanut", "coconut"],
            "created_at": days_ago(150),
            "updated_at": days_ago(12),
        },
    ]
    await db.products.insert_many(products)
    print(f"  {len(products)} products inserted.")

    # =========================================================================
    # 5. PRODUCT LABELS
    # =========================================================================
    print("Seeding product labels...")

    labels = [
        {
            "_id": new_id(),
            "product_id": str(prod1_id),
            "product_name": "Chlorpyrifos 20% EC",
            "crop": "maize",
            "target_pest": "Stem Borer (Chilo partellus)",
            "dose_per_acre": "400 mL in 200 L water",
            "method": "Foliar spray",
            "pre_harvest_interval_days": 28,
            "max_applications_per_season": 2,
            "safety_notes": "Wear PPE. Do not spray near water bodies. Toxic to bees.",
            "mrl_ppm": 0.01,
            "created_at": days_ago(180),
        },
        {
            "_id": new_id(),
            "product_id": str(prod1_id),
            "product_name": "Chlorpyrifos 20% EC",
            "crop": "paddy",
            "target_pest": "Brown Plant Hopper (Nilaparvata lugens)",
            "dose_per_acre": "500 mL in 200 L water",
            "method": "Foliar spray",
            "pre_harvest_interval_days": 30,
            "max_applications_per_season": 2,
            "safety_notes": "Wear PPE. Highly toxic to fish.",
            "mrl_ppm": 0.05,
            "created_at": days_ago(180),
        },
        {
            "_id": new_id(),
            "product_id": str(prod2_id),
            "product_name": "Mancozeb 75% WP",
            "crop": "paddy",
            "target_pest": "Blast (Pyricularia oryzae)",
            "dose_per_acre": "600 g in 200 L water",
            "method": "Foliar spray",
            "pre_harvest_interval_days": 15,
            "max_applications_per_season": 3,
            "safety_notes": "Avoid inhalation. Use mask and gloves.",
            "mrl_ppm": 2.0,
            "created_at": days_ago(175),
        },
        {
            "_id": new_id(),
            "product_id": str(prod2_id),
            "product_name": "Mancozeb 75% WP",
            "crop": "ginger",
            "target_pest": "Soft Rot (Pythium aphanidermatum)",
            "dose_per_acre": "800 g in 200 L water",
            "method": "Foliar spray / Soil drench",
            "pre_harvest_interval_days": 14,
            "max_applications_per_season": 3,
            "safety_notes": "Do not use within 14 days of harvest.",
            "mrl_ppm": 2.0,
            "created_at": days_ago(175),
        },
        {
            "_id": new_id(),
            "product_id": str(prod3_id),
            "product_name": "Imidacloprid 17.8% SL",
            "crop": "paddy",
            "target_pest": "Brown Plant Hopper",
            "dose_per_acre": "100 mL in 200 L water",
            "method": "Foliar spray",
            "pre_harvest_interval_days": 21,
            "max_applications_per_season": 2,
            "safety_notes": "Highly toxic to bees and fish. Avoid spray near flowering crops.",
            "mrl_ppm": 0.5,
            "created_at": days_ago(160),
        },
        {
            "_id": new_id(),
            "product_id": str(prod4_id),
            "product_name": "Carbendazim 50% WP",
            "crop": "ginger",
            "target_pest": "Rhizome Rot / Wilt",
            "dose_per_acre": "400 g in 200 L water",
            "method": "Soil drench",
            "pre_harvest_interval_days": 30,
            "max_applications_per_season": 2,
            "safety_notes": "Avoid contact with skin. Wash hands after use.",
            "mrl_ppm": 1.0,
            "created_at": days_ago(160),
        },
        {
            "_id": new_id(),
            "product_id": str(prod4_id),
            "product_name": "Carbendazim 50% WP",
            "crop": "turmeric",
            "target_pest": "Rhizome Rot",
            "dose_per_acre": "400 g in 200 L water",
            "method": "Soil drench",
            "pre_harvest_interval_days": 30,
            "max_applications_per_season": 2,
            "safety_notes": "Avoid contact with skin. Wash hands after use.",
            "mrl_ppm": 1.0,
            "created_at": days_ago(160),
        },
        {
            "_id": new_id(),
            "product_id": str(prod8_id),
            "product_name": "Propiconazole 25% EC",
            "crop": "paddy",
            "target_pest": "Sheath Blight (Rhizoctonia solani)",
            "dose_per_acre": "200 mL in 200 L water",
            "method": "Foliar spray",
            "pre_harvest_interval_days": 21,
            "max_applications_per_season": 2,
            "safety_notes": "Do not mix with alkaline products. Use protective clothing.",
            "mrl_ppm": 0.1,
            "created_at": days_ago(140),
        },
    ]
    await db.product_labels.insert_many(labels)
    print(f"  {len(labels)} product labels inserted.")

    # =========================================================================
    # 6. SHOPS & INVENTORY
    # =========================================================================
    print("Seeding shops and inventory...")

    shop1_id = new_id()

    await db.shops.insert_one({
        "_id": shop1_id,
        "user_id": str(shop1_user_id),
        "shop_name": "Poojary Agro Inputs",
        "owner_name": "Venkatesha Poojary",
        "license_number": "KA-DK-AGR-2019-0472",
        "address": "Main Road, Puttur, Dakshina Kannada - 574201",
        "district": "Dakshina Kannada",
        "phone": "+919449512306",
        "status": "active",
        "created_at": days_ago(160),
        "updated_at": days_ago(6),
    })

    inventory_items = [
        {
            "_id": new_id(),
            "shop_id": str(shop1_id),
            "product_id": str(prod1_id),
            "product_name": "Chlorpyrifos 20% EC",
            "batch_number": "CHL-2024-B01",
            "quantity_in_stock": 120,
            "unit": "litre",
            "manufacture_date": days_ago(200).date().isoformat(),
            "expiry_date": days_from_now(365).date().isoformat(),
            "purchase_price": 285.0,
            "selling_price": 320.0,
            "created_at": days_ago(30),
            "updated_at": days_ago(5),
        },
        {
            "_id": new_id(),
            "shop_id": str(shop1_id),
            "product_id": str(prod2_id),
            "product_name": "Mancozeb 75% WP",
            "batch_number": "MAN-2024-B02",
            "quantity_in_stock": 200,
            "unit": "kg",
            "manufacture_date": days_ago(180).date().isoformat(),
            "expiry_date": days_from_now(400).date().isoformat(),
            "purchase_price": 180.0,
            "selling_price": 210.0,
            "created_at": days_ago(28),
            "updated_at": days_ago(4),
        },
        {
            "_id": new_id(),
            "shop_id": str(shop1_id),
            "product_id": str(prod5_id),
            "product_name": "Urea 46% N",
            "batch_number": "UREA-2024-B01",
            "quantity_in_stock": 500,
            "unit": "kg",
            "manufacture_date": days_ago(60).date().isoformat(),
            "expiry_date": days_from_now(730).date().isoformat(),
            "purchase_price": 266.5,
            "selling_price": 280.0,
            "created_at": days_ago(20),
            "updated_at": days_ago(3),
        },
        {
            "_id": new_id(),
            "shop_id": str(shop1_id),
            "product_id": str(prod6_id),
            "product_name": "DAP (Di-Ammonium Phosphate)",
            "batch_number": "DAP-2024-B01",
            "quantity_in_stock": 400,
            "unit": "kg",
            "manufacture_date": days_ago(55).date().isoformat(),
            "expiry_date": days_from_now(700).date().isoformat(),
            "purchase_price": 1350.0,
            "selling_price": 1400.0,
            "created_at": days_ago(18),
            "updated_at": days_ago(2),
        },
        {
            "_id": new_id(),
            "shop_id": str(shop1_id),
            "product_id": str(prod4_id),
            "product_name": "Carbendazim 50% WP",
            "batch_number": "CARB-2024-B01",
            "quantity_in_stock": 80,
            "unit": "kg",
            "manufacture_date": days_ago(160).date().isoformat(),
            "expiry_date": days_from_now(500).date().isoformat(),
            "purchase_price": 310.0,
            "selling_price": 350.0,
            "created_at": days_ago(25),
            "updated_at": days_ago(4),
        },
    ]
    await db.inventory.insert_many(inventory_items)
    print(f"  1 shop + {len(inventory_items)} inventory items inserted.")

    # =========================================================================
    # 7. CROP CYCLES
    # =========================================================================
    print("Seeding crop cycles...")

    cc1_id = new_id()  # Ramesh - Maize on field1
    cc2_id = new_id()  # Ramesh - Paddy on field2
    cc3_id = new_id()  # Lakshmi - Ginger on field3
    cc4_id = new_id()  # Lakshmi - Coconut on field4
    cc5_id = new_id()  # Krishnappa - Arecanut on field5
    cc6_id = new_id()  # Krishnappa - Turmeric on field6

    crop_cycles = [
        {
            "_id": cc1_id,
            "farmer_id": str(farmer1_id),
            "field_id": str(field1_id),
            "crop_name": "maize",
            "crop_variety": "Pioneer 30V92",
            "season": "Kharif 2024",
            "sowing_date": days_ago(75).date().isoformat(),
            "expected_harvest_date": days_from_now(30).date().isoformat(),
            "area_acres": 2.5,
            "seed_source": "Karnataka State Seed Corporation",
            "status": "active",
            "created_at": days_ago(76),
            "updated_at": days_ago(10),
        },
        {
            "_id": cc2_id,
            "farmer_id": str(farmer1_id),
            "field_id": str(field2_id),
            "crop_name": "paddy",
            "crop_variety": "IR-64",
            "season": "Kharif 2024",
            "sowing_date": days_ago(90).date().isoformat(),
            "expected_harvest_date": days_from_now(15).date().isoformat(),
            "area_acres": 3.0,
            "seed_source": "Karnataka State Seed Corporation",
            "status": "active",
            "created_at": days_ago(91),
            "updated_at": days_ago(7),
        },
        {
            "_id": cc3_id,
            "farmer_id": str(farmer2_id),
            "field_id": str(field3_id),
            "crop_name": "ginger",
            "crop_variety": "Maran Local",
            "season": "Kharif 2024",
            "sowing_date": days_ago(120).date().isoformat(),
            "expected_harvest_date": days_from_now(90).date().isoformat(),
            "area_acres": 1.5,
            "seed_source": "Own Stock (Rhizome)",
            "status": "active",
            "created_at": days_ago(121),
            "updated_at": days_ago(5),
        },
        {
            "_id": cc4_id,
            "farmer_id": str(farmer2_id),
            "field_id": str(field4_id),
            "crop_name": "coconut",
            "crop_variety": "West Coast Tall",
            "season": "Perennial",
            "sowing_date": days_ago(365 * 3).date().isoformat(),
            "expected_harvest_date": None,
            "area_acres": 1.7,
            "seed_source": "Own Garden",
            "status": "active",
            "created_at": days_ago(365 * 3),
            "updated_at": days_ago(6),
        },
        {
            "_id": cc5_id,
            "farmer_id": str(farmer3_id),
            "field_id": str(field5_id),
            "crop_name": "arecanut",
            "crop_variety": "Mangala",
            "season": "Perennial",
            "sowing_date": days_ago(365 * 5).date().isoformat(),
            "expected_harvest_date": None,
            "area_acres": 4.5,
            "seed_source": "Own Garden",
            "status": "active",
            "created_at": days_ago(365 * 5),
            "updated_at": days_ago(9),
        },
        {
            "_id": cc6_id,
            "farmer_id": str(farmer3_id),
            "field_id": str(field6_id),
            "crop_name": "turmeric",
            "crop_variety": "Pratibha",
            "season": "Kharif 2024",
            "sowing_date": days_ago(110).date().isoformat(),
            "expected_harvest_date": days_from_now(150).date().isoformat(),
            "area_acres": 3.3,
            "seed_source": "Karnataka Spices Board",
            "status": "active",
            "created_at": days_ago(111),
            "updated_at": days_ago(11),
        },
    ]
    await db.crop_cycles.insert_many(crop_cycles)
    print(f"  {len(crop_cycles)} crop cycles inserted.")

    # =========================================================================
    # 8. PURCHASES
    # =========================================================================
    print("Seeding purchases...")

    purch1_id = new_id()
    purch2_id = new_id()
    purch3_id = new_id()
    purch4_id = new_id()
    purch5_id = new_id()

    purchases = [
        {
            "_id": purch1_id,
            "farmer_id": str(farmer1_id),
            "shop_id": str(shop1_id),
            "product_id": str(prod1_id),
            "product_name": "Chlorpyrifos 20% EC",
            "quantity": 2.0,
            "unit": "litre",
            "price_per_unit": 320.0,
            "total_price": 640.0,
            "batch_number": "CHL-2024-B01",
            "purpose": "Stem Borer control in Maize",
            "crop_cycle_id": str(cc1_id),
            "bill_number": "PAI-2024-0081",
            "purchase_date": days_ago(50).date().isoformat(),
            "created_at": days_ago(50),
            "updated_at": days_ago(50),
        },
        {
            "_id": purch2_id,
            "farmer_id": str(farmer1_id),
            "shop_id": str(shop1_id),
            "product_id": str(prod5_id),
            "product_name": "Urea 46% N",
            "quantity": 50.0,
            "unit": "kg",
            "price_per_unit": 280.0,
            "total_price": 14000.0,
            "batch_number": "UREA-2024-B01",
            "purpose": "Topdressing for Paddy",
            "crop_cycle_id": str(cc2_id),
            "bill_number": "PAI-2024-0082",
            "purchase_date": days_ago(45).date().isoformat(),
            "created_at": days_ago(45),
            "updated_at": days_ago(45),
        },
        {
            "_id": purch3_id,
            "farmer_id": str(farmer2_id),
            "shop_id": str(shop1_id),
            "product_id": str(prod4_id),
            "product_name": "Carbendazim 50% WP",
            "quantity": 1.0,
            "unit": "kg",
            "price_per_unit": 350.0,
            "total_price": 350.0,
            "batch_number": "CARB-2024-B01",
            "purpose": "Soft Rot prevention in Ginger",
            "crop_cycle_id": str(cc3_id),
            "bill_number": "PAI-2024-0091",
            "purchase_date": days_ago(40).date().isoformat(),
            "created_at": days_ago(40),
            "updated_at": days_ago(40),
        },
        {
            "_id": purch4_id,
            "farmer_id": str(farmer2_id),
            "shop_id": str(shop1_id),
            "product_id": str(prod6_id),
            "product_name": "DAP (Di-Ammonium Phosphate)",
            "quantity": 25.0,
            "unit": "kg",
            "price_per_unit": 1400.0,
            "total_price": 35000.0,
            "batch_number": "DAP-2024-B01",
            "purpose": "Basal application for Coconut",
            "crop_cycle_id": str(cc4_id),
            "bill_number": "PAI-2024-0092",
            "purchase_date": days_ago(35).date().isoformat(),
            "created_at": days_ago(35),
            "updated_at": days_ago(35),
        },
        {
            "_id": purch5_id,
            "farmer_id": str(farmer3_id),
            "shop_id": str(shop1_id),
            "product_id": str(prod2_id),
            "product_name": "Mancozeb 75% WP",
            "quantity": 2.0,
            "unit": "kg",
            "price_per_unit": 210.0,
            "total_price": 420.0,
            "batch_number": "MAN-2024-B02",
            "purpose": "Leaf Blotch control in Turmeric",
            "crop_cycle_id": str(cc6_id),
            "bill_number": "PAI-2024-0101",
            "purchase_date": days_ago(30).date().isoformat(),
            "created_at": days_ago(30),
            "updated_at": days_ago(30),
        },
    ]
    await db.purchases.insert_many(purchases)
    print(f"  {len(purchases)} purchases inserted.")

    # =========================================================================
    # 9. APPLICATIONS
    # =========================================================================
    print("Seeding applications...")

    applications = [
        {
            "_id": new_id(),
            "farmer_id": str(farmer1_id),
            "field_id": str(field1_id),
            "crop_cycle_id": str(cc1_id),
            "product_id": str(prod1_id),
            "purchase_id": str(purch1_id),
            "product_name": "Chlorpyrifos 20% EC",
            "crop": "maize",
            "target_pest": "Stem Borer",
            "application_date": days_ago(48).date().isoformat(),
            "quantity_used": 1.0,
            "unit": "litre",
            "area_covered_acres": 2.5,
            "method": "Knapsack sprayer, Foliar spray",
            "weather_conditions": "Clear sky, Wind < 5 km/h, Temp 27°C",
            "applicator": "Ramesh Nayak (self)",
            "pre_harvest_interval_days": 28,
            "status": "completed",
            "created_at": days_ago(48),
            "updated_at": days_ago(48),
        },
        {
            "_id": new_id(),
            "farmer_id": str(farmer1_id),
            "field_id": str(field2_id),
            "crop_cycle_id": str(cc2_id),
            "product_id": str(prod5_id),
            "purchase_id": str(purch2_id),
            "product_name": "Urea 46% N",
            "crop": "paddy",
            "target_pest": "N/A - Fertilizer application",
            "application_date": days_ago(43).date().isoformat(),
            "quantity_used": 50.0,
            "unit": "kg",
            "area_covered_acres": 3.0,
            "method": "Broadcast",
            "weather_conditions": "Overcast, expected light rain, ideal for urea",
            "applicator": "Ramesh Nayak (self)",
            "pre_harvest_interval_days": 0,
            "status": "completed",
            "created_at": days_ago(43),
            "updated_at": days_ago(43),
        },
        {
            "_id": new_id(),
            "farmer_id": str(farmer2_id),
            "field_id": str(field3_id),
            "crop_cycle_id": str(cc3_id),
            "product_id": str(prod4_id),
            "purchase_id": str(purch3_id),
            "product_name": "Carbendazim 50% WP",
            "crop": "ginger",
            "target_pest": "Soft Rot / Rhizome Rot",
            "application_date": days_ago(38).date().isoformat(),
            "quantity_used": 0.8,
            "unit": "kg",
            "area_covered_acres": 1.5,
            "method": "Soil drench at base",
            "weather_conditions": "Clear, morning application",
            "applicator": "Lakshmi Devi Naik (self)",
            "pre_harvest_interval_days": 30,
            "status": "completed",
            "created_at": days_ago(38),
            "updated_at": days_ago(38),
        },
    ]
    await db.applications.insert_many(applications)
    print(f"  {len(applications)} applications inserted.")

    # =========================================================================
    # 10. LABORATORY REQUESTS & REPORTS
    # =========================================================================
    print("Seeding lab requests and reports...")

    lab_req1_id = new_id()
    lab_req2_id = new_id()

    lab_requests = [
        {
            "_id": lab_req1_id,
            "farmer_id": str(farmer1_id),
            "field_id": str(field2_id),
            "crop_cycle_id": str(cc2_id),
            "crop": "paddy",
            "requested_by_user_id": str(farmer1_user_id),
            "requested_by_role": "farmer",
            "test_type": "pesticide_residue",
            "sample_type": "grain",
            "sample_description": "IR-64 Paddy grain sample before harvest",
            "priority": "normal",
            "status": "completed",
            "requested_date": days_ago(20).date().isoformat(),
            "received_date": days_ago(18).date().isoformat(),
            "created_at": days_ago(20),
            "updated_at": days_ago(12),
        },
        {
            "_id": lab_req2_id,
            "farmer_id": str(farmer2_id),
            "field_id": str(field3_id),
            "crop_cycle_id": str(cc3_id),
            "crop": "ginger",
            "requested_by_user_id": str(staff_id),
            "requested_by_role": "staff",
            "test_type": "disease_identification",
            "sample_type": "rhizome",
            "sample_description": "Ginger rhizome showing rot symptoms from plot 12/3C",
            "priority": "high",
            "status": "in_progress",
            "requested_date": days_ago(8).date().isoformat(),
            "received_date": days_ago(7).date().isoformat(),
            "created_at": days_ago(8),
            "updated_at": days_ago(5),
        },
    ]
    await db.lab_requests.insert_many(lab_requests)

    lab_reports = [
        {
            "_id": new_id(),
            "lab_request_id": str(lab_req1_id),
            "farmer_id": str(farmer1_id),
            "crop": "paddy",
            "field_id": str(field2_id),
            "test_type": "pesticide_residue",
            "performed_by": str(lab_id),
            "lab_name": "Karnataka Agricultural Testing Laboratory",
            "report_number": "KATL-2024-PR-0441",
            "sample_id": "S-2024-0441",
            "findings": [
                {
                    "pesticide": "Chlorpyrifos",
                    "detected_ppm": 0.008,
                    "mrl_ppm": 0.05,
                    "within_limit": True,
                },
                {
                    "pesticide": "Imidacloprid",
                    "detected_ppm": 0.0,
                    "mrl_ppm": 0.5,
                    "within_limit": True,
                },
            ],
            "overall_result": "pass",
            "conclusion": "All pesticide residues detected are within permissible MRL limits as per FSSAI standards. Crop is safe for harvest and sale.",
            "report_date": days_ago(12).date().isoformat(),
            "status": "finalized",
            "created_at": days_ago(12),
            "updated_at": days_ago(10),
        }
    ]
    await db.lab_reports.insert_many(lab_reports)
    print(f"  {len(lab_requests)} lab requests + {len(lab_reports)} lab reports inserted.")

    # =========================================================================
    # 11. AGRICULTURAL STANDARDS
    # =========================================================================
    print("Seeding agricultural standards...")

    standards = [
        {
            "_id": new_id(),
            "standard_name": "FSSAI MRL - Paddy",
            "crop": "paddy",
            "standard_body": "FSSAI",
            "regulation": "Food Safety and Standards (Contaminants, Toxins and Residues) Regulations, 2011",
            "parameters": [
                {"pesticide": "Chlorpyrifos", "mrl_ppm": 0.05},
                {"pesticide": "Imidacloprid", "mrl_ppm": 0.5},
                {"pesticide": "Mancozeb", "mrl_ppm": 2.0},
                {"pesticide": "Propiconazole", "mrl_ppm": 0.1},
            ],
            "created_at": days_ago(365),
            "updated_at": days_ago(60),
        },
        {
            "_id": new_id(),
            "standard_name": "FSSAI MRL - Maize",
            "crop": "maize",
            "standard_body": "FSSAI",
            "regulation": "Food Safety and Standards (Contaminants, Toxins and Residues) Regulations, 2011",
            "parameters": [
                {"pesticide": "Chlorpyrifos", "mrl_ppm": 0.01},
                {"pesticide": "Mancozeb", "mrl_ppm": 2.0},
            ],
            "created_at": days_ago(365),
            "updated_at": days_ago(60),
        },
        {
            "_id": new_id(),
            "standard_name": "FSSAI MRL - Ginger",
            "crop": "ginger",
            "standard_body": "FSSAI",
            "regulation": "Food Safety and Standards (Contaminants, Toxins and Residues) Regulations, 2011",
            "parameters": [
                {"pesticide": "Carbendazim", "mrl_ppm": 0.1},
                {"pesticide": "Mancozeb", "mrl_ppm": 2.0},
            ],
            "created_at": days_ago(365),
            "updated_at": days_ago(60),
        },
        {
            "_id": new_id(),
            "standard_name": "Fertilizer Application Guideline - Paddy (Karnataka)",
            "crop": "paddy",
            "standard_body": "Karnataka Department of Agriculture",
            "regulation": "Karnataka Crop-wise Fertilizer Recommendation",
            "parameters": [
                {"nutrient": "Nitrogen (N)", "dose_kg_per_acre": "22.5 kg/acre (basal 11.25 + topdress 11.25)"},
                {"nutrient": "Phosphorus (P2O5)", "dose_kg_per_acre": "11.25 kg/acre"},
                {"nutrient": "Potassium (K2O)", "dose_kg_per_acre": "11.25 kg/acre"},
            ],
            "created_at": days_ago(300),
            "updated_at": days_ago(60),
        },
        {
            "_id": new_id(),
            "standard_name": "Fertilizer Application Guideline - Maize (Karnataka)",
            "crop": "maize",
            "standard_body": "Karnataka Department of Agriculture",
            "regulation": "Karnataka Crop-wise Fertilizer Recommendation",
            "parameters": [
                {"nutrient": "Nitrogen (N)", "dose_kg_per_acre": "50 kg/acre"},
                {"nutrient": "Phosphorus (P2O5)", "dose_kg_per_acre": "25 kg/acre"},
                {"nutrient": "Potassium (K2O)", "dose_kg_per_acre": "25 kg/acre"},
            ],
            "created_at": days_ago(300),
            "updated_at": days_ago(60),
        },
        {
            "_id": new_id(),
            "standard_name": "Fertilizer Application Guideline - Arecanut (Karnataka)",
            "crop": "arecanut",
            "standard_body": "Karnataka Arecanut Research Station, Vitla",
            "regulation": "KARS Arecanut Cultivation Guide",
            "parameters": [
                {"nutrient": "Nitrogen (N)", "dose_per_palm_per_year": "100 g/palm/year"},
                {"nutrient": "Phosphorus (P2O5)", "dose_per_palm_per_year": "40 g/palm/year"},
                {"nutrient": "Potassium (K2O)", "dose_per_palm_per_year": "140 g/palm/year"},
            ],
            "created_at": days_ago(300),
            "updated_at": days_ago(60),
        },
    ]
    await db.standards.insert_many(standards)
    print(f"  {len(standards)} standards inserted.")

    # =========================================================================
    # 12. CROP LISTINGS (Marketplace)
    # =========================================================================
    print("Seeding crop listings...")

    crop_listings = [
        {
            "_id": new_id(),
            "farmer_id": str(farmer1_id),
            "user_id": str(farmer1_user_id),
            "crop_cycle_id": str(cc2_id),
            "crop_name": "paddy",
            "variety": "IR-64",
            "quantity_quintals": 50.0,
            "price_per_quintal": 2183.0,
            "harvest_date": days_from_now(15).date().isoformat(),
            "location": "Hosur Village, Shikaripura, Shivamogga",
            "description": "IR-64 Paddy, Kharif 2024. Field: Hosur South Paddy Block. Residue test passed (KATL-2024-PR-0441).",
            "lab_report_available": True,
            "status": "active",
            "contact_phone": "+919449512303",
            "created_at": days_ago(5),
            "updated_at": days_ago(2),
        },
        {
            "_id": new_id(),
            "farmer_id": str(farmer3_id),
            "user_id": str(farmer3_user_id),
            "crop_cycle_id": str(cc5_id),
            "crop_name": "arecanut",
            "variety": "Mangala",
            "quantity_quintals": 30.0,
            "price_per_quintal": 45000.0,
            "harvest_date": days_from_now(45).date().isoformat(),
            "location": "Puttur Town, Dakshina Kannada",
            "description": "Mangala Arecanut, dry split (chali). Perennial garden, 5 years. Organic practice with recommended fertilizers only.",
            "lab_report_available": False,
            "status": "active",
            "contact_phone": "+919449512305",
            "created_at": days_ago(3),
            "updated_at": days_ago(1),
        },
        {
            "_id": new_id(),
            "farmer_id": str(farmer3_id),
            "user_id": str(farmer3_user_id),
            "crop_cycle_id": str(cc6_id),
            "crop_name": "turmeric",
            "variety": "Pratibha",
            "quantity_quintals": 80.0,
            "price_per_quintal": 12500.0,
            "harvest_date": days_from_now(150).date().isoformat(),
            "location": "Puttur, Dakshina Kannada",
            "description": "Pratibha Turmeric, high curcumin content. Kharif 2024 crop. Compliant pesticide usage.",
            "lab_report_available": False,
            "status": "active",
            "contact_phone": "+919449512305",
            "created_at": days_ago(2),
            "updated_at": days_ago(1),
        },
    ]
    await db.crop_listings.insert_many(crop_listings)
    print(f"  {len(crop_listings)} crop listings inserted.")

    # =========================================================================
    # 13. NOTIFICATIONS
    # =========================================================================
    print("Seeding notifications...")

    notifications = [
        {
            "_id": new_id(),
            "user_id": str(farmer1_user_id),
            "title": "Lab Report Ready",
            "message": "Your pesticide residue test report for Paddy (IR-64) is finalized. All residues are within FSSAI limits.",
            "type": "lab_report",
            "is_read": False,
            "created_at": days_ago(10),
        },
        {
            "_id": new_id(),
            "user_id": str(farmer1_user_id),
            "title": "Harvest Approaching",
            "message": "Your Paddy crop (IR-64) at Hosur South Paddy Block is due for harvest in 15 days. Please ensure pre-harvest interval is observed.",
            "type": "harvest_reminder",
            "is_read": False,
            "created_at": days_ago(2),
        },
        {
            "_id": new_id(),
            "user_id": str(farmer2_user_id),
            "title": "Lab Request Update",
            "message": "Your Ginger disease identification sample is being analyzed at the laboratory. Expected result in 3-5 days.",
            "type": "lab_request",
            "is_read": True,
            "created_at": days_ago(5),
        },
        {
            "_id": new_id(),
            "user_id": str(staff_id),
            "title": "Lab Request Submitted",
            "message": "Ginger rhizome sample from Lakshmi Devi Naik (field 12/3C) has been received by the laboratory.",
            "type": "lab_request",
            "is_read": True,
            "created_at": days_ago(7),
        },
        {
            "_id": new_id(),
            "user_id": str(admin_id),
            "title": "New Crop Listing",
            "message": "Ramesh Nayak has listed 50 quintals of IR-64 Paddy for sale at ₹2183/quintal.",
            "type": "crop_listing",
            "is_read": False,
            "created_at": days_ago(5),
        },
        {
            "_id": new_id(),
            "user_id": str(farmer3_user_id),
            "title": "Application Reminder",
            "message": "Pre-harvest interval for Mancozeb 75% WP on Turmeric expires in 10 days. Schedule accordingly.",
            "type": "application_reminder",
            "is_read": False,
            "created_at": days_ago(1),
        },
    ]
    await db.notifications.insert_many(notifications)
    print(f"  {len(notifications)} notifications inserted.")

    # =========================================================================
    # 14. AUDIT LOGS
    # =========================================================================
    print("Seeding audit logs...")

    audit_logs = [
        {
            "_id": new_id(),
            "user_id": str(admin_id),
            "action": "farmer_verified",
            "description": "Farmer Ramesh Nayak (ID: {}) approved after document verification.".format(str(farmer1_id)),
            "entity_type": "farmer",
            "entity_id": str(farmer1_id),
            "created_at": days_ago(90),
        },
        {
            "_id": new_id(),
            "user_id": str(admin_id),
            "action": "farmer_verified",
            "description": "Farmer Lakshmi Devi Naik approved after document verification.",
            "entity_type": "farmer",
            "entity_id": str(farmer2_id),
            "created_at": days_ago(80),
        },
        {
            "_id": new_id(),
            "user_id": str(farmer1_user_id),
            "action": "purchase_recorded",
            "description": "Purchase of Chlorpyrifos 20% EC - 2L from Poojary Agro Inputs. Bill: PAI-2024-0081",
            "entity_type": "purchase",
            "entity_id": str(purch1_id),
            "created_at": days_ago(50),
        },
        {
            "_id": new_id(),
            "user_id": str(farmer1_user_id),
            "action": "application_recorded",
            "description": "Chlorpyrifos 20% EC applied in Hosur North Field for Stem Borer control.",
            "entity_type": "application",
            "entity_id": None,
            "created_at": days_ago(48),
        },
        {
            "_id": new_id(),
            "user_id": str(lab_id),
            "action": "lab_report_finalized",
            "description": "Lab report KATL-2024-PR-0441 finalized for Paddy sample. Result: PASS.",
            "entity_type": "lab_report",
            "entity_id": None,
            "created_at": days_ago(12),
        },
    ]
    await db.audit_logs.insert_many(audit_logs)
    print(f"  {len(audit_logs)} audit log entries inserted.")

    print("\n========================================")
    print("  Seeding Complete!")
    print("========================================")
    print("\nLogin credentials:")
    print("  Admin       : admin@agri.local    / Admin@123456")
    print("  Staff       : staff@agri.local    / Staff@123456")
    print("  Laboratory  : lab@agri.local      / Lab@123456")
    print("  Farmer      : farmer@agri.local   / Farmer@123456")
    print("  Shopkeeper  : shop@agri.local     / Shop@123456")
    print("\nCrops seeded: Maize, Paddy, Ginger, Turmeric, Arecanut, Coconut")
    print("Region: Karnataka, India (Shivamogga, Udupi, Dakshina Kannada)")


if __name__ == "__main__":
    asyncio.run(seed())
