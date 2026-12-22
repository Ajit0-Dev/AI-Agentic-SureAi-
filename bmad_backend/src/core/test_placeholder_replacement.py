"""
Test script to verify placeholder replacement in io8subagent prompt
"""

def test_placeholder_replacement():
    """Test that the placeholder replacement works correctly"""
    prompt_path = '../agents/io8subagent.chatmode.md'
    
    try:
        # Read the original content
        with open(prompt_path, 'r', encoding='utf-8') as f:
            original_content = f.read()
        
        print("Testing placeholder replacement...")
        
        # Check if placeholder exists
        if '{subtask_description}' in original_content:
            print("✓ Found subtask_description placeholder")
            
            # Replace placeholder with test content
            test_subtask = "Test subtask: Create a new API endpoint for user authentication"
            modified_content = original_content.replace('{subtask_description}', test_subtask)
            
            # Check if replacement worked
            if '{subtask_description}' not in modified_content and test_subtask in modified_content:
                print("✓ Placeholder successfully replaced with test content")
                
                # Show a snippet of the replacement
                prompt_index = modified_content.find("Subtask User Prompt:")
                if prompt_index != -1:
                    snippet = modified_content[prompt_index:prompt_index+300]
                    print("\nSnippet of modified section:")
                    print(snippet)
                    print("...")
                else:
                    print("? Could not find Subtask User Prompt section")
            else:
                print("✗ Placeholder replacement failed")
        else:
            print("✗ Subtask description placeholder not found in prompt file")
            
    except Exception as e:
        print(f"Error testing placeholder replacement: {e}")

if __name__ == "__main__":
    test_placeholder_replacement()