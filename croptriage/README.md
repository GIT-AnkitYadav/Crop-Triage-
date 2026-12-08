# CropTriage — Multi-Agent AI Crop Disease, Soil & Weather Triage Platform

Full-stack **MERN + Python FastAPI + LangGraph** monorepo that analyzes crop leaf imagery, soil cues, and live local weather telemetry in parallel to assign field urgency levels (`CRITICAL`, `MODERATE`, `LOW`) and actionable agronomic steps.

## Architecture

```text
croptriage/
├── client/                  # React 18 + Vite + Tailwind CSS frontend
├── server/                  # Node.js + Express + MongoDB REST API
├── ml-service/              # Python FastAPI + LangGraph Multi-Agent microservice
│   └── app/agents/          # Disease Agent, Soil Agent, Weather Agent (Open-Meteo), Synthesizer
├── docker-compose.yml
└── README.md
```

## Quick Start (Local Development in VS Code)

### 1. Start the Python Multi-Agent ML Service
```bash
cd ml-service
cp .env.example .env
# Add your GEMINI_API_KEY inside ml-service/.env
python -m venv venv
# Windows: venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Start the Node/Express Backend
```bash
cd server
cp .env.example .env
# Add your MongoDB Atlas URI inside server/.env
npm install
npm run dev
```

### 3. Start the React Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
