"""
Simple direct test of the chat endpoint
"""
import requests
import json

url = "http://localhost:8000/chat"
payload = {
    "message": "Hello",
    "language": "en",
    "use_records": False,
    "use_voice": False
}

print("Sending request to /chat endpoint...")
print(f"Payload: {json.dumps(payload, indent=2)}")
print()

try:
    response = requests.post(url, json=payload, timeout=30)
    print(f"Status Code: {response.status_code}")
    print(f"Response Headers: {dict(response.headers)}")
    print(f"Response Body:")
    print(response.text)
except Exception as e:
    print(f"Error: {e}")
