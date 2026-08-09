import os
import json
import logging
import httpx
from typing import List, Dict, Any, Optional
from ..schemas.chat import LLMConfig
from ..config import settings

logger = logging.getLogger("deep_agent.llm")

GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"
OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions"
OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions"
ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages"

async def call_llm_completion(
    messages: List[Dict[str, str]],
    llm_config: Optional[LLMConfig] = None,
    system_prompt: Optional[str] = None
) -> str:
    """
    Unified LLM completion handler supporting Groq, OpenAI, Anthropic, OpenRouter, Gemini, and Offline fallback.
    Uses user-provided API key from llm_config, environment variable, or config settings.
    """
    provider = llm_config.provider if llm_config else "offline"
    model_id = (getattr(llm_config, "model_id", None) or getattr(llm_config, "modelId", None) or "llama-3.3-70b-versatile")
    api_key = (getattr(llm_config, "api_key", None) or getattr(llm_config, "apiKey", None) or "").strip()
    custom_ep = (getattr(llm_config, "custom_endpoint", None) or getattr(llm_config, "customEndpoint", None) or "").strip()

    # Fallback to env variables if api_key not passed in config
    if not api_key:
        if provider == "groq":
            api_key = settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY", "")
        elif provider == "openai":
            api_key = settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", "")
        elif provider == "anthropic":
            api_key = settings.ANTHROPIC_API_KEY or os.getenv("ANTHROPIC_API_KEY", "")
        elif provider == "gemini":
            api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        elif provider == "openrouter":
            api_key = settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", "")

    if provider == "offline" or not api_key:
        err_msg = (
            f"⚠️ AI Agent Not Connected: No API key configured for provider '{provider}'. "
            f"Please click 'AI Model Settings' in the top-right corner to enter your API key "
            f"(Gemini, Groq, OpenAI, Anthropic, or OpenRouter)."
        )
        logger.warning(err_msg)
        raise ValueError(err_msg)

    formatted_messages = []
    if system_prompt:
        formatted_messages.append({"role": "system", "content": system_prompt})
    
    for m in messages:
        if m["role"] in ["user", "assistant"]:
            formatted_messages.append({"role": m["role"], "content": m["content"]})

    headers = {
        "Content-Type": "application/json"
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            if provider == "groq":
                headers["Authorization"] = f"Bearer {api_key}"
                actual_model = model_id if ("llama" in model_id or "mixtral" in model_id or "gemma" in model_id or "deepseek" in model_id) else "llama-3.3-70b-versatile"
                payload = {
                    "model": actual_model,
                    "messages": formatted_messages,
                    "temperature": 0.7,
                    "max_tokens": 2000
                }
                resp = await client.post(GROQ_ENDPOINT, json=payload, headers=headers)
                if resp.status_code == 200:
                    res_json = resp.json()
                    return res_json["choices"][0]["message"]["content"]
                else:
                    err_detail = f"Groq API Error ({resp.status_code}): {resp.text}"
                    logger.error(err_detail)
                    raise RuntimeError(err_detail)

            elif provider == "openai":
                headers["Authorization"] = f"Bearer {api_key}"
                actual_model = "gpt-4o" if ("5.6" in model_id or "sol" in model_id) else model_id
                payload = {
                    "model": actual_model,
                    "messages": formatted_messages,
                    "temperature": 0.7,
                    "max_tokens": 2000
                }
                resp = await client.post(OPENAI_ENDPOINT, json=payload, headers=headers)
                if resp.status_code == 200:
                    res_json = resp.json()
                    return res_json["choices"][0]["message"]["content"]
                else:
                    err_detail = f"OpenAI API Error ({resp.status_code}): {resp.text}"
                    logger.error(err_detail)
                    raise RuntimeError(err_detail)

            elif provider == "openrouter":
                headers["Authorization"] = f"Bearer {api_key}"
                headers["HTTP-Referer"] = "https://cardealer.com"
                headers["X-Title"] = "Car-Matchmaker"
                endpoint = custom_ep if custom_ep else OPENROUTER_ENDPOINT
                payload = {
                    "model": model_id,
                    "messages": formatted_messages,
                    "temperature": 0.7,
                    "max_tokens": 2000
                }
                resp = await client.post(endpoint, json=payload, headers=headers)
                if resp.status_code == 200:
                    res_json = resp.json()
                    return res_json["choices"][0]["message"]["content"]
                else:
                    err_detail = f"OpenRouter API Error ({resp.status_code}): {resp.text}"
                    logger.error(err_detail)
                    raise RuntimeError(err_detail)

            elif provider == "anthropic":
                headers["x-api-key"] = api_key
                headers["anthropic-version"] = "2023-06-01"
                actual_model = "claude-3-5-sonnet-20241022"
                anthropic_messages = [m for m in formatted_messages if m["role"] != "system"]
                payload = {
                    "model": actual_model,
                    "system": system_prompt or "",
                    "messages": anthropic_messages,
                    "max_tokens": 2000
                }
                resp = await client.post(ANTHROPIC_ENDPOINT, json=payload, headers=headers)
                if resp.status_code == 200:
                    res_json = resp.json()
                    return res_json["content"][0]["text"]
                else:
                    err_detail = f"Anthropic API Error ({resp.status_code}): {resp.text}"
                    logger.error(err_detail)
                    raise RuntimeError(err_detail)

            elif provider == "gemini":
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
                contents = []
                for m in formatted_messages:
                    role_mapped = "user" if m["role"] in ["user", "system"] else "model"
                    contents.append({"role": role_mapped, "parts": [{"text": m["content"]}]})
                
                payload = {"contents": contents}
                resp = await client.post(url, json=payload, headers={"Content-Type": "application/json"})
                if resp.status_code == 200:
                    res_json = resp.json()
                    try:
                        return res_json["candidates"][0]["content"]["parts"][0]["text"]
                    except (KeyError, IndexError) as e:
                        raise RuntimeError(f"Unexpected response structure from Gemini API: {res_json}")
                else:
                    err_detail = f"Gemini API Error ({resp.status_code}): {resp.text}"
                    logger.error(err_detail)
                    raise RuntimeError(err_detail)

            else:
                raise ValueError(f"Unsupported LLM provider: '{provider}'")

    except Exception as e:
        if isinstance(e, (ValueError, RuntimeError)):
            raise e
        err_msg = f"Exception during LLM API call to {provider}: {str(e)}"
        logger.error(err_msg)
        raise RuntimeError(err_msg)

