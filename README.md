# Bebbu — Anniversary & Memory Calendar (100% Python + Firebase)

A romantic anniversary website powered by a **Python FastAPI** backend serving the static HTML/CSS/JS frontend and **Firebase** (Cloud Firestore, private Firebase Storage, and Firebase Auth) — **no Node.js required**.

## 1. Local Setup (Python Only)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Start the app directly from Python:

```powershell
uvicorn backend.main:app --reload --port 8000
```

Then open `http://localhost:8000` in your browser! All 45 photos in `public/assets/` are served directly at `/assets/...`.

## 2. Firebase Project Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication → Sign-in method → Email/Password** and create the couple's two user accounts. Note their UIDs / emails.
3. Enable **Cloud Firestore** and deploy `firestore.rules`.
4. Enable **Firebase Storage** and deploy `storage.rules` (private bucket: anonymous public reads/writes denied).
5. In **Project Settings → Service Accounts**, generate a private key JSON and set `FIREBASE_SERVICE_ACCOUNT_JSON` (or `GOOGLE_APPLICATION_CREDENTIALS`) + `FIREBASE_STORAGE_BUCKET` in `backend/.env`.

## 3. Seed Baseline Memories & Letters

```powershell
python backend/seed.py
```

This idempotently uploads all 45 photos from `public/assets/` to private Firebase Storage and seeds the `memories` and pinned `letters` documents in Firestore.

## 4. Deploy

Deploy as a single Python web service (Render, Railway, or Google Cloud Run) using `backend/Dockerfile` or `uvicorn backend.main:app --host 0.0.0.0 --port 8000`.
