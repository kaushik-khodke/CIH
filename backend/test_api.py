"""
Test script for FastAPI chatbot endpoints
"""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_root():
    """Test root endpoint"""
    print("Testing root endpoint...")
    response = requests.get(f"{BASE_URL}/")
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    print()

def test_chat():
    """Test chat endpoint"""
    print("Testing chat endpoint...")
    
    payload = {
        "message": "I have a headache, what should I do?",
        "language": "en",
        "use_records": False,
        "use_voice": False
    }
    
    response = requests.post(f"{BASE_URL}/chat", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        data = response.json()
        print(f"Success: {data.get('success')}")
        print(f"Response: {data.get('response')[:200]}...")  # First 200 chars
    else:
        print(f"Error: {response.text}")
    print()

def test_voice_synthesis():
    """Test voice synthesis endpoint"""
    print("Testing voice synthesis...")
    
    payload = {
        "text": "Hello! How are you feeling today?",
        "language": "en"
    }
    
    response = requests.post(f"{BASE_URL}/synthesize_voice", json=payload)
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        with open("test_voice.mp3", "wb") as f:
            f.write(response.content)
        print("✅ Voice synthesized! Saved to test_voice.mp3")
    else:
        print(f"Error: {response.text}")
    print()

if __name__ == "__main__":
    print("=" * 50)
    print("FastAPI Chatbot Tests")
    print("=" * 50)
    print()
    
    try:
        test_root()
        test_chat()
        test_voice_synthesis()
        
        print("=" * 50)
        print("✅ All tests completed!")
        print("=" * 50)
        
    except requests.exceptions.ConnectionError:
        print("❌ Error: Could not connect to server")
        print("Make sure the FastAPI server is running:")
        print("  cd backend_fastapi")
        print("  python main.py")
    except Exception as e:
        print(f"❌ Error: {e}")
