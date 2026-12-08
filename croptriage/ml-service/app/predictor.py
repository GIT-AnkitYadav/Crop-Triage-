import os
from dotenv import load_dotenv
from app.agents.graph import run_croptriage_agents

load_dotenv()


class CropTriagePredictor:
    def __init__(self):
        self.api_configured = bool(os.getenv("GEMINI_API_KEY"))

    def predict(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg",
        crop_type: str = "Unknown",
        field_location: str = "Unspecified Field",
        notes: str = "",
    ) -> dict:
        return run_croptriage_agents(
            image_bytes=image_bytes,
            mime_type=mime_type,
            crop_type=crop_type,
            field_location=field_location,
            notes=notes,
        )
