# StudyAbroad CRM & Portal

A full-stack study-abroad and language preparation center platform built for live Demoday presentations with **Google Material 3** UI, **Node.js / Express**, **React 18 (Vite)**, **Tailwind CSS**, **Multer file uploads**, **JWT RBAC**, and a ready-to-activate **Telegraf Telegram Bot**.

No external database server is required — the backend automatically creates and seeds a persistent JSON store (`backend/src/data/db.json`) on first boot with:
- **1 Admin account**: `admin@studyabroad.uz` / `Admin123!`
- **11 Teacher accounts**: `teacher1@studyabroad.uz` ... `teacher11@studyabroad.uz` / `Teacher123!`
- **22 Groups** (2 groups per teacher, max capacity 15 students)
- **200 Realistic Uzbek Students** (even distribution across all 14 administrative regions of Uzbekistan, synthetic `ZZ1000001`–`ZZ1000200` passports, IELTS/TOPIK certificates, 7-day attendance history, and monthly billing records)
- **4 Programs** (`GKS`, `IELTS`, `TOPIK`, `Local`)
- **4 Official Company Documents** (`License`, `Certificate`, `Sample Signed Contract`, `GKS Partner Memo`)
- **8 Sample Applications**

## Quick Start

### 1. Backend API
```bash
cd backend
npm install
npm run dev
```
The API runs at `http://localhost:5000`.  
To re-seed fresh demo data at any time:
```bash
npm run seed
```

### 2. Frontend Portal
```bash
cd frontend
npm install
npm run dev
```
The React portal runs at `http://localhost:5173`.

## Telegram Bot Activation (Optional)
Open `backend/.env` and paste your bot token from `@BotFather`:
```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
ADMIN_TELEGRAM_CHAT_ID=your_chat_id_here
```
Restart the backend. When `TELEGRAM_BOT_TOKEN` is left blank, the server gracefully disables the bot and runs normally without crashing.

