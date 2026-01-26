"""
Test Gemini API directly to see actual error
"""
import google.generativeai as genai
import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

api_key = os.getenv("GEMINI_API_KEY")
print(f"Testing with API key: {api_key[:20]}...")

genai.configure(api_key=api_key)

model = genai.GenerativeModel('gemini-2.0-flash-exp')

test_prompt = "What is diabetes in one sentence?"

print(f"\nSending prompt: {test_prompt}")
print("=" * 60)

try:
    response = model.generate_content(test_prompt)
    print(f"✅ SUCCESS!")
    print(f"Response: {response.text}")
    print(f"Response object type: {type(response)}")
    print(f"Has 'text' attr: {hasattr(response, 'text')}")
    print(f"Response parts: {response.parts if hasattr(response, 'parts') else 'N/A'}")
except Exception as e:
    print(f"❌ ERROR: {e}")
    print(f"Error type: {type(e)}")
    import traceback
    traceback.print_exc()
