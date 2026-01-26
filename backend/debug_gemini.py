"""
Quick debug script to test Gemini API directly
"""
import google.generativeai as genai
import os
from dotenv import load_dotenv

# Load env
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# Configure
api_key = os.getenv("GEMINI_API_KEY")
print(f"API Key found: {api_key[:10]}..." if api_key else "No API key!")

genai.configure(api_key=api_key)

# Test different models
models_to_test = ['gemini-pro', 'gemini-1.5-flash', 'gemini-1.5-pro']

for model_name in models_to_test:
    try:
        print(f"\n Testing model: {model_name}")
        model = genai.GenerativeModel(model_name)
        response = model.generate_content("Say hello in one sentence")
        print(f"✅ SUCCESS: {response.text[:50]}...")
        break  # Use the first working model
    except Exception as e:
        print(f"❌ FAILED: {e}")

print("\nDone!")
