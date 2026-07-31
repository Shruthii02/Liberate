from .knowledge_loader import KnowledgeLoader
from .prompts.system_prompt import SYSTEM_PROMPT


class PromptBuilder:

    @staticmethod
    def build_parts(user_message):
        knowledge = KnowledgeLoader.load()
        system_instruction = f"""{SYSTEM_PROMPT}

APPLICATION KNOWLEDGE

{knowledge}"""
        user_content = f"""USER QUESTION

{user_message}"""
        return system_instruction, user_content

    @staticmethod
    def build(user_message):
        system_instruction, user_content = PromptBuilder.build_parts(user_message)
        return f"{system_instruction}\n\n{user_content}"
