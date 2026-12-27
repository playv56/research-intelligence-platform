"""Small adapters around the official SDKs. Each one returns a filled-in Pydantic model.

The SDK packages are optional and are imported only when their provider is selected.
"""

from typing import Protocol, TypeVar

from pydantic import BaseModel

Schema = TypeVar("Schema", bound=BaseModel)
MAX_OUTPUT_TOKENS = 16_000


class ProviderError(Exception):
    """The model gave no usable result. The message is safe to show and to log."""


class StructuredClient(Protocol):
    def complete(self, instructions: str, prompt: str, schema: type[Schema]) -> Schema: ...


class AnthropicClient:
    def __init__(self, api_key: str, model: str, base_url: str | None = None) -> None:
        import anthropic

        self._client = anthropic.Anthropic(api_key=api_key, base_url=base_url)
        self._model = model

    def complete(self, instructions: str, prompt: str, schema: type[Schema]) -> Schema:
        response = self._client.messages.parse(
            model=self._model,
            max_tokens=MAX_OUTPUT_TOKENS,
            system=instructions,
            messages=[{"role": "user", "content": prompt}],
            output_format=schema,
        )
        if response.stop_reason != "end_turn" or response.parsed_output is None:
            raise ProviderError(f"The model stopped early ({response.stop_reason}).")
        return response.parsed_output


class OpenAIClient:
    def __init__(self, api_key: str, model: str, base_url: str | None = None) -> None:
        import openai

        self._client = openai.OpenAI(api_key=api_key, base_url=base_url)
        self._model = model

    def complete(self, instructions: str, prompt: str, schema: type[Schema]) -> Schema:
        response = self._client.responses.parse(
            model=self._model,
            max_output_tokens=MAX_OUTPUT_TOKENS,
            instructions=instructions,
            input=prompt,
            text_format=schema,
        )
        if response.output_parsed is None:
            raise ProviderError(f"The model gave no usable output ({response.status}).")
        return response.output_parsed


class GeminiClient:
    def __init__(self, api_key: str, model: str, base_url: str | None = None) -> None:
        from google import genai

        options = {"base_url": base_url} if base_url else None
        self._client = genai.Client(api_key=api_key, http_options=options)
        self._model = model

    def complete(self, instructions: str, prompt: str, schema: type[Schema]) -> Schema:
        response = self._client.models.generate_content(
            model=self._model,
            contents=prompt,
            config={
                "system_instruction": instructions,
                "max_output_tokens": MAX_OUTPUT_TOKENS,
                "response_mime_type": "application/json",
                "response_schema": schema,
            },
        )
        if not isinstance(response.parsed, schema):
            raise ProviderError("The model gave no usable output.")
        return response.parsed


CLIENTS: dict[str, type[AnthropicClient] | type[OpenAIClient] | type[GeminiClient]] = {
    "anthropic": AnthropicClient,
    "openai": OpenAIClient,
    "gemini": GeminiClient,
}
