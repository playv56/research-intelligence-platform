"""Choose the provider from the settings."""

import logging

from backend.config import Settings
from backend.providers.base import Provider
from backend.providers.clients import CLIENTS
from backend.providers.llm import LLMProvider
from backend.providers.local import LocalProvider

logger = logging.getLogger(__name__)


def load_provider(settings: Settings) -> Provider:
    name = settings.llm_provider
    if not name:
        return LocalProvider()
    if not settings.llm_api_key or not settings.llm_model:
        logger.warning(
            "LLM_PROVIDER is %s, but its key or LLM_MODEL is missing. Using local rules.", name
        )
        return LocalProvider()
    try:
        client = CLIENTS[name](settings.llm_api_key, settings.llm_model)
    except ImportError as error:
        logger.warning("The package for %s did not load (%s). Using local rules.", name, error)
        return LocalProvider()
    return LLMProvider(name, client)
