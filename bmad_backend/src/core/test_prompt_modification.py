"""
Test script to verify that the io8subagent prompt is not being modified incorrectly
"""

import sys
import os
import shutil
import filecmp

sys.path.append('../../../../')

from bmad_system.bmad_backend.src.core.dynamic_subtask_processor import DynamicSubtaskProcessor

def test_prompt_modification():
    """Test that the io8subagent prompt is not modified incorrectly"""
    print("Testing io8subagent prompt modification...")
    
    # Create a backup of the original prompt file
    prompt_path = '../agents/io8subagent.chatmode.md'
    backup_path = '../agents/io8subagent.chatmode.md.backup'
    
    if os.path.exists(prompt_path):
        shutil.copy2(prompt_path, backup_path)
        print("Created backup of io8subagent prompt file")
    
    # Initialize the processor
    processor = DynamicSubtaskProcessor('../../')
    
    # Test subtask injection
    test_subtask = "Test subtask description for verification"
    success = processor.inject_subtask_into_prompt(test_subtask, prompt_path)
    print(f"Subtask injection success: {success}")
    
    # Check if the file was modified correctly (should have replaced placeholder)
    if os.path.exists(prompt_path) and os.path.exists(backup_path):
        with open(prompt_path, 'r', encoding='utf-8') as f:
            modified_content = f.read()
        
        with open(backup_path, 'r', encoding='utf-8') as f:
            original_content = f.read()
        
        # Check if placeholder was replaced
        if '{subtask_description}' in original_content and '{subtask_description}' not in modified_content:
            if test_subtask in modified_content:
                print("✓ Placeholder correctly replaced with subtask description")
            else:
                print("✗ Subtask description not found in modified content")
        else:
            print("? Placeholder replacement check skipped (placeholder not found or already replaced)")
        
        # Check if the overall structure is preserved
        if 'Subtask User Prompt:' in modified_content:
            print("✓ Subtask User Prompt section preserved")
        else:
            print("✗ Subtask User Prompt section missing")
    
    # Restore the original file
    if os.path.exists(backup_path):
        shutil.move(backup_path, prompt_path)
        print("Restored original io8subagent prompt file")
    
    print("\nTest completed!")

if __name__ == "__main__":
    test_prompt_modification()