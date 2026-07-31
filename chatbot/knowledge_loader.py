from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
KNOWLEDGE_DIR = BASE_DIR / "knowledge"


class KnowledgeLoader:

    @staticmethod
    def load():

        documents = []

        for file in sorted(KNOWLEDGE_DIR.glob("*.md")):
            with open(file, "r", encoding="utf-8") as f:
                documents.append(f.read())

        return "\n\n".join(documents)