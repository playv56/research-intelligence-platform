"""Read and change the language model settings. Changes last until the server stops."""

from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, SecretStr

from backend.api.dependencies import ServicesDep
from backend.services import Services

router = APIRouter(prefix="/settings", tags=["system"])

ProviderName = Literal["", "gemini", "openai", "anthropic"]
PACKAGES = {"gemini": "google-genai", "openai": "openai", "anthropic": "anthropic"}


class SettingsView(BaseModel):
    provider: ProviderName
    model: str
    has_key: dict[str, bool]
    follow_links: bool
    database: str


class SettingsChange(BaseModel):
    provider: ProviderName
    model: str = Field(default="", max_length=100)
    # An empty field keeps the key that the server already has.
    keys: dict[Literal["gemini", "openai", "anthropic"], SecretStr] = {}
    follow_links: bool = True


@router.get("", response_model=SettingsView)
def get_settings(services: ServicesDep):
    return _view(services)


@router.post("", response_model=SettingsView)
def change_settings(body: SettingsChange, services: ServicesDep):
    keys = {
        f"{name}_api_key": key for name, key in body.keys.items() if key.get_secret_value().strip()
    }
    settings = services.settings.model_copy(
        update={"llm_provider": body.provider, "llm_model": body.model.strip(), **keys}
    )
    if body.provider and not (settings.llm_api_key and settings.llm_model):
        raise HTTPException(422, "A model name and an API key are needed for this provider.")
    if not services.use_settings(settings):
        raise HTTPException(
            422, f"The Python package {PACKAGES[body.provider]} is not installed on the server."
        )
    services.fetcher.follow_links = body.follow_links
    return _view(services)


def _view(services: Services) -> dict:
    settings = services.settings
    return {
        "provider": settings.llm_provider if services.provider.name != "local" else "",
        "model": settings.llm_model,
        "has_key": {
            name: bool(getattr(settings, f"{name}_api_key").get_secret_value()) for name in PACKAGES
        },
        "follow_links": services.fetcher.follow_links,
        "database": "sqlite: data/library.db",
    }
