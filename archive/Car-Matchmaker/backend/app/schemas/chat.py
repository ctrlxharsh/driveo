from typing import List, Dict, Any, Optional, Literal
from pydantic import BaseModel, Field

class LLMConfig(BaseModel):
    provider: Literal["gemini", "openai", "anthropic", "openrouter", "groq", "offline"] = "offline"
    model_id: str = Field("gemini-3.6-flash", alias="modelId")
    api_key: Optional[str] = Field(None, alias="apiKey")
    custom_endpoint: Optional[str] = Field(None, alias="customEndpoint")

    class Config:
        populate_by_name = True


class ChatRequest(BaseModel):
    message: str
    session_id: str = "default_session"
    session_token: Optional[str] = None
    llm_config: Optional[LLMConfig] = None
    applied_filters: Optional[Dict[str, Any]] = None

class MCPActionRequest(BaseModel):
    action: Literal["buy_brand_vehicle", "rent_brand_vehicle", "create_payment_session", "verify_payment", "apply_filters", "schedule_test_drive"]
    session_id: str
    session_token: Optional[str] = None
    inventory_id: Optional[int] = None
    trim_id: Optional[int] = None
    payment_method: Optional[str] = "CARD"
    payment_session_id: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    include_insurance: bool = True
    filters: Optional[Dict[str, Any]] = None

class AuthSessionPayload(BaseModel):
    action: Literal["login", "register", "switch_role", "demo_login", "logout"] = "login"
    email: Optional[str] = None
    name: Optional[str] = None
    role: Optional[str] = "user"
    password: Optional[str] = None

# Google A2UI Declarative Component Schemas
class A2UIComponent(BaseModel):
    component: Literal[
        "ReasoningStepper",
        "CarCard",
        "RecommendationCard",
        "CompareTable",
        "ProsConsTable",
        "FinanceCard",
        "DealerCard",
        "TestDriveCard",
        "PaymentCard",
        "FormCard",
        "TitleCertificate",
        "LifestylePersonaCard",
        "PreferenceSummary",
        "BrandGrid",
        "BrandCard",
        "RankUI"
    ]
    id: str
    props: Dict[str, Any]

class A2UISurface(BaseModel):
    type: str = "a2ui_surface"
    surface_id: str
    layout: Literal["vertical_stack", "grid", "horizontal_carousel"] = "vertical_stack"
    components: List[A2UIComponent] = []

class StreamEvent(BaseModel):
    event_type: Literal[
        "thought",
        "reasoning_step",
        "a2ui_surface",
        "mcp_app_render",
        "text_chunk",
        "error",
        "done"
    ]
    data: Any
    session_id: str
