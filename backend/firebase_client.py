import json
import os
from datetime import timedelta
from typing import Optional

import firebase_admin
from dotenv import load_dotenv
from fastapi import Header, HTTPException, status
from firebase_admin import auth, credentials, firestore, storage

load_dotenv()

_app_initialized = False


def init_firebase() -> None:
    global _app_initialized
    if _app_initialized or firebase_admin._apps:
        _app_initialized = True
        return

    sa_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
    bucket_name = os.getenv("FIREBASE_STORAGE_BUCKET", "").strip() or None

    if sa_json:
        cred_dict = json.loads(sa_json)
        cred = credentials.Certificate(cred_dict)
    elif cred_path and os.path.exists(cred_path):
        cred = credentials.Certificate(cred_path)
    else:
        cred = credentials.ApplicationDefault()

    options = {"storageBucket": bucket_name} if bucket_name else {}
    firebase_admin.initialize_app(cred, options)
    _app_initialized = True


def get_db():
    init_firebase()
    return firestore.client()


def get_bucket():
    init_firebase()
    return storage.bucket()


def sign_get_url(storage_path: Optional[str], minutes: int = 30) -> Optional[str]:
    if not storage_path:
        return None
    bucket = get_bucket()
    blob = bucket.blob(storage_path)
    return blob.generate_signed_url(
        version="v4",
        expiration=timedelta(minutes=minutes),
        method="GET",
    )


def sign_put_url(
    storage_path: str, content_type: str, minutes: int = 15
) -> str:
    bucket = get_bucket()
    blob = bucket.blob(storage_path)
    return blob.generate_signed_url(
        version="v4",
        expiration=timedelta(minutes=minutes),
        method="PUT",
        content_type=content_type,
    )


def _allowed_uids() -> set[str]:
    raw = os.getenv("ALLOWED_COUPLE_UIDS", "")
    return {x.strip() for x in raw.split(",") if x.strip()}


def _allowed_emails() -> set[str]:
    raw = os.getenv("ALLOWED_COUPLE_EMAILS", "")
    return {x.strip().lower() for x in raw.split(",") if x.strip()}


def _decode_token(authorization: Optional[str]) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization Bearer token.",
        )
    token = authorization.split(" ", 1)[1].strip()
    init_firebase()
    try:
        return auth.verify_id_token(token)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid Firebase ID token: {exc}",
        ) from exc


def verify_couple_user(
    authorization: Optional[str] = Header(default=None),
) -> dict:
    decoded = _decode_token(authorization)
    uid = decoded.get("uid", "")
    email = (decoded.get("email") or "").lower()

    allowed_uids = _allowed_uids()
    allowed_emails = _allowed_emails()

    if allowed_uids or allowed_emails:
        if uid not in allowed_uids and email not in allowed_emails:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is not authorized for this couple workspace.",
            )

    return decoded


def get_optional_user(
    authorization: Optional[str] = Header(default=None),
) -> Optional[dict]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        return _decode_token(authorization)
    except HTTPException:
        return None
