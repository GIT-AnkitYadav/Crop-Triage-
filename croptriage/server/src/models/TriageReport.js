const mongoose = require("mongoose");

const agentFindingSchema = new mongoose.Schema(
  {
    primary_finding: { type: String },
    confidence: { type: Number },
    severity: { type: String, enum: ["CRITICAL", "MODERATE", "LOW"] },
    evidence: { type: String },
    recommended_actions: [{ type: String }],
  },
  { _id: false }
);

const triageReportSchema = new mongoose.Schema(
  {
    cropType: { type: String, required: true, trim: true },
    fieldLocation: { type: String, default: "Unspecified Field", trim: true },
    notes: { type: String, default: "", trim: true },
    imagePath: { type: String, required: true },
    diagnosis: { type: String, required: true },
    rawClass: { type: String, required: true },
    confidence: { type: Number, required: true },
    triageLevel: {
      type: String,
      enum: ["CRITICAL", "MODERATE", "LOW"],
      required: true,
    },
    spreadRisk: { type: String, default: "" },
    recommendedActions: [{ type: String }],
    modelMode: { type: String, default: "langgraph_disease_soil_weather" },
    weatherTelemetry: { type: String, default: "" },
    agentReports: {
      disease: { type: agentFindingSchema, default: null },
      soil: { type: agentFindingSchema, default: null },
      weather: { type: agentFindingSchema, default: null },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TriageReport", triageReportSchema);
