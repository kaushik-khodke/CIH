# 🏥 MyHealthChain

**Secure, AI-Powered Health Records Platform**

Your health data, encrypted and owned by you. Grant consent-based access to doctors, chat with AI health assistant in multiple languages, and ensure data integrity with IPFS.

---

## 🚀 Features

- ✅ **Smart Health Card** - QR-based patient identity with PIN-protected encryption
- ✅ **IPFS Storage** - Decentralized, encrypted medical records
- ✅ **Consent Management** - Grant/revoke doctor access with expiry
- ✅ **AI Health Assistant** - Multilingual chatbot powered by Gemini 2.5 Flash
- ✅ **Voice Mode** - Speak your health questions (STT/TTS via ElevenLabs)
- ✅ **RAG (Retrieval Augmented Generation)** - AI searches your medical records for context-aware responses
- ✅ **Predictive Health AI** - ML-based risk analysis using Random Forest (analyzes vitals from records)
- ✅ **Multilingual UI** - English, Hindi (हिंदी), Marathi (मराठी)
- ✅ **Audit Logs** - Immutable access tracking
- ✅ **Premium UI** - Glassmorphism, animations, dark mode

---

## 🛠️ Tech Stack

**Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion  
**Backend:** FastAPI (Python 3.10+), Supabase (PostgreSQL + Auth + Storage)  
**Storage:** IPFS (Pinata) + Supabase Storage  
**AI/ML:**  
- Google Gemini 2.5 Flash API (Chat + Embeddings for RAG)
- ElevenLabs (Voice Synthesis)
- Scikit-learn (Predictive Health Analysis)

**Security:** AES-256-GCM, PBKDF2, SHA-256, Row Level Security (RLS)

---

## 📋 Prerequisites

Before running this project, ensure you have:

- **Node.js 18+** (for frontend)
- **Python 3.10+** (for backend AI services)
- **npm** or **yarn** (package manager)
- **Git** (for cloning repository)

### Required API Keys/Accounts

1. **Supabase Account** - [supabase.com](https://supabase.com)
   - Create a new project
   - Get your Project URL and Anon Key
   - Get Service Role Key (from Project Settings → API)

2. **Pinata Account** - [pinata.cloud](https://pinata.cloud)
   - Get API Key, Secret Key, and JWT token

3. **Google Gemini API Key** - [ai.google.dev](https://ai.google.dev)
   - Create API key for Gemini models

4. **ElevenLabs API Key** - [elevenlabs.io](https://elevenlabs.io)
   - Get API key for voice synthesis

---

## 🏃 Installation & Setup

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/yourusername/myhealthchain.git
cd chat
```

### 2️⃣ Environment Configuration

⚠️ **CRITICAL:** This step is required or you'll see a white screen when running the app!

Create a `.env` file in the **frontend folder** (`chat/frontend/`) by copying the template:

```bash
# Copy the example file
cp .env.example .env

# On Windows PowerShell:
Copy-Item .env.example .env
```

Then edit the `.env` file and replace all placeholder values with your actual API keys:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Pinata IPFS
VITE_PINATA_API_KEY=your_pinata_api_key
VITE_PINATA_SECRET_KEY=your_pinata_secret_key
VITE_PINATA_JWT=your_pinata_jwt_token
PINATA_JWT=your_pinata_jwt_token

# AI Services
GEMINI_API_KEY=your_gemini_api_key
ELEVENLABS_API_KEY=your_elevenlabs_api_key
```



### 3️⃣ Supabase Database Setup

Run the SQL migrations in your Supabase project (SQL Editor):

1. Go to Supabase Dashboard → SQL Editor
2. Execute the SQL files in `supabase/migrations/` folder in order
3. This will create the necessary tables:
   - `profiles` - User profiles
   - `records` - Medical records
   - `consent_logs` - Doctor access logs
   - `document_chunks` - RAG embeddings for AI search

**Key tables created:**
- `document_chunks` - Stores vector embeddings for RAG search
- Vector similarity function: `match_document_chunks` (for AI-powered record search)

### 4️⃣ Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will run on **http://localhost:5173**

### 5️⃣ Backend Setup (Python AI Services)

```bash
# Navigate to backend directory
cd ../backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Start FastAPI server
python main.py
```

The backend will run on **http://localhost:8000**

**API Documentation:** http://localhost:8000/docs (Swagger UI)

---

## 🎯 Running the Project

### Development Mode

**Terminal 1 - Frontend:**
```bash
cd frontend
npm run dev
```

**Terminal 2 - Backend:**
```bash
cd backend
python main.py
```

### Access Points

- **Frontend App:** http://localhost:5173
- **Backend API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs

---

## 📁 Project Structure

```
chat/
├── frontend/              # React + TypeScript frontend
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Patient/Doctor dashboards
│   │   ├── hooks/         # Custom React hooks (auth, encryption)
│   │   ├── lib/           # Utilities (crypto, IPFS client)
│   │   └── i18n.ts        # Internationalization config
│   ├── package.json
│   └── vite.config.ts
│
├── backend/               # Python FastAPI backend
│   ├── main.py            # Main FastAPI app (Chat, RAG, Health Analysis)
│   ├── voice_service.py   # ElevenLabs voice synthesis
│   ├── rag_service.py     # Vector search & embeddings
│   ├── ml_engine.py       # Predictive health analysis (ML)
│   └── requirements.txt
│
├── supabase/              # Database migrations
│   └── migrations/
│
└── .env                   # Environment variables (DO NOT COMMIT)
```

---

## 🔧 Troubleshooting

### ⚠️ White Screen / Blank Page (MOST COMMON ISSUE)

**Symptoms:** Frontend loads but shows only a white/blank screen

**Cause:** Missing `.env` file with environment variables

**Solution:**
1. Make sure you created the `.env` file in the root `chat/` directory (NOT in the frontend folder)
2. Copy from `.env.example`:
   ```bash
   cp .env.example .env
   # Windows: Copy-Item .env.example .env
   ```
3. Fill in ALL the required values in `.env`:
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (from Supabase dashboard)
   - `VITE_PINATA_API_KEY`, `VITE_PINATA_SECRET_KEY`, `VITE_PINATA_JWT` (from Pinata)
   - `GEMINI_API_KEY` and `ELEVENLABS_API_KEY` (from their respective services)
4. **Restart the frontend dev server** after creating the `.env` file
5. Check browser console (F12) for any error messages

**Verification:**
- Open browser console (F12 → Console tab)
- Look for environment variable errors like `undefined` or `Cannot read property`
- The console should show: `🔧 Initializing Supabase: { url: 'https://...', hasKey: true }`

### Frontend doesn't start
- Make sure Node.js 18+ is installed: `node --version`
- Delete `node_modules` and reinstall: `rm -rf node_modules && npm install`

### Backend errors
- **Port 8000 already in use:** Kill the process or change port in `main.py` (line 329)
- **Module not found:** Make sure virtual environment is activated and run `pip install -r requirements.txt`
- **Gemini API errors:** Check your API key and quota at [ai.google.dev](https://ai.google.dev)

### Database issues
- Ensure Supabase migrations are executed
- Check RLS policies are enabled in Supabase dashboard
- Verify `SUPABASE_SERVICE_ROLE_KEY` in `.env`

### Health Analysis shows "No records found"
- Upload medical records with vitals (BP, sugar, heart rate)
- Click "Process Document" after uploading PDFs to create embeddings

---

## 🎨 Key Features Explained

### 1. AI Chat with RAG
- Toggle "Search Records" to enable RAG
- AI searches your medical history for relevant context
- Responds with 6-section format: Care, Causes, Science, Ayurveda, Solution, Tip

### 2. Voice Mode
- Click microphone icon to speak
- AI responds with voice (ElevenLabs)
- Supports multiple languages

### 3. Predictive Health AI
- Analyzes your medical records
- Extracts vitals using regex (BP, sugar, heart rate)
- Uses Random Forest to predict: Healthy / Warning / Critical

### 4. Smart QR Health Card
- Each patient gets a QR code
- Doctors scan to request access
- Patient approves/denies with expiry date

---

## 🔐 Security Features

- **AES-256-GCM Encryption** for sensitive data
- **PIN-based Record Protection** (PBKDF2 key derivation)
- **Row Level Security (RLS)** in Supabase
- **Consent-based Access Control**
- **Immutable Audit Logs**

---

## 🌐 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/chat` | POST | Send message to AI chatbot |
| `/synthesize_voice` | POST | Text-to-speech conversion |
| `/analyze_health` | POST | ML-based health risk prediction |
| `/process_document` | POST | Extract text & create embeddings |

See full API docs at: **http://localhost:8000/docs**

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Authors

- **Kaushik Khodke** - [GitHub](https://github.com/kaushik-khodke)

---

## 🙏 Acknowledgments

- Google Gemini for AI capabilities
- Supabase for backend infrastructure
- ElevenLabs for voice synthesis
- Pinata for IPFS storage

---

## 📞 Support

For issues or questions:
- Open an issue on GitHub
- Check API documentation at `/docs`
- Review troubleshooting section above

**Happy Health Tracking! 💙**
