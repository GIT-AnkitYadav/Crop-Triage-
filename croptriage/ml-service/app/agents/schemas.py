from typing import List, Literal
from pydantic import BaseModel, Field


class AgentFinding(BaseModel):
    primary_finding: str = Field(description="Concise diagnosis or assessment from this agent's domain.")
    confidence: float = Field(ge=0.0, le=1.0, description="Confidence score between 0.0 and 1.0.")
    severity: Literal["CRITICAL", "MODERATE", "LOW"] = Field(description="Urgency level for this specific factor.")
    evidence: str = Field(description="Specific visual, soil, or meteorological evidence supporting this finding.")
    recommended_actions: List[str] = Field(description="1 to 3 concrete, actionable field steps.")


class FinalTriageSynthesis(BaseModel):
    diagnosis: str = Field(description="Unified primary diagnosis combining disease, soil, and weather findings.")
    raw_class: str = Field(description="Snake_case identifier, e.g., Late_Blight, Nitrogen_Deficiency, Heat_Stress.")
    confidence: float = Field(ge=0.0, le=1.0, description="Overall calibrated confidence score.")
    triage_level: Literal["CRITICAL", "MODERATE", "LOW"] = Field(description="Highest urgency level across all three agents.")
    spread_risk: str = Field(description="Clear assessment of pathogen spread or environmental escalation risk.")
    recommended_actions: List[str] = Field(description="Prioritized list of 3 to 5 immediate field actions.")
