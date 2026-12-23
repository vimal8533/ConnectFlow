# ConnectFlow

A modern, full-stack real-time chat application built with **React + TypeScript + Tailwind CSS**, **Node.js + Express + MongoDB**, **Socket.IO**, **WebRTC**, and **Cloudinary**.

## Features
- **Authentication**: Secure HTTP-only cookie JWT sessions (`register`, `login`, `me`, `logout`) with `bcryptjs` password hashing and rate limiting.
- **Messaging**: Direct & group conversations, cursor-based pagination, `clientMessageId` deduplication, typing indicators, online/offline presence (`lastSeen`), and delivered/read receipts.
- **Real-Time & Calling**: Authenticated Socket.IO rooms and WebRTC voice/video calls with mute, camera toggle, and cleanup.
- **Media & Avatars**: Multer + Cloudinary uploads (5 MB avatars auto-cropped to `256×256` WebP, 10 MB images/documents).
- **UI & Performance**: Stitch-inspired Light/Dark/System themes, Standard/Shimmer visual modes, lazy-loaded routes/modals, layout-matched skeletons, and optimized WebP avatars.

## Repository Structure
```text
├── frontend/     # React 19 + TypeScript + Vite + Tailwind CSS
├── backend/      # Node.js + Express 5 + Mongoose + Socket.IO + Cloudinary
├── screens/      # Original Stitch HTML design archive (read-only)
├── render.yaml   # Render backend deployment blueprint
└── README.md
```

## Local Setup

### Backend
```bash
cd backend
cp .env.example .env   # Fill in MONGODB_URI, JWT_SECRET, Cloudinary keys
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Deployment
- **Backend (Render)**: Deploy using `render.yaml`, setting `MONGODB_URI`, `CORS_ORIGIN` (your Vercel URL), and Cloudinary env vars in the Render dashboard.
- **Frontend (Vercel)**: Import the repo with Root Directory `frontend/`, build command `npm run build`, output directory `dist`, and set `VITE_API_BASE_URL` to your Render API URL (`https://<your-app>.onrender.com/api`).

## Verification Commands
```bash
# Backend
cd backend && npm run lint && npm run typecheck && npm test && npm run build

# Frontend
cd frontend && npm run lint && npm run typecheck && npm run build
```
