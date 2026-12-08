import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Upload,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sprout,
  Trash2,
  Microscope,
  Layers,
  CloudRain,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const BACKEND_ORIGIN = import.meta.env.VITE_BACKEND_ORIGIN || "http://localhost:5000";

const BADGE_STYLES = {
  CRITICAL: "bg-red-100 text-red-800 border-red-300",
  MODERATE: "bg-amber-100 text-amber-800 border-amber-300",
  LOW: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

const AGENT_META = [
  { key: "disease", title: "Disease Agent", icon: Microscope, accent: "text-rose-600" },
  { key: "soil", title: "Soil Agent", icon: Layers, accent: "text-amber-700" },
  { key: "weather", title: "Weather Agent", icon: CloudRain, accent: "text-sky-600" },
];

export default function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [cropType, setCropType] = useState("Tomato");
  const [fieldLocation, setFieldLocation] = useState("Lucknow - North Plot");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeReport, setActiveReport] = useState(null);
  const [history, setHistory] = useState([]);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/triage/history`);
      setHistory(res.data.reports || []);
    } catch {
      // Backend might still be waking up
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError("Select a leaf image before running triage.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("leafImage", file);
      formData.append("cropType", cropType);
      formData.append("fieldLocation", fieldLocation);
      formData.append("notes", notes);

      const res = await axios.post(`${API_URL}/triage/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setActiveReport(res.data.report);
      fetchHistory();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Failed to analyze crop image. Check that Express, FastAPI, and GEMINI_API_KEY are active."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/triage/${id}`);
      setHistory((prev) => prev.filter((item) => item._id !== id));
      if (activeReport?._id === id) setActiveReport(null);
    } catch {
      setError("Could not delete report.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sprout className="h-7 w-7 text-emerald-600" />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">CropTriage</h1>
              <p className="text-xs text-slate-500">
                Multi-Agent Disease, Soil & Weather Agronomic Triage Engine
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-800">
            MERN + LangGraph Agents
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-8 lg:grid-cols-12">
        {/* Left: Upload & Metadata Form */}
        <section className="lg:col-span-5">
          <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">New Field Scan</h2>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-emerald-500">
              {preview ? (
                <img src={preview} alt="Leaf preview" className="max-h-48 rounded-md object-contain" />
              ) : (
                <>
                  <Upload className="mb-2 h-8 w-8 text-slate-400" />
                  <span className="text-sm font-medium text-slate-700">Upload leaf image (JPG/PNG)</span>
                  <span className="mt-1 text-xs text-slate-400">Max 10 MB</span>
                </>
              )}
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Crop Species</label>
              <select
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option>Tomato</option>
                <option>Potato</option>
                <option>Wheat</option>
                <option>Rice</option>
                <option>Maize</option>
                <option>Cotton</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                City / Field Location (Used for Live Weather)
              </label>
              <input
                type="text"
                value={fieldLocation}
                onChange={(e) => setFieldLocation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Lucknow - North Plot"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Field Observations</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Yellowing lower leaves, recent heavy rain..."
              />
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {loading ? "Running Disease, Soil & Weather Agents..." : "Run CropTriage Analysis"}
            </button>
          </form>
        </section>

        {/* Right: Active Result, 3-Agent Breakdown & Scan History */}
        <section className="space-y-6 lg:col-span-7">
          {activeReport ? (
            <div className="space-y-4 rounded-xl border bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {activeReport.cropType} • {activeReport.fieldLocation}
                  </span>
                  <h2 className="mt-1 text-2xl font-bold text-slate-900">{activeReport.diagnosis}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Confidence: <strong>{(activeReport.confidence * 100).toFixed(1)}%</strong> • Pipeline:{" "}
                    <code>{activeReport.modelMode}</code>
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3.5 py-1 text-xs font-bold ${
                    BADGE_STYLES[activeReport.triageLevel] || BADGE_STYLES.MODERATE
                  }`}
                >
                  {activeReport.triageLevel} PRIORITY
                </span>
              </div>

              {/* Specialist Agent Breakdown Cards */}
              {activeReport.agentReports && (
                <div className="grid gap-3 sm:grid-cols-3">
                  {AGENT_META.map(({ key, title, icon: Icon, accent }) => {
                    const finding = activeReport.agentReports[key];
                    if (!finding) return null;
                    return (
                      <div key={key} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center justify-between gap-1">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                            <Icon className={`h-3.5 w-3.5 ${accent}`} />
                            {title}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold border ${
                              BADGE_STYLES[finding.severity] || BADGE_STYLES.LOW
                            }`}
                          >
                            {finding.severity}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-slate-900">{finding.primary_finding}</p>
                        <p className="mt-1 text-[11px] leading-snug text-slate-600">{finding.evidence}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-4 pt-1">
                <div>
                  <h3 className="text-xs font-semibold uppercase text-slate-500">Spread & Escalation Risk</h3>
                  <p className="mt-1 text-sm text-slate-700">{activeReport.spreadRisk}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase text-slate-500">Synthesized Triage Actions</h3>
                  <ul className="mt-2 space-y-2">
                    {activeReport.recommendedActions?.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-slate-800">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed bg-white p-6 text-center text-slate-400">
              <AlertTriangle className="mb-2 h-6 w-6" />
              <p className="text-sm">
                Upload a crop leaf photo to run Disease, Soil, and Weather agents in parallel.
              </p>
            </div>
          )}

          {/* History Log */}
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Recent Triage Log</h3>
              <span className="text-xs text-slate-400">{history.length} records</span>
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-slate-500">No scans logged yet.</p>
            ) : (
              <div className="divide-y">
                {history.map((item) => (
                  <div
                    key={item._id}
                    onClick={() => setActiveReport(item)}
                    className="flex cursor-pointer items-center justify-between gap-4 py-3 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={`${BACKEND_ORIGIN}${item.imagePath}`}
                        alt={item.diagnosis}
                        className="h-12 w-12 rounded-md border object-cover"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {item.diagnosis}{" "}
                          <span className="font-normal text-slate-500">({item.cropType})</span>
                        </p>
                        <p className="flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="h-3 w-3" />
                          {new Date(item.createdAt).toLocaleString()} • {item.fieldLocation}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          BADGE_STYLES[item.triageLevel] || BADGE_STYLES.MODERATE
                        }`}
                      >
                        {item.triageLevel}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(item._id);
                        }}
                        className="text-slate-400 hover:text-red-600"
                        title="Delete report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
