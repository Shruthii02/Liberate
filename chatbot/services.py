from google import genai
from google.genai import types
from django.conf import settings

from .prompt_builder import PromptBuilder


class GeminiService:
    MODEL_ID = "gemini-3.5-flash-lite"

    def __init__(self):
        self.client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

    def generate(self, message):
        system_instruction, user_content = PromptBuilder.build_parts(message)

        response = self.client.models.generate_content(
            model=self.MODEL_ID,
            contents=types.Part.from_text(text=user_content),
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
            ),
        )

        return response.text or ""
