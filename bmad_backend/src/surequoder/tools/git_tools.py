import subprocess
import os
from .tool_registry import registry
from typing import Optional

@registry.register
def execute_git_clone(repo_url: str, target_folder: str = "") -> str:
    """
    Clone a git repository.
    Args:
        repo_url: URL of the repository
        target_folder: Optional folder name to clone into.
    """
    try:
        command = ["git", "clone", repo_url]
        if target_folder:
            command.append(target_folder)
            
        result = subprocess.run(command, capture_output=True, text=True, check=True)
        return f"Successfully cloned {repo_url}. Output: {result.stdout}"
    except subprocess.CalledProcessError as e:
        return f"Git Clone Failed: {e.stderr}"

@registry.register
def execute_git_commit(message: str) -> str:
    """
    Commit all changes with a message.
    Args:
        message: Commit message
    """
    try:
        # Stage all
        subprocess.run(["git", "add", "."], check=True, capture_output=True)
        # Commit
        result = subprocess.run(["git", "commit", "-m", message], capture_output=True, text=True, check=True)
        return f"Successfully committed. Output: {result.stdout}"
    except subprocess.CalledProcessError as e:
        return f"Git Commit Failed: {e.stderr}"
        
@registry.register
def execute_git_push() -> str:
    """Push changes to remote"""
    try:
        result = subprocess.run(["git", "push"], capture_output=True, text=True, check=True)
        return f"Successfully pushed. Output: {result.stdout}"
    except subprocess.CalledProcessError as e:
        return f"Git Push Failed: {e.stderr}"
