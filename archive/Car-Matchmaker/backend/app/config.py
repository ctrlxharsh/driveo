import os
from pathlib import Path
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "AI Car Matchmaker"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # Path to Dealership SQLite database
    DATABASE_PATH: str = str(Path(__file__).resolve().parent.parent.parent.parent.parent / "apps" / "cardealer" / "car_database.sqlite")
    
    # API Keys & Defaults (Overridable via In-UI persistent settings)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")
    OPENROUTER_API_KEY: str = os.getenv("OPENROUTER_API_KEY", "")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    
    # Langfuse Observability
    LANGFUSE_PUBLIC_KEY: str = os.getenv("LANGFUSE_PUBLIC_KEY", "")
    LANGFUSE_SECRET_KEY: str = os.getenv("LANGFUSE_SECRET_KEY", "")
    LANGFUSE_HOST: str = os.getenv("LANGFUSE_HOST", "https://cloud.langfuse.com")
    
    DEFAULT_PROVIDER: str = "offline" # Defaults to instant zero-key fallback if no key
    DEFAULT_MODEL: str = "gemini-3.6-flash"

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()
