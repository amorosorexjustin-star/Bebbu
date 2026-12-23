from typing import Optional
from pydantic import BaseModel, Field


class SignUploadRequest(BaseModel):
    kind: str = Field(..., pattern="^(display|thumb|voice)$")
    memory_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    content_type: str
    ext: str = Field(..., max_length=10)


class SignUploadResponse(BaseModel):
    upload_url: str
    storage_path: str


class MemoryCreate(BaseModel):
    memory_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    title: str = Field(..., min_length=1, max_length=200)
    location: Optional[str] = None
    place_name: Optional[str] = None
    caption: Optional[str] = None
    storage_path: str
    thumb_storage_path: Optional[str] = None
    is_hero_slide: bool = False


class MemoryUpdate(BaseModel):
    memory_date: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    location: Optional[str] = None
    place_name: Optional[str] = None
    caption: Optional[str] = None
    is_hero_slide: Optional[bool] = None


class LetterCreate(BaseModel):
    letter_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    title: str = Field(..., min_length=1, max_length=200)
    salutation: str = "My Dearest Love,"
    body: str = Field(..., min_length=1)
    signature: str = "With All My Love ♥"


class BucketItemCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    target_place: Optional[str] = None
    target_date: Optional[str] = None


class BucketItemUpdate(BaseModel):
    id: str
    is_done: bool
    completed_memory_id: Optional[str] = None


class DailyPromptAnswerCreate(BaseModel):
    date_key: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    answer: str = Field(..., min_length=1, max_length=1500)


class MonthlyRecapUpdate(BaseModel):
    reflection: str = Field(..., max_length=500)


class VoiceNoteCreate(BaseModel):
    memory_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    title: str = Field(..., min_length=1, max_length=200)
    storage_path: str
    duration_sec: float = 0.0


class BouquetSettingsUpdate(BaseModel):
    stem_count: int = Field(default=12, ge=7, le=15)
    flower_types: list[str] = Field(default_factory=lambda: ["daisy"], min_length=1, max_length=4)
    shade_preset: str = Field(
        default="lavender-mix",
        pattern="^(soft-lilac|pastel-orchid|lavender-mix|natural-bloom)$",
    )
    ribbon_accent: str = Field(
        default="sunshine-yellow",
        pattern="^(sunshine-yellow|lilac-satin|pearl-cream)$",
    )
    tag_note: str = Field(default="For my Bebbu ♥", max_length=40)
