from fastapi import APIRouter, status

router = APIRouter()


@router.get("/", status_code=status.HTTP_200_OK)
async def health_check():
    from app.core.database import get_db
    db = get_db()
    mongo_ok = False
    try:
        await db.command("ping")
        mongo_ok = True
    except Exception:
        pass
    return {
        "status": "ok" if mongo_ok else "degraded",
        "service": "agri-backend",
        "version": "1.0.0",
        "database": "connected" if mongo_ok else "disconnected",
    }

