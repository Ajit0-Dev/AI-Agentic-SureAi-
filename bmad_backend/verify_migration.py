
import sys
import os
import logging

logging.basicConfig(level=logging.INFO)

# Add current directory to path
sys.path.append(os.getcwd())

try:
    print("Checking imports...")
    from src.llm_clients.surequoder_adapter import SureQuoderAdapter
    print("✅ SureQuoderAdapter importable")
    
    print("Checking bmad_api...")
    from src.routes.bmad_api import gemini_cli_client, master_workflow
    
    print(f"✅ gemini_cli_client is instance of: {type(gemini_cli_client)}")
    print(f"✅ master_workflow.gemini_client is instance of: {type(master_workflow.gemini_client)}")
    
    if isinstance(gemini_cli_client, SureQuoderAdapter):
        print("✅ SUCCESS: Client successfully replaced with SureQuoderAdapter")
    else:
        print(f"❌ FAILURE: Client is {type(gemini_cli_client)}")
        exit(1)

except Exception as e:
    print(f"❌ FAILURE: {e}")
    import traceback
    traceback.print_exc()
    exit(1)
