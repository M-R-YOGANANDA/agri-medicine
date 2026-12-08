from pydantic_settings import BaseSettings
from pydantic import field_validator
from typing import List, Union
import json


class Settings(BaseSettings):
    APP_NAME: str = "Smart Agri Management Backend"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"

    MONGODB_URI: str = "mongodb://localhost:27017/agri_management"
    MONGODB_DB_NAME: str = "agri_management"
    USE_EMBEDDED_DB: bool = True

    SECRET_KEY: str = "dev-secret-key-change-in-production"
    INTERNAL_SERVICE_SECRET: str = "internal-secret-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FILE_STORAGE_PROVIDER: str = "local"
    FILE_STORAGE_PATH: str = "./uploads"
    FILE_STORAGE_BUCKET: str = ""
    FILE_STORAGE_ACCESS_KEY: str = ""
    FILE_STORAGE_SECRET_KEY: str = ""
    FILE_STORAGE_ENDPOINT_URL: str = ""

    WEATHER_API_KEY: str = ""
    WEATHER_PROVIDER: str = "openweathermap"

    EMAIL_ENABLED: bool = False
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = "noreply@agri-management.local"

    ALLOWED_ORIGINS: Union[List[str], str] = ["http://localhost:3001", "http://localhost:5173"]

    AGRIBOT_MDNS_ENABLED: bool = True
    AGRIBOT_DISCOVERY_PORT: int = 3001
    AGRIBOT_BACKEND_PORT: int = 8000

    MAX_UPLOAD_SIZE_MB: int = 50
    ALLOWED_IMAGE_TYPES: Union[List[str], str] = ["image/jpeg", "image/png", "image/webp"]
    ALLOWED_DOCUMENT_TYPES: Union[List[str], str] = ["application/pdf", "image/jpeg", "image/png"]
    ALLOWED_VIDEO_TYPES: Union[List[str], str] = ["video/mp4", "video/webm"]

    @field_validator("ALLOWED_ORIGINS", "ALLOWED_IMAGE_TYPES", "ALLOWED_DOCUMENT_TYPES", "ALLOWED_VIDEO_TYPES", mode="before")
    def parse_comma_separated_or_json(cls, v):
        if isinstance(v, str):
            v_strip = v.strip()
            if v_strip.startswith("[") and v_strip.endswith("]"):
                try:
                    return json.loads(v_strip)
                except Exception:
                    pass
            return [item.strip() for item in v_strip.split(",") if item.strip()]
        return v

    class Config:
        env_file = ".env"
        extra = "ignore"



settings = Settings()

