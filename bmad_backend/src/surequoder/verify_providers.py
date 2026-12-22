import requests
import json
import time

BASE_URL = "http://localhost:5006/api/llm"

def log(msg, type="INFO"):
    print(f"[{type}] {msg}")

def test_add_local_provider():
    log("Testing adding a local provider...")
    payload = {
        "provider_name": "local_test",
        "model_name": "mistral",
        "base_url": "http://localhost:11434/v1",
        "priority": 5,
        "enabled": True,
        "api_key": "dummy"
    }
    try:
        response = requests.post(f"{BASE_URL}/config", json=payload)
        if response.status_code == 200 or response.status_code == 201:
            log("Successfully added local provider", "SUCCESS")
            return response.json().get('config_id')
        else:
            log(f"Failed to add provider: {response.text}", "ERROR")
            return None
    except Exception as e:
        log(f"Exception adding provider: {e}", "ERROR")
        return None

def test_list_providers():
    log("Listing providers...")
    try:
        response = requests.get(f"{BASE_URL}/config")
        if response.status_code == 200:
            data = response.json()
            configs = data.get('configs', []) if isinstance(data, dict) else data
            log(f"Found {len(configs)} providers", "INFO")
            for c in configs:
                log(f"- {c.get('provider_name')} ({c.get('model_name')}) | Priority: {c.get('priority')} | Enabled: {c.get('enabled')}", "INFO")
            return configs
        else:
            log(f"Failed to list providers: {response.text}", "ERROR")
            return []
    except Exception as e:
        log(f"Exception listing providers: {e}", "ERROR")
        return []

def test_validate_connection():
    log("Testing connection validation...")
    payload = {
        "base_url": "http://localhost:11434/v1",
        "api_key": "dummy"
    }
    try:
        # Note: This assumes Ollama is running locally. If not, it might fail, which is expected behavior for the validation endpoint.
        response = requests.post(f"{BASE_URL}/config/validate", json=payload)
        log(f"Validation response: {response.status_code} - {response.text}", "INFO")
    except Exception as e:
        log(f"Exception validating connection: {e}", "ERROR")

def cleanup_provider(provider_id):
    if not provider_id: return
    log(f"Cleaning up provider {provider_id}...")
    try:
        requests.delete(f"{BASE_URL}/config/{provider_id}")
        log("Provider deleted", "SUCCESS")
    except Exception as e:
        log(f"Error deleting provider: {e}", "ERROR")

if __name__ == "__main__":
    log("Starting Verification Script")
    
    # 1. List existing
    initial_providers = test_list_providers()
    
    # 2. Add Local Provider
    new_id = test_add_local_provider()
    
    # 3. List again to verify
    test_list_providers()
    
    # 4. Test Validation Endpoint
    test_validate_connection()
    
    # 5. Cleanup
    if new_id:
        cleanup_provider(new_id)
        
    log("Verification Complete")
