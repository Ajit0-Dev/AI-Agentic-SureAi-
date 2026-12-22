import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Google Gemini API Configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = "gemini-2.5-flash"

# Model Configuration
DEFAULT_MODEL = GEMINI_MODEL
MAX_TOKENS = 4000
DEFAULT_TEMPERATURE = 0.7

# File Chunking
MAX_CHUNK_SIZE = 3000
MAX_FILE_SIZE_FOR_CONTEXT = 2000

# Workspace Configuration
WORKSPACE_DIR = Path(__file__).resolve().parent / "workspace"


