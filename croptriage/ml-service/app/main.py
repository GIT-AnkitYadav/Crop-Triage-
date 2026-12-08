from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.predictor import CropTriagePredictor

app = FastAPI(title="CropTriage Multi-Agent ML API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

predictor = CropTriagePredictor()


@app.get("/health")
def health_check():
    return {"status": "ok", "gemini_key_configured": bool(predictor.api_configured)}


@app.post("/predict")
async def predict_crop_disease(
    file: UploadFile = File(...),
    crop_type: str = Form("Unknown"),
    field_location: str = Form("Unspecified Field"),
    notes: str = Form(""),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image file.")

    try:
        result = predictor.predict(
            image_bytes=image_bytes,
            mime_type=file.content_type,
            crop_type=crop_type,
            field_location=field_location,
            notes=notes,
        )
        return {"success": True, "prediction": result}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Agent inference error: {str(exc)}")
