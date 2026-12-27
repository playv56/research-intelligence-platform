"""Settings, read from environment variables or a `.env` file in the project folder."""

from pathlib import Path
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent
MEGABYTE = 1024 * 1024


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        # An error about a wrong value must not print the value, which could be a misplaced key.
        hide_input_in_errors=True,
    )

    data_dir: Path = ROOT / "data"
    load_demo_reports: bool = True

    max_file_mb: int = 25
    max_pages: int = 300
    max_files_per_url: int = 5
    fetch_timeout_seconds: int = 60

    # The API key is read by its usual name, for example ANTHROPIC_API_KEY.
    llm_provider: Literal["", "anthropic", "openai", "gemini"] = ""
    llm_model: str = ""
    anthropic_api_key: SecretStr = SecretStr("")
    openai_api_key: SecretStr = SecretStr("")
    gemini_api_key: SecretStr = SecretStr("")

    # Name of a fastembed model. Empty means word search only.
    embedding_model: str = ""

    @property
    def max_file_bytes(self) -> int:
        return self.max_file_mb * MEGABYTE

    @property
    def llm_api_key(self) -> str:
        if not self.llm_provider:
            return ""
        return getattr(self, f"{self.llm_provider}_api_key").get_secret_value().strip()
