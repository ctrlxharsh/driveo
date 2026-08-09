import time
import logging
from typing import Dict, Any, Optional
from ..config import settings

logger = logging.getLogger("langfuse_tracer")

class LangfuseTracer:
    def __init__(self):
        self.enabled = bool(settings.LANGFUSE_PUBLIC_KEY and settings.LANGFUSE_SECRET_KEY)
        self.langfuse = None
        if self.enabled:
            try:
                from langfuse import Langfuse
                self.langfuse = Langfuse(
                    public_key=settings.LANGFUSE_PUBLIC_KEY,
                    secret_key=settings.LANGFUSE_SECRET_KEY,
                    host=settings.LANGFUSE_HOST
                )
                logger.info("Langfuse observability initialized successfully.")
            except Exception as e:
                logger.warning(f"Could not initialize Langfuse: {e}")
                self.enabled = False

    def trace_turn(self, session_id: str, user_message: str, model_id: str, provider: str):
        if self.enabled and self.langfuse:
            try:
                trace = self.langfuse.trace(
                    name="car_matchmaker_turn",
                    session_id=session_id,
                    metadata={"provider": provider, "model": model_id, "timestamp": time.time()},
                    input=user_message
                )
                return trace
            except Exception as e:
                logger.debug(f"Langfuse trace failed: {e}")
        return None

    def log_tool_span(self, trace, tool_name: str, tool_input: Dict[str, Any], tool_output: Any, duration_ms: float):
        if trace:
            try:
                trace.span(
                    name=f"mcp_tool:{tool_name}",
                    input=tool_input,
                    output=tool_output,
                    metadata={"duration_ms": duration_ms}
                )
            except Exception as e:
                logger.debug(f"Langfuse tool span logging failed: {e}")

tracer = LangfuseTracer()
