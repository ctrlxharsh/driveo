import time
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field

class SessionMemory(BaseModel):
    session_id: str
    phase: str = "INTERVIEW"
    interview_answers: Dict[str, Any] = Field(default_factory=lambda: {
        "use_case": None,
        "body_style": None,
        "budget_max_usd": None,
        "daily_rate_max_usd": None,
        "fuel_type": None,
        "min_seating": None,
        "mode": "BUY",  # "BUY" | "RENT"
        "target_date": None,
    })
    shortlisted_inventory_ids: List[int] = Field(default_factory=list)
    shortlisted_trim_ids: List[int] = Field(default_factory=list)
    active_checkout_item: Optional[Dict[str, Any]] = None
    messages: List[Dict[str, str]] = Field(default_factory=list)
    created_at: float = Field(default_factory=time.time)
    updated_at: float = Field(default_factory=time.time)

# In-memory session store (keyed by session_id)
_session_store: Dict[str, SessionMemory] = {}

def get_or_create_session(session_id: str) -> SessionMemory:
    if session_id not in _session_store:
        _session_store[session_id] = SessionMemory(session_id=session_id)
    return _session_store[session_id]

def update_session(session: SessionMemory) -> None:
    session.updated_at = time.time()
    _session_store[session.session_id] = session
