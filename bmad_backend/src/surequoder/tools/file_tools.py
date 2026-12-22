from pathlib import Path
from typing import List, Optional
import os
from .tool_registry import registry

@registry.register
def list_files(path: str) -> str:
    """
    List files in a directory. 
    Args:
        path: Absolute path to the directory.
    Returns:
        List of files or error message.
    """
    try:
        p = Path(path)
        if not p.exists(): return f"Error: Path {path} does not exist."
        if not p.is_dir(): return f"Error: {path} is not a directory."
        
        items = os.listdir(path)
        return "\n".join(items[:50]) + ("\n...(truncated)" if len(items) > 50 else "")
    except Exception as e:
        return f"Error listing files: {str(e)}"

@registry.register
def read_file(path: str) -> str:
    """
    Read the contents of a file.
    Args:
        path: Absolute path to the file.
    Returns:
        File content or error message.
    """
    try:
        p = Path(path)
        if not p.exists(): return f"Error: File {path} not found."
        return p.read_text(encoding='utf-8')
    except Exception as e:
        return f"Error reading file: {str(e)}"

@registry.register
def write_file(path: str, content: str) -> str:
    """
    Write content to a file. 
    Args:
        path: Absolute path to the file.
        content: Text content to write.
    Returns:
        Success message or error.
    """
    try:
        p = Path(path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding='utf-8')
        return f"Successfully wrote to {path}"
    except Exception as e:
        return f"Error writing file: {str(e)}"
