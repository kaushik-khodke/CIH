"""
Final verification test
"""
import requests
import json

url = "http://localhost:8000/chat"
payload = {
    "message": "I have a headache, what should I do?",
    "language": "en",
    "use_records": False,
    "use_voice": False
}

print("=" * 60)
print("FINAL CHATBOT TEST")
print("=" * 60)
print(f"\nPayload: {json.dumps(payload, indent=2)}\n")

try:
    response = requests.post(url, json=payload, timeout=30)
    print(f"✅ Status Code: {response.status_code}\n")
    
    data = response.json()
    print(f"Success: {data.get('success')}")
    print(f"\nAI Response:")
    print("-" * 60)
    print(data.get('response', 'NO RESPONSE'))
    print("-" * 60)
    
    if data.get('success'):
        print("\n🎉 CHATBOT IS WORKING!")
    else:
        print(f"\n⚠️ Error: {data.get('error')}")
        
except Exception as e:
    print(f"\n❌ Test Failed: {e}")

print("\n" + "=" * 60)
