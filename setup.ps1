# Setup Script for MyHealthChain Project
# This script helps set up the project on Windows
# Run this script from the root directory (chat/)

Write-Host "Setting up MyHealthChain..." -ForegroundColor Green

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check Python
try {
    $pythonVersion = python --version
    Write-Host "Python version: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "Python is not installed. Please install Python 3.10+ from https://python.org/" -ForegroundColor Red
    exit 1
}

# Check npm
try {
    $npmVersion = npm --version
    Write-Host "npm version: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "npm is not installed. Please install npm." -ForegroundColor Red
    exit 1
}

# Frontend setup
Write-Host "Setting up frontend..." -ForegroundColor Yellow
Set-Location frontend
npm install
Write-Host "Frontend dependencies installed." -ForegroundColor Green
Set-Location ..

# Backend setup
Write-Host "Setting up backend..." -ForegroundColor Yellow
Set-Location backend

# Create virtual environment
python -m venv venv
Write-Host "Virtual environment created." -ForegroundColor Green

# Activate venv and install requirements
& venv\Scripts\activate
pip install -r requirements.txt
Write-Host "Backend dependencies installed." -ForegroundColor Green
Set-Location ..

Write-Host "Setup complete!" -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Create a .env file in the root directory with your API keys (see readme.md for details)"
Write-Host "2. Set up Supabase database by running the migrations in supabase/migrations/"
Write-Host "3. To run the project:"
Write-Host "   - Frontend: cd frontend && npm run dev"
Write-Host "   - Backend: cd backend && venv\Scripts\activate && python main.py"
Write-Host ""
Write-Host "If you see a white screen, ensure your .env file is correctly configured." -ForegroundColor Red