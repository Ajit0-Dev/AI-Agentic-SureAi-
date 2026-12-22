import requests
import json

BASE_URL = "http://localhost:8000"

def verify_monitor(task_id):
    try:
        print(f"Checking task {task_id} monitor...")
        resp = requests.get(f"{BASE_URL}/tasks/{task_id}/monitor")
        if resp.status_code == 200:
            data = resp.json()
            print("✅ Monitor API Success!")
            print(f"Status: {data.get('status')}")
            print(f"Current Agent: {data.get('current_agent')}")
            print(f"Current Steps: {data.get('current_steps')}")
        else:
            print(f"❌ Monitor API Failed: Status {resp.status_code}")
            print(resp.text)
    except Exception as e:
        print(f"❌ Connection Error: {e}")

if __name__ == "__main__":
    # Get last task ID from DB or list
    try:
        resp = requests.get(f"{BASE_URL}/tasks")
        tasks = resp.json()
        if tasks:
            last_id = tasks[0]['task_id']
            verify_monitor(last_id)
        else:
            print("No tasks found.")
    except Exception as e:
        print(f"Error fetching tasks: {e}")
