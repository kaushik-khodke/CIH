from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import google.generativeai as genai
import os
from dotenv import load_dotenv
from typing import Optional
import io
import time

from voice_service import VoiceService
from rag_service import RAGService
from ml_engine import analyze_risk

# Load environment variables
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# Initialize FastAPI
app = FastAPI(title="Healthcare AI Assistant", version="2.0.0")

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Services
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
gemini_model = genai.GenerativeModel('gemini-2.5-flash')

voice_service = VoiceService(api_key=os.getenv("ELEVENLABS_API_KEY"))
rag_service = RAGService(
    supabase_url=os.getenv("VITE_SUPABASE_URL"),
    supabase_key=os.getenv("SUPABASE_SERVICE_ROLE_KEY")
)

# ==========================================
# Request/Response Models
# ==========================================
class ChatRequest(BaseModel):
    message: str
    language: str = "en"
    user_id: Optional[str] = None
    use_records: bool = False
    use_voice: bool = False  # New: indicates if user used voice input

class ChatResponse(BaseModel):
    success: bool
    response: str
    audio_url: Optional[str] = None
    error: Optional[str] = None

class DocumentProcessRequest(BaseModel):
    file_url: str
    record_id: str
    patient_id: str

class HealthAnalysisRequest(BaseModel):
    user_id: str

# ==========================================
# ROUTES
# ==========================================

@app.get("/")
async def root():
    return {
        "service": "Healthcare AI Assistant",
        "version": "2.0.0",
        "features": ["Chat", "Voice", "RAG", "Health Analysis"]
    }

@app.post("/chat")
async def chat(request: ChatRequest):
    """
    Main chat endpoint with RAG support and optional voice output
    """
    try:
        print(f"📩 Chat Query: {request.message}")
        print(f"🎤 Use Voice: {request.use_voice}")
        print(f"🔐 Use Records: {request.use_records}")
        
        context_text = ""
        
        # Search medical records if enabled
        if request.user_id and request.use_records:
            context_text = await rag_service.search_records(
                user_id=request.user_id,
                query=request.message
            )
            if context_text:
                print(f"✅ Found relevant medical records")
        
        # Detect if message is a greeting or casual conversation
        greeting_keywords = [
            'hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening',
            'how are you', 'whats up', "what's up", 'greetings', 'namaste', 
            'thanks', 'thank you', 'bye', 'goodbye', 'see you', 'ok', 'okay',
            'cool', 'nice', 'great', 'awesome', 'perfect'
        ]
        is_greeting = any(request.message.lower().strip() in keyword or keyword in request.message.lower() 
                         for keyword in greeting_keywords)
        
        # Detect if user wants detailed explanation
        detail_keywords = ['explain', 'detail', 'elaborate', 'tell me more', 'in depth', 'long', 'why', 'how does']
        wants_detail = any(keyword in request.message.lower() for keyword in detail_keywords)
        print(f"👋 Is greeting: {is_greeting}")
        print(f"📝 Detail mode: {wants_detail}")
        
        # Build simple, adaptive system prompt
        if is_greeting:
            # Simple conversational prompt for greetings
            system_prompt = f"""
You are a friendly Healthcare AI assistant. The user sent a greeting or casual message.

Respond warmly and naturally in a conversational way. Keep it SHORT (1-2 sentences max).
Be friendly and welcoming. Let them know you're here to help with health questions.

Examples:
- User: "Hi" → "Hello! 👋 I'm your healthcare assistant. How can I help you today?"
- User: "Thank you" → "You're welcome! 💙 Feel free to ask me anything about your health."
- User: "Good morning" → "Good morning! 🌅 I'm here to help with any health questions you have."

Language: {request.language}
"""
        else:
            # Structured medical response prompt
            system_prompt = f"""
You are a Healthcare AI that speaks in SIMPLE, EVERYDAY language.

LANGUAGE: Use words a child understands ("tummy" not "abdomen", "pain" not "discomfort").
SCOPE: Only healthcare questions. For others: "I only help with health questions. 💙"

RESPONSE LENGTH: {'DETAILED - 2-3 sentences per section' if wants_detail else 'CONCISE - 1 SHORT sentence per section'}

CONTEXT: {context_text}

MANDATORY FORMAT - Always use all 6 sections:

### 💙 Care
One caring sentence.

### 🔍 Causes
2-3 causes as bullet points (one line each).

### 🔬 Science
Explain in simple words {'(2-3 sentences)' if wants_detail else '(1 sentence)'}.

### 🌿 Ayurveda
1-2 natural remedies {'with brief explanation' if wants_detail else '(short)'}.

### 💊 Solution
Treatment in plain English {'(2 sentences)' if wants_detail else '(1 sentence)'}.

### ✨ Tip  
ONE action to do now (one sentence).

SIMPLE WORDS:
- "high blood pressure" not "hypertension"
- "pain reliever" not "analgesic"
- "drink water" not "hydrate"
- "swelling" not "inflammation"

Language: {request.language}
"""
        
        # Generate AI response with retry logic
        max_retries = 3
        retry_delay = 2  # seconds
        ai_text = None
        
        for attempt in range(max_retries):
            try:
                print(f"🤖 Gemini API attempt {attempt + 1}/{max_retries}")
                
                response = gemini_model.generate_content(
                    system_prompt + "\n\nPatient Message: " + request.message,
                    generation_config=genai.GenerationConfig(
                        temperature=0.7,
                        max_output_tokens=2048,  # Increased to allow complete responses
                    )
                )
                
                # Validate response
                if hasattr(response, 'text') and response.text:
                    ai_text = response.text
                    print(f"✅ Got response: {len(ai_text)} characters")
                    break
                elif hasattr(response, 'candidates') and len(response.candidates) > 0:
                    ai_text = response.candidates[0].content.parts[0].text
                    print(f"✅ Got response from candidates: {len(ai_text)} characters")
                    break
                else:
                    print("⚠️ No valid response structure")
                    if attempt < max_retries - 1:
                        time.sleep(retry_delay)
                        retry_delay *= 2
                    
            except Exception as gemini_error:
                error_msg = str(gemini_error)
                print(f"⚠️ Gemini API Error (attempt {attempt + 1}): {error_msg}")
                
                # Check if it's a rate limit error
                if "429" in error_msg or "quota" in error_msg.lower() or "RESOURCE_EXHAUSTED" in error_msg:
                    if attempt < max_retries - 1:
                        wait_time = retry_delay * (attempt + 1)
                        print(f"⏳ Rate limited. Waiting {wait_time} seconds...")
                        time.sleep(wait_time)
                    else:
                        print("❌ Rate limit exceeded after retries")
                else:
                    # For other errors, break immediately
                    break
        
        # If no response after retries, use fallback
        if not ai_text:
            print("📝 Using fallback response")
            ai_text = f"I understand you're asking about {request.message}. I'm experiencing high demand right now. Could you please try again in a moment? In the meantime, if this is urgent, please consult a healthcare professional. 💙"
        
        # Generate voice if requested
        audio_url = None
        if request.use_voice:
            try:
                audio_data = await voice_service.synthesize_empathic(
                    text=ai_text,
                    language=request.language
                )
                if audio_data:
                    # Return audio as base64 or URL (for now, we'll stream it)
                    audio_url = "audio_generated"  # Frontend will fetch separately
            except Exception as e:
                print(f"⚠️ Voice synthesis failed: {e}")
                # Continue without voice
        
        return ChatResponse(
            success=True,
            response=ai_text,
            audio_url=audio_url
        )
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Chat Error: {e}")
        import traceback
        traceback.print_exc()
        # Return user-friendly error
        return ChatResponse(
            success=False,
            response="I'm experiencing technical difficulties. Please try again.",
            error=str(e)
        )

@app.post("/synthesize_voice")
async def synthesize_voice(request: dict):
    """
    Dedicated endpoint for voice synthesis
    """
    try:
        text = request.get("text", "")
        language = request.get("language", "en")
        
        if not text:
            raise HTTPException(status_code=400, detail="Text is required")
        
        audio_data = await voice_service.synthesize_empathic(text, language)
        
        if not audio_data:
            raise HTTPException(status_code=500, detail="Voice synthesis failed")
        
        # Return audio as streaming response
        return StreamingResponse(
            io.BytesIO(audio_data),
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": "attachment; filename=response.mp3"
            }
        )
        
    except Exception as e:
        print(f"❌ Voice Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/process_document")
async def process_document(request: DocumentProcessRequest):
    """
    Process uploaded medical documents and create embeddings
    """
    try:
        print(f"📥 Processing document: {request.file_url}")
        
        result = await rag_service.process_document(
            file_url=request.file_url,
            record_id=request.record_id,
            patient_id=request.patient_id
        )
        
        return {
            "success": True,
            "chunks": result["chunks"],
            "message": f"Processed {result['chunks']} chunks successfully"
        }
        
    except Exception as e:
        print(f"❌ Document Processing Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze_health")
async def analyze_health(request: HealthAnalysisRequest):
    """
    Analyze patient health risk using ML
    """
    try:
        # Fetch medical records
        text_records = await rag_service.get_patient_records(request.user_id)
        
        if not text_records:
            raise HTTPException(
                status_code=404,
                detail="No medical records found for analysis"
            )
        
        # Run ML analysis
        analysis_result = analyze_risk(text_records)
        
        return {
            "success": True,
            "prediction": analysis_result
        }
        
    except Exception as e:
        print(f"❌ Health Analysis Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ==========================================
# Startup/Shutdown Events
# ==========================================
@app.on_event("startup")
async def startup_event():
    print("🚀 FastAPI Healthcare AI Server Started")
    print("📍 Server running on: http://localhost:8000")
    print("📖 API Docs available at: http://localhost:8000/docs")

@app.on_event("shutdown")
async def shutdown_event():
    print("👋 Server shutting down...")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
