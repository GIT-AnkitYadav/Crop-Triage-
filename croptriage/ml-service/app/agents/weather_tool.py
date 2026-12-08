import httpx


def fetch_field_weather(location_query: str) -> str:
    """
    Fetches live weather and 3-day precipitation forecast via Open-Meteo (no API key needed).
    Falls back cleanly if location_query is a generic plot label (e.g., 'Sector A - North Plot').
    """
    if not location_query or location_query.strip().lower() in {"unspecified field", "unknown"}:
        return "Live weather unavailable (no geographic city/region provided)."

    # Extract primary city/region name if formatted like "Lucknow - North Plot"
    clean_place = location_query.split("-")[0].split(",")[0].strip()

    try:
        with httpx.Client(timeout=6.0) as client:
            geo_res = client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": clean_place, "count": 1, "language": "en", "format": "json"},
            )
            geo_data = geo_res.json()
            results = geo_data.get("results")
            if not results:
                return f"No exact coordinates matched '{location_query}'. Rely on farmer notes and visual cues."

            lat = results[0]["latitude"]
            lon = results[0]["longitude"]
            resolved_name = f"{results[0].get('name')}, {results[0].get('admin1', '')}".strip(", ")

            wx_res = client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
                    "forecast_days": 3,
                    "timezone": "auto",
                },
            )
            wx = wx_res.json()
            curr = wx.get("current", {})
            daily = wx.get("daily", {})

            return (
                f"Resolved Location: {resolved_name}\n"
                f"Current Temp: {curr.get('temperature_2m')}°C | "
                f"Relative Humidity: {curr.get('relative_humidity_2m')}% | "
                f"Current Precip: {curr.get('precipitation')} mm | "
                f"Wind: {curr.get('wind_speed_10m')} km/h\n"
                f"3-Day Rain Forecast (mm): {daily.get('precipitation_sum')} | "
                f"Max Rain Probability (%): {daily.get('precipitation_probability_max')}"
            )
    except Exception as exc:
        return f"Weather API lookup skipped ({str(exc)}). Rely on farmer notes."
