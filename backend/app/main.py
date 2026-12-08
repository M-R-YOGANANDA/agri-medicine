from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os
import sys
import logging

from app.core.config import settings
from app.core.database import connect_db, disconnect_db, init_indexes
from app.integrations.mdns_discovery import AgriBotDiscoveryManager
from app.api.routers import (
    auth, farmers, fields, crop_cycles, products, purchases,
    applications, lab_requests, lab_reports, harvest, crop_listings,
    admin, staff, shopkeeper, notifications, health, area_changes, standards
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up Smart Agri Management Backend...")
    await connect_db()
    await init_indexes()
    os.makedirs(settings.FILE_STORAGE_PATH, exist_ok=True)

    discovery_manager = None
    supervised_externally = os.getenv("AGRIBOT_SUPERVISED_MDNS") == "1"
    in_pytest = "pytest" in sys.modules or os.getenv("PYTEST_CURRENT_TEST") is not None
    if settings.AGRIBOT_MDNS_ENABLED and not supervised_externally and not in_pytest:
        try:
            discovery_manager = AgriBotDiscoveryManager(
                advertised_port=settings.AGRIBOT_DISCOVERY_PORT,
                backend_port=settings.AGRIBOT_BACKEND_PORT,
            )
            discovery_manager.start()
        except Exception as exc:
            logger.warning("mDNS discovery did not start inside FastAPI lifespan: %s", exc)

    logger.info("Backend startup complete.")
    yield
    logger.info("Shutting down...")
    if discovery_manager is not None:
        discovery_manager.stop()
    await disconnect_db()
    logger.info("Backend shutdown complete.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Smart Pesticide and Fertilizer Management System API",
    lifespan=lifespan,
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for local uploads
if settings.FILE_STORAGE_PROVIDER == "local":
    os.makedirs(settings.FILE_STORAGE_PATH, exist_ok=True)

# Include routers
prefix = "/internal"
app.include_router(health.router, prefix="/health", tags=["Health"])
app.include_router(auth.router, prefix=f"{prefix}/auth", tags=["Auth"])
app.include_router(farmers.router, prefix=f"{prefix}/farmers", tags=["Farmers"])
app.include_router(fields.router, prefix=f"{prefix}/fields", tags=["Fields"])
app.include_router(crop_cycles.router, prefix=f"{prefix}/crop-cycles", tags=["Crop Cycles"])
app.include_router(area_changes.router, prefix=f"{prefix}/area-changes", tags=["Area Changes"])
app.include_router(products.router, prefix=f"{prefix}/products", tags=["Products"])
app.include_router(purchases.router, prefix=f"{prefix}/purchases", tags=["Purchases"])
app.include_router(applications.router, prefix=f"{prefix}/applications", tags=["Applications"])
app.include_router(lab_requests.router, prefix=f"{prefix}/lab-requests", tags=["Lab Requests"])
app.include_router(lab_reports.router, prefix=f"{prefix}/lab-reports", tags=["Lab Reports"])
app.include_router(harvest.router, prefix=f"{prefix}/harvest", tags=["Harvest"])
app.include_router(crop_listings.router, prefix=f"{prefix}/crop-listings", tags=["Crop Listings"])
app.include_router(notifications.router, prefix=f"{prefix}/notifications", tags=["Notifications"])
app.include_router(standards.router, prefix=f"{prefix}/standards", tags=["Standards"])
app.include_router(admin.router, prefix=f"{prefix}/admin", tags=["Admin"])
app.include_router(staff.router, prefix=f"{prefix}/staff", tags=["Staff"])
app.include_router(shopkeeper.router, prefix=f"{prefix}/shopkeeper", tags=["Shopkeeper"])

