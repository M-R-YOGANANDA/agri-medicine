import httpx
from app.core.config import settings
from app.core.utils import now_utc
import logging

logger = logging.getLogger(__name__)

DEMO_WEATHER = {
    "provider": "demo",
    "temperature_celsius": 28.5,
    "humidity_percent": 65,
    "wind_speed_kmh": 12,
    "rain_probability_percent": 20,
    "condition": "Partly Cloudy",
    "description": "Demonstration weather data - configure WEATHER_API_KEY for live data",
    "is_demo": True,
}


async def get_weather(lat: float, lon: float) -> dict:
    """Fetch weather data. Falls back to demo data if API unavailable."""
    if not settings.WEATHER_API_KEY:
        logger.info("No weather API key configured. Using demo data.")
        return {**DEMO_WEATHER, "location": {"lat": lat, "lon": lon}, "retrieved_at": now_utc().isoformat()}

    try:
        url = "https://api.openweathermap.org/data/2.5/weather"
        params = {"lat": lat, "lon": lon, "appid": settings.WEATHER_API_KEY, "units": "metric"}
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

        return {
            "provider": "openweathermap",
            "location": {"lat": lat, "lon": lon},
            "temperature_celsius": data["main"]["temp"],
            "humidity_percent": data["main"]["humidity"],
            "wind_speed_kmh": data["wind"]["speed"] * 3.6,
            "rain_probability_percent": data.get("clouds", {}).get("all", 0),
            "condition": data["weather"][0]["main"],
            "description": data["weather"][0]["description"],
            "retrieved_at": now_utc().isoformat(),
            "is_demo": False,
        }
    except Exception as e:
        logger.warning(f"Weather API unavailable: {e}. Using demo data.")
        return {
            **DEMO_WEATHER,
            "location": {"lat": lat, "lon": lon},
            "retrieved_at": now_utc().isoformat(),
            "status": "unavailable",
            "note": "Live weather data unavailable. Showing demo data.",
        }

