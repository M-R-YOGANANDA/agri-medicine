import os
import uuid
from app.core.config import settings
import aiofiles
import logging

logger = logging.getLogger(__name__)


async def store_file(content: bytes, original_filename: str, content_type: str, folder: str = "uploads") -> str:
    """Store a file and return its storage key."""
    ext = original_filename.rsplit(".", 1)[-1] if "." in original_filename else "bin"
    safe_filename = f"{folder}/{uuid.uuid4()}.{ext}"

    if settings.FILE_STORAGE_PROVIDER == "local":
        path = os.path.join(settings.FILE_STORAGE_PATH, safe_filename)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        async with aiofiles.open(path, "wb") as f:
            await f.write(content)
        return safe_filename
    else:
        # S3 placeholder - implement with boto3 in production
        logger.warning("S3 storage not configured, falling back to local storage")
        path = os.path.join(settings.FILE_STORAGE_PATH, safe_filename)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        async with aiofiles.open(path, "wb") as f:
            await f.write(content)
        return safe_filename


async def get_file_url(storage_key: str, expires_seconds: int = 3600) -> str:
    """Get a short-lived URL for a stored file."""
    if settings.FILE_STORAGE_PROVIDER == "local":
        # In production, generate signed URLs
        return f"/internal/files/{storage_key}"
    else:
        # S3 presigned URL placeholder
        return f"/internal/files/{storage_key}"


async def delete_file(storage_key: str) -> bool:
    """Delete a stored file."""
    if settings.FILE_STORAGE_PROVIDER == "local":
        path = os.path.join(settings.FILE_STORAGE_PATH, storage_key)
        if os.path.exists(path):
            os.remove(path)
            return True
    return False

