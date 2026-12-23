import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from firebase_client import (
    _allowed_uids,
    get_bucket,
    get_db,
    get_optional_user,
    is_firebase_configured,
    sign_get_url,
    sign_put_url,
    verify_couple_user,
)
from schemas import (
    BucketItemCreate,
    BucketItemUpdate,
    DailyPromptAnswerCreate,
    LetterCreate,
    MemoryCreate,
    MemoryUpdate,
    MonthlyRecapUpdate,
    SignUploadRequest,
    SignUploadResponse,
    VoiceNoteCreate,
    BouquetSettingsUpdate,
)

load_dotenv(Path(__file__).resolve().parent / ".env")

app = FastAPI(title="Bebbu Anniversary API", version="2.0.0")

frontend_origin = os.getenv("FRONTEND_ORIGIN", "").strip()
allowed_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
if frontend_origin and frontend_origin not in allowed_origins:
    allowed_origins.append(frontend_origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DAILY_QUESTIONS = [
    "What little moment from today made you smile and think of us?",
    "Which memory of ours would you replay right now if you could?",
    "What is one thing you appreciate most about your partner this week?",
    "Where should our next spontaneous coffee or sunset date be?",
    "What song or inside joke instantly reminds you of us?",
    "What is one tiny thing I can do tomorrow to make your day lighter?",
    "Describe our favorite cozy evening together in one sentence.",
]


def _serialize_memory(doc_id: str, data: dict) -> dict:
    storage_path = data.get("storage_path")
    thumb_path = data.get("thumb_storage_path") or storage_path
    return {
        "id": doc_id,
        "memory_date": data.get("memory_date", ""),
        "title": data.get("title", ""),
        "location": data.get("location"),
        "place_name": data.get("place_name"),
        "caption": data.get("caption"),
        "storage_path": storage_path,
        "thumb_storage_path": data.get("thumb_storage_path"),
        "image_url": sign_get_url(storage_path) or data.get("image_url") or "",
        "thumb_url": sign_get_url(thumb_path) or data.get("thumb_url") or "",
        "source_key": data.get("source_key"),
        "is_hero_slide": bool(data.get("is_hero_slide", False)),
        "uploaded_by": data.get("uploaded_by"),
        "created_at": str(data.get("created_at", "")),
    }


ROOT_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT_DIR / "public" / "assets"

if ASSETS_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")


@app.get("/")
def serve_index():
    return FileResponse(str(ROOT_DIR / "index.html"))


@app.get("/styles.css")
def serve_css():
    return FileResponse(str(ROOT_DIR / "styles.css"), media_type="text/css")


@app.get("/script.js")
def serve_js():
    return FileResponse(str(ROOT_DIR / "script.js"), media_type="application/javascript")


@app.get("/api/config")
def public_firebase_config():
    return {
        "apiKey": os.getenv("FIREBASE_WEB_API_KEY", ""),
        "authDomain": os.getenv("FIREBASE_WEB_AUTH_DOMAIN", ""),
        "projectId": os.getenv("FIREBASE_WEB_PROJECT_ID", ""),
        "storageBucket": os.getenv("FIREBASE_STORAGE_BUCKET", ""),
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/api/uploads/sign", response_model=SignUploadResponse)
def sign_upload(
    payload: SignUploadRequest,
    _user: dict = Depends(verify_couple_user),
):
    yyyy, mm, dd = payload.memory_date.split("-")
    uid = uuid.uuid4().hex
    ext = payload.ext.lstrip(".").lower()

    if payload.kind == "voice":
        storage_path = f"voice-notes/{yyyy}/{mm}/{dd}/{uid}.{ext}"
    elif payload.kind == "thumb":
        storage_path = f"memories/{yyyy}/{mm}/{dd}/thumb-{uid}.{ext}"
    else:
        storage_path = f"memories/{yyyy}/{mm}/{dd}/{uid}.{ext}"

    upload_url = sign_put_url(storage_path, payload.content_type)
    return SignUploadResponse(upload_url=upload_url, storage_path=storage_path)


@app.get("/api/memories")
def list_memories(
    year: Optional[str] = Query(default=None),
    month: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    place_name: Optional[str] = Query(default=None),
):
    if not is_firebase_configured():
        return {"memories": [], "source": "local-fallback"}
    db = get_db()
    docs = db.collection("memories").order_by("memory_date").stream()

    items = []
    for doc in docs:
        data = doc.to_dict() or {}
        m_date = data.get("memory_date", "")
        if date and m_date != date:
            continue
        if month and not m_date.startswith(month):
            continue
        if year and not m_date.startswith(year):
            continue
        if place_name and data.get("place_name") != place_name:
            continue
        items.append(_serialize_memory(doc.id, data))

    return {"memories": items, "source": "firebase"}


@app.post("/api/memories", status_code=status.HTTP_201_CREATED)
def create_memory(
    payload: MemoryCreate,
    user: dict = Depends(verify_couple_user),
):
    db = get_db()
    now_iso = datetime.now(timezone.utc).isoformat()
    doc_ref = db.collection("memories").document()
    data = {
        "memory_date": payload.memory_date,
        "title": payload.title.strip(),
        "location": payload.location.strip() if payload.location else None,
        "place_name": payload.place_name.strip() if payload.place_name else None,
        "caption": payload.caption.strip() if payload.caption else None,
        "storage_path": payload.storage_path,
        "thumb_storage_path": payload.thumb_storage_path or payload.storage_path,
        "is_hero_slide": payload.is_hero_slide,
        "uploaded_by": user.get("uid"),
        "created_at": now_iso,
    }
    doc_ref.set(data)
    return {"memory": _serialize_memory(doc_ref.id, data)}


@app.patch("/api/memories/{memory_id}")
def update_memory(
    memory_id: str,
    payload: MemoryUpdate,
    _user: dict = Depends(verify_couple_user),
):
    db = get_db()
    doc_ref = db.collection("memories").document(memory_id)
    snap = doc_ref.get()
    if not snap.exists:
        raise HTTPException(status_code=404, detail="Memory not found.")

    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields provided.")

    doc_ref.update(updates)
    updated = doc_ref.get().to_dict() or {}
    return {"memory": _serialize_memory(memory_id, updated)}


@app.delete("/api/memories/{memory_id}")
def delete_memory(
    memory_id: str,
    _user: dict = Depends(verify_couple_user),
):
    db = get_db()
    doc_ref = db.collection("memories").document(memory_id)
    snap = doc_ref.get()
    if not snap.exists:
        raise HTTPException(status_code=404, detail="Memory not found.")

    data = snap.to_dict() or {}
    bucket = get_bucket()
    for key in ("storage_path", "thumb_storage_path"):
        path = data.get(key)
        if path:
            blob = bucket.blob(path)
            if blob.exists():
                blob.delete()

    doc_ref.delete()
    return {"deleted": True, "id": memory_id}


@app.get("/api/letters")
def list_letters():
    if not is_firebase_configured():
        return {"letters": [], "source": "local-fallback"}
    db = get_db()
    docs = db.collection("letters").stream()
    letters = []
    for doc in docs:
        d = doc.to_dict() or {}
        letters.append({"id": doc.id, **d})
    letters.sort(
        key=lambda x: (not bool(x.get("is_pinned", False)), x.get("letter_date", "")),
    )
    return {"letters": letters}


@app.post("/api/letters", status_code=status.HTTP_201_CREATED)
def create_letter(
    payload: LetterCreate,
    user: dict = Depends(verify_couple_user),
):
    db = get_db()
    doc_ref = db.collection("letters").document()
    data = {
        "letter_date": payload.letter_date,
        "title": payload.title.strip(),
        "salutation": payload.salutation.strip(),
        "body": payload.body.strip(),
        "signature": payload.signature.strip(),
        "is_pinned": False,
        "created_by": user.get("uid"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    doc_ref.set(data)
    return {"letter": {"id": doc_ref.id, **data}}


@app.get("/api/bucket-list")
def list_bucket_items():
    if not is_firebase_configured():
        return {"items": [], "source": "local-fallback"}
    db = get_db()
    docs = db.collection("bucket_list").stream()
    items = [{"id": doc.id, **(doc.to_dict() or {})} for doc in docs]
    items.sort(key=lambda x: (bool(x.get("is_done", False)), x.get("created_at", "")))
    return {"items": items}


@app.post("/api/bucket-list", status_code=status.HTTP_201_CREATED)
def create_bucket_item(
    payload: BucketItemCreate,
    _user: dict = Depends(verify_couple_user),
):
    db = get_db()
    doc_ref = db.collection("bucket_list").document()
    data = {
        "title": payload.title.strip(),
        "target_place": payload.target_place.strip() if payload.target_place else None,
        "target_date": payload.target_date,
        "is_done": False,
        "completed_memory_id": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    doc_ref.set(data)
    return {"item": {"id": doc_ref.id, **data}}


@app.patch("/api/bucket-list")
def update_bucket_item(
    payload: BucketItemUpdate,
    _user: dict = Depends(verify_couple_user),
):
    db = get_db()
    doc_ref = db.collection("bucket_list").document(payload.id)
    if not doc_ref.get().exists:
        raise HTTPException(status_code=404, detail="Bucket list item not found.")
    doc_ref.update(
        {
            "is_done": payload.is_done,
            "completed_memory_id": payload.completed_memory_id,
        }
    )
    return {"item": {"id": payload.id, **(doc_ref.get().to_dict() or {})}}


def _today_key() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def _prompt_question_for(date_key: str) -> str:
    day_num = int(date_key.replace("-", ""))
    return DAILY_QUESTIONS[day_num % len(DAILY_QUESTIONS)]


@app.get("/api/daily-prompt")
def get_daily_prompt(
    date_key: Optional[str] = Query(default=None),
    user: Optional[dict] = Depends(get_optional_user),
):
    dk = date_key or _today_key()
    if not is_firebase_configured():
        return {
            "date_key": dk,
            "question": _prompt_question_for(dk),
            "my_answer": None,
            "partner_answered": False,
            "partner_answer": None,
            "both_submitted": False,
            "source": "local-fallback",
        }
    db = get_db()

    prompt_doc = db.collection("daily_prompts").document(dk).get()
    question = (
        (prompt_doc.to_dict() or {}).get("question")
        if prompt_doc.exists
        else _prompt_question_for(dk)
    )

    answers = [
        doc.to_dict() or {}
        for doc in db.collection("prompt_answers").where("date_key", "==", dk).stream()
    ]

    requester_uid = user.get("uid") if user else None
    my_answer = None
    partner_answers = []

    for ans in answers:
        if requester_uid and ans.get("uid") == requester_uid:
            my_answer = ans.get("answer")
        else:
            partner_answers.append(ans)

    allowed_uids = _allowed_uids()
    if len(allowed_uids) >= 2:
        submitted_uids = {a.get("uid") for a in answers}
        both_submitted = allowed_uids.issubset(submitted_uids)
    else:
        both_submitted = len(answers) >= 2

    partner_answered = len(partner_answers) > 0
    revealed_partner_answer = (
        partner_answers[0].get("answer")
        if (both_submitted and partner_answered and my_answer is not None)
        else None
    )

    return {
        "date_key": dk,
        "question": question,
        "my_answer": my_answer,
        "partner_answered": partner_answered,
        "partner_answer": revealed_partner_answer,
        "both_submitted": both_submitted,
    }


@app.post("/api/daily-prompt/answer")
def submit_daily_prompt_answer(
    payload: DailyPromptAnswerCreate,
    user: dict = Depends(verify_couple_user),
):
    dk = payload.date_key or _today_key()
    uid = user["uid"]
    db = get_db()

    prompt_ref = db.collection("daily_prompts").document(dk)
    if not prompt_ref.get().exists:
        prompt_ref.set({"date_key": dk, "question": _prompt_question_for(dk)})

    ans_id = f"{dk}_{uid}"
    db.collection("prompt_answers").document(ans_id).set(
        {
            "date_key": dk,
            "uid": uid,
            "answer": payload.answer.strip(),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )

    return get_daily_prompt(date_key=dk, user=user)


@app.get("/api/recaps/{month_key}")
def get_monthly_recap(month_key: str):
    if not is_firebase_configured():
        return {
            "month_key": month_key,
            "photo_count": 0,
            "unique_places": [],
            "highlight_photo": None,
            "reflection": "",
            "updated_at": None,
            "source": "local-fallback",
        }
    db = get_db()
    docs = [
        _serialize_memory(doc.id, doc.to_dict() or {})
        for doc in db.collection("memories").stream()
        if (doc.to_dict() or {}).get("memory_date", "").startswith(month_key)
    ]

    places = sorted({m["place_name"] for m in docs if m.get("place_name")})
    highlight = next((m for m in docs if m.get("is_hero_slide")), docs[0] if docs else None)

    recap_doc = db.collection("monthly_recaps").document(month_key).get()
    recap_data = recap_doc.to_dict() if recap_doc.exists else {}

    return {
        "month_key": month_key,
        "photo_count": len(docs),
        "unique_places": places,
        "highlight_photo": highlight,
        "reflection": recap_data.get("reflection", ""),
        "updated_at": recap_data.get("updated_at"),
    }


@app.patch("/api/recaps/{month_key}")
def update_monthly_recap(
    month_key: str,
    payload: MonthlyRecapUpdate,
    user: dict = Depends(verify_couple_user),
):
    db = get_db()
    now_iso = datetime.now(timezone.utc).isoformat()
    db.collection("monthly_recaps").document(month_key).set(
        {
            "month_key": month_key,
            "reflection": payload.reflection.strip(),
            "updated_by": user.get("uid"),
            "updated_at": now_iso,
        },
        merge=True,
    )
    return get_monthly_recap(month_key)


@app.get("/api/voice-notes")
def list_voice_notes(
    month: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
):
    if not is_firebase_configured():
        return {"voice_notes": [], "source": "local-fallback"}
    db = get_db()
    notes = []
    for doc in db.collection("voice_notes").stream():
        d = doc.to_dict() or {}
        m_date = d.get("memory_date", "")
        if date and m_date != date:
            continue
        if month and not m_date.startswith(month):
            continue
        notes.append(
            {
                "id": doc.id,
                "memory_date": m_date,
                "title": d.get("title", "Voice Note"),
                "storage_path": d.get("storage_path"),
                "audio_url": sign_get_url(d.get("storage_path")) or "",
                "duration_sec": d.get("duration_sec", 0),
                "created_at": str(d.get("created_at", "")),
            }
        )
    notes.sort(key=lambda x: x.get("memory_date", ""))
    return {"voice_notes": notes}


@app.post("/api/voice-notes", status_code=status.HTTP_201_CREATED)
def create_voice_note(
    payload: VoiceNoteCreate,
    user: dict = Depends(verify_couple_user),
):
    db = get_db()
    doc_ref = db.collection("voice_notes").document()
    data = {
        "memory_date": payload.memory_date,
        "title": payload.title.strip(),
        "storage_path": payload.storage_path,
        "duration_sec": payload.duration_sec,
        "created_by": user.get("uid"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    doc_ref.set(data)
    return {
        "voice_note": {
            "id": doc_ref.id,
            **data,
            "audio_url": sign_get_url(payload.storage_path) or "",
        }
    }


ALLOWED_FLOWER_TYPES = {"daisy", "rose", "sunflower", "tulip"}

DEFAULT_BOUQUET_SETTINGS = {
    "stem_count": 12,
    "flower_types": ["daisy"],
    "shade_preset": "lavender-mix",
    "ribbon_accent": "sunshine-yellow",
    "tag_note": "For my Bebbu ♥",
}


@app.get("/api/bouquet")
def get_bouquet_settings():
    if not is_firebase_configured():
        return DEFAULT_BOUQUET_SETTINGS
    try:
        db = get_db()
        doc = db.collection("settings").document("custom_bouquet").get()
        if doc.exists:
            data = doc.to_dict() or {}
            raw_types = data.get("flower_types")
            valid_types = (
                [t for t in raw_types if t in ALLOWED_FLOWER_TYPES]
                if isinstance(raw_types, list)
                else []
            )
            return {
                "stem_count": data.get("stem_count", DEFAULT_BOUQUET_SETTINGS["stem_count"]),
                "flower_types": valid_types or DEFAULT_BOUQUET_SETTINGS["flower_types"],
                "shade_preset": data.get("shade_preset", DEFAULT_BOUQUET_SETTINGS["shade_preset"]),
                "ribbon_accent": data.get("ribbon_accent", DEFAULT_BOUQUET_SETTINGS["ribbon_accent"]),
                "tag_note": data.get("tag_note", DEFAULT_BOUQUET_SETTINGS["tag_note"]),
                "updated_at": data.get("updated_at"),
            }
    except Exception:
        pass
    return DEFAULT_BOUQUET_SETTINGS


@app.patch("/api/bouquet")
def update_bouquet_settings(
    payload: BouquetSettingsUpdate,
    user: dict = Depends(verify_couple_user),
):
    valid_types = list(dict.fromkeys(t for t in payload.flower_types if t in ALLOWED_FLOWER_TYPES))
    if not valid_types:
        raise HTTPException(status_code=400, detail="Select at least one valid flower type.")
    db = get_db()
    now_iso = datetime.now(timezone.utc).isoformat()
    data = {
        "stem_count": payload.stem_count,
        "flower_types": valid_types,
        "shade_preset": payload.shade_preset,
        "ribbon_accent": payload.ribbon_accent,
        "tag_note": payload.tag_note.strip() or "For my Bebbu ♥",
        "updated_by": user.get("uid"),
        "updated_at": now_iso,
    }
    db.collection("settings").document("custom_bouquet").set(data, merge=True)
    return data
