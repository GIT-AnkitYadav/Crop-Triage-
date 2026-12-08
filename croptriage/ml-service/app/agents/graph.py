import base64
import os
from typing import Optional, TypedDict
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.graph import END, START, StateGraph

from app.agents.prompts import (
    DISEASE_AGENT_PROMPT,
    SOIL_AGENT_PROMPT,
    SYNTHESIZER_PROMPT,
    WEATHER_AGENT_PROMPT,
)
from app.agents.schemas import AgentFinding, FinalTriageSynthesis
from app.agents.weather_tool import fetch_field_weather


class TriageGraphState(TypedDict):
    image_b64: str
    mime_type: str
    crop_type: str
    field_location: str
    notes: str
    weather_telemetry: str
    disease_report: Optional[AgentFinding]
    soil_report: Optional[AgentFinding]
    weather_report: Optional[AgentFinding]
    final_synthesis: Optional[FinalTriageSynthesis]


def _get_llm():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set in environment variables.")
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    return ChatGoogleGenerativeAI(
        model=model_name,
        google_api_key=api_key,
        temperature=0.1,
    )


def _build_multimodal_input(state: TriageGraphState, system_prompt: str, extra_context: str = "") -> list:
    context_text = (
        f"Crop Species: {state['crop_type']}\n"
        f"Field Location: {state['field_location']}\n"
        f"Farmer Observations: {state['notes'] or 'None provided'}\n"
        f"{extra_context}"
    )
    return [
        SystemMessage(content=system_prompt),
        HumanMessage(
            content=[
                {"type": "text", "text": context_text},
                {
                    "type": "image_url",
                    "image_url": {"url": f"data:{state['mime_type']};base64,{state['image_b64']}"},
                },
            ]
        ),
    ]


def disease_agent_node(state: TriageGraphState) -> dict:
    llm = _get_llm().with_structured_output(AgentFinding)
    result = llm.invoke(_build_multimodal_input(state, DISEASE_AGENT_PROMPT))
    return {"disease_report": result}


def soil_agent_node(state: TriageGraphState) -> dict:
    llm = _get_llm().with_structured_output(AgentFinding)
    result = llm.invoke(_build_multimodal_input(state, SOIL_AGENT_PROMPT))
    return {"soil_report": result}


def weather_agent_node(state: TriageGraphState) -> dict:
    llm = _get_llm().with_structured_output(AgentFinding)
    wx_context = f"\n--- LIVE WEATHER TELEMETRY ---\n{state['weather_telemetry']}"
    result = llm.invoke(_build_multimodal_input(state, WEATHER_AGENT_PROMPT, extra_context=wx_context))
    return {"weather_report": result}


def synthesizer_node(state: TriageGraphState) -> dict:
    llm = _get_llm().with_structured_output(FinalTriageSynthesis)
    d = state["disease_report"]
    s = state["soil_report"]
    w = state["weather_report"]

    summary_prompt = (
        f"Crop: {state['crop_type']} | Location: {state['field_location']}\n"
        f"Farmer Notes: {state['notes'] or 'None'}\n"
        f"Weather Telemetry:\n{state['weather_telemetry']}\n\n"
        f"--- DISEASE AGENT ---\n{d.model_dump_json(indent=2)}\n\n"
        f"--- SOIL AGENT ---\n{s.model_dump_json(indent=2)}\n\n"
        f"--- WEATHER AGENT ---\n{w.model_dump_json(indent=2)}\n"
    )
    final = llm.invoke([
        SystemMessage(content=SYNTHESIZER_PROMPT),
        HumanMessage(content=summary_prompt),
    ])
    return {"final_synthesis": final}


def build_triage_graph():
    builder = StateGraph(TriageGraphState)

    builder.add_node("disease_agent", disease_agent_node)
    builder.add_node("soil_agent", soil_agent_node)
    builder.add_node("weather_agent", weather_agent_node)
    builder.add_node("synthesizer", synthesizer_node)

    # Parallel fan-out from START to all 3 specialist agents
    builder.add_edge(START, "disease_agent")
    builder.add_edge(START, "soil_agent")
    builder.add_edge(START, "weather_agent")

    # Fan-in to the final triage synthesizer
    builder.add_edge("disease_agent", "synthesizer")
    builder.add_edge("soil_agent", "synthesizer")
    builder.add_edge("weather_agent", "synthesizer")
    builder.add_edge("synthesizer", END)

    return builder.compile()


triage_graph = build_triage_graph()


def run_croptriage_agents(
    image_bytes: bytes,
    mime_type: str = "image/jpeg",
    crop_type: str = "Unknown",
    field_location: str = "Unspecified Field",
    notes: str = "",
) -> dict:
    b64_str = base64.b64encode(image_bytes).decode("utf-8")
    weather_telemetry = fetch_field_weather(field_location)

    final_state = triage_graph.invoke({
        "image_b64": b64_str,
        "mime_type": mime_type or "image/jpeg",
        "crop_type": crop_type,
        "field_location": field_location,
        "notes": notes,
        "weather_telemetry": weather_telemetry,
        "disease_report": None,
        "soil_report": None,
        "weather_report": None,
        "final_synthesis": None,
    })

    syn: FinalTriageSynthesis = final_state["final_synthesis"]
    return {
        "crop_type": crop_type,
        "diagnosis": syn.diagnosis,
        "raw_class": syn.raw_class,
        "confidence": round(syn.confidence, 4),
        "triage_level": syn.triage_level,
        "spread_risk": syn.spread_risk,
        "recommended_actions": syn.recommended_actions,
        "model_mode": "langgraph_disease_soil_weather",
        "weather_telemetry": weather_telemetry,
        "agent_reports": {
            "disease": final_state["disease_report"].model_dump(),
            "soil": final_state["soil_report"].model_dump(),
            "weather": final_state["weather_report"].model_dump(),
        },
    }
