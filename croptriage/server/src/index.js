require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const connectDB = require("./config/db");
const triageRoutes = require("./routes/triageRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(morgan("dev"));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "CropTriage API" });
});

app.use("/api/triage", triageRoutes);

app.use((err, _req, res, _next) => {
  console.error("[Server Error]", err.response?.data || err.message);
  res.status(err.status || 500).json({
    error: err.response?.data?.detail || err.message || "Internal server error",
  });
});

app.listen(PORT, () => {
  console.log(`[Server] CropTriage API running on http://localhost:${PORT}`);
});
