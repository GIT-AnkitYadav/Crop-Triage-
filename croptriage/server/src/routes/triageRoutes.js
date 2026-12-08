const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");
const TriageReport = require("../models/TriageReport");

const router = express.Router();

const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed."));
  },
});

// POST /api/triage/analyze
router.post("/analyze", upload.single("leafImage"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Please upload a crop leaf image." });
    }

    const cropType = req.body.cropType || "General Crop";
    const fieldLocation = req.body.fieldLocation || "Unspecified Field";
    const notes = req.body.notes || "";

    const mlUrl = `${process.env.ML_SERVICE_URL || "http://127.0.0.1:8000"}/predict`;
    const form = new FormData();
    form.append("file", fs.createReadStream(req.file.path), req.file.originalname);
    form.append("crop_type", cropType);
    form.append("field_location", fieldLocation);
    form.append("notes", notes);

    // 90s timeout accommodates Render free-tier cold-start spin-up (~50-60s)
    const mlResponse = await axios.post(mlUrl, form, {
      headers: form.getHeaders(),
      timeout: 90000,
    });

    const pred = mlResponse.data.prediction;

    const report = await TriageReport.create({
      cropType,
      fieldLocation,
      notes,
      imagePath: `/uploads/${req.file.filename}`,
      diagnosis: pred.diagnosis,
      rawClass: pred.raw_class,
      confidence: pred.confidence,
      triageLevel: pred.triage_level,
      spreadRisk: pred.spread_risk,
      recommendedActions: pred.recommended_actions,
      modelMode: pred.model_mode,
      weatherTelemetry: pred.weather_telemetry || "",
      agentReports: pred.agent_reports || { disease: null, soil: null, weather: null },
    });

    res.status(201).json({ success: true, report });
  } catch (err) {
    next(err);
  }
});

// GET /api/triage/history
router.get("/history", async (_req, res, next) => {
  try {
    const reports = await TriageReport.find().sort({ createdAt: -1 }).limit(30);
    res.json({ success: true, reports });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/triage/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const report = await TriageReport.findByIdAndDelete(req.params.id);
    if (!report) return res.status(404).json({ error: "Report not found." });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
