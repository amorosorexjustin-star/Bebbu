import hashlib
import mimetypes
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from dotenv import load_dotenv

from firebase_client import get_bucket, get_db

load_dotenv(Path(__file__).resolve().parent / ".env")

ROOT_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT_DIR / "public" / "assets"

KNOWN_PLACES = [
    "Arroceros Forest Park, Manila",
    "National Museum of Natural History",
    "Gateway Mall Cubao, Rooftop Garden",
    "KKV, Gateway Mall 2",
    "Korean Photobooth Studio, Cubao",
]


def normalize_place(location: str | None) -> str | None:
    if not location:
        return None
    clean = location.replace("📍", "").strip()
    for place in KNOWN_PLACES:
        if place.lower() in clean.lower():
            return place
    return None


SEED_MEMORIES = [
    {"memory_date": "2023-12-13", "title": "Mr. DIY Stroll", "location": "📍 Mr. DIY Store", "caption": "Mr. DIY stroll memories walking through the store aisles together.", "local_file": "photo4.jpg", "is_hero_slide": False},
    {"memory_date": "2023-12-13", "title": "Mr. DIY Stroll Selfies", "location": "📍 Mr. DIY Store", "caption": "Browsing around and taking cute selfies during our Mr. DIY stroll.", "local_file": "photo5.jpg", "is_hero_slide": False},
    {"memory_date": "2023-12-24", "title": "Happiest Birthday Bebbu!", "location": "📍 Birthday Celebration", "caption": "Her first birthday together with us—a collage of happy faces and warm birthday wishes!", "local_file": "birthday_collage_2023.png", "is_hero_slide": False},
    {"memory_date": "2024-01-01", "title": "New Year Silly Faces", "location": "📍 Home Hangout", "caption": "Welcoming the new year with cute glasses and silly pose selfies!", "local_file": "photo9.jpg", "is_hero_slide": True},
    {"memory_date": "2024-04-06", "title": "Sweet Cuddle Moments", "location": "📍 Cozy Hugs", "caption": "Holding you tight and smiling together—my favorite place in the world.", "local_file": "photo2.jpg", "is_hero_slide": True},
    {"memory_date": "2024-05-13", "title": "Birthday Meetup Date", "location": "📍 Birthday Meetup Date", "caption": "Meeting up on May 13, 2024 to celebrate my birthday together!", "local_file": "photo6.jpg", "is_hero_slide": False},
    {"memory_date": "2024-05-13", "title": "Birthday Celebration Moments", "location": "📍 Birthday Meetup Date", "caption": "Special birthday date filled with smiles, warm moments, and endless love.", "local_file": "photo7.jpg", "is_hero_slide": False},
    {"memory_date": "2024-06-03", "title": "June Outdoor Outing", "location": "📍 Outdoor Stroll", "caption": "Capturing bright summer smiles together.", "local_file": "photo11.jpg", "is_hero_slide": False},
    {"memory_date": "2024-06-03", "title": "Bridge Trail Thumbs Up", "location": "📍 Mountain Bridge Trail", "caption": "Adventure day outdoors walking along the scenic river trail.", "local_file": "photo12.jpg", "is_hero_slide": False},
    {"memory_date": "2024-06-03", "title": "Summer Hangout Memories", "location": "📍 Cozy Hangout", "caption": "Relaxing together during sweet summer moments.", "local_file": "photo15.jpg", "is_hero_slide": False},
    {"memory_date": "2024-09-01", "title": "Red Cushion Lounge Selfies", "location": "📍 Home Cozy Chill", "caption": "Relaxing behind the cozy red cushion with silly tongue out faces!", "local_file": "photo13.jpg", "is_hero_slide": False},
    {"memory_date": "2024-09-01", "title": "Couch Kissy Face Shenanigans", "location": "📍 Home Cozy Chill", "caption": "Group selfie shenanigans with kissy faces and nonstop giggles.", "local_file": "photo14.jpg", "is_hero_slide": False},
    {"memory_date": "2024-09-01", "title": "Cute Pressed Lips Selfie", "location": "📍 Home Cozy Chill", "caption": "Your cute little pressed lips expression that I adore so much!", "local_file": "photo16.jpg", "is_hero_slide": False},
    {"memory_date": "2024-10-01", "title": "1st Anniversary Date Selfie", "location": "📍 Anniversary Dinner Date", "caption": "Capturing our happy smiles together on our special 1st Anniversary date!", "local_file": "anniversary_selfie.jpg", "is_hero_slide": True},
    {"memory_date": "2024-10-01", "title": "Handmade Blue Satin Roses Bouquet", "location": "📍 1st Anniversary Gift", "caption": "A gorgeous bouquet of sparkling blue satin roses given to celebrate our 1st year of love.", "local_file": "anniversary_roses.jpg", "is_hero_slide": True},
    {"memory_date": "2024-10-01", "title": "Evening Stroll Under Fairy Lights", "location": "📍 Night Promenade", "caption": "Walking under warm glowing lights together on our anniversary night.", "local_file": "anniversary_walk.jpg", "is_hero_slide": True},
    {"memory_date": "2024-11-18", "title": "Museum Exhibit Pictures", "location": "📍 Glass Display Gallery", "caption": "Snapping pictures of intricate crafts and glass showcases.", "local_file": "photo17.jpg", "is_hero_slide": False},
    {"memory_date": "2024-12-24", "title": "Birthday Date at Rooftop Garden", "location": "📍 Gateway Mall Cubao, Rooftop Garden", "caption": "Celebrating her special birthday at Gateway Mall Cubao rooftop garden surrounded by greenery!", "local_file": "gateway_rooftop_garden1.jpg", "is_hero_slide": True},
    {"memory_date": "2024-12-24", "title": "Peace Signs & Silly Faces", "location": "📍 Gateway Mall Cubao, Rooftop Garden", "caption": "Throwing peace signs and making cute silly expressions together in the garden.", "local_file": "gateway_rooftop_garden2.jpg", "is_hero_slide": False},
    {"memory_date": "2024-12-24", "title": "Cute Garden Selfie Poses", "location": "📍 Gateway Mall Cubao, Rooftop Garden", "caption": "Sweet chin-resting pose with warm smiles during her birthday celebration date.", "local_file": "gateway_rooftop_garden3.jpg", "is_hero_slide": False},
    {"memory_date": "2024-12-24", "title": "Korean Photobooth Photo Strip (인생네컷)", "location": "📍 Korean Photobooth Studio, Cubao", "caption": "Taking cute photo booth strips with shark headbands, funny glasses, and big heart poses!", "local_file": "gateway_photobooth_2024.jpg", "is_hero_slide": True},
    {"memory_date": "2025-01-14", "title": "White Bow & Museum Strolls", "location": "📍 Art Exhibit", "caption": "Walking beside glass jars filled with history.", "local_file": "photo18.jpg", "is_hero_slide": False},
    {"memory_date": "2025-02-14", "title": "Valentine’s Cuddle Session", "location": "📍 Home Hugs", "caption": "Resting on my chest with the funniest cute scrunchy face!", "local_file": "photo8.jpg", "is_hero_slide": False},
    {"memory_date": "2025-02-14", "title": "Valentine’s Date & Roses", "location": "📍 Valentine’s Date", "caption": "A quick but full of memories date—food, purple roses, chocolates, and endless love!", "local_file": "valentines_date_2025.png", "is_hero_slide": False},
    {"memory_date": "2025-03-22", "title": "Ancient Artifacts Tour", "location": "📍 History Hall", "caption": "Exploring dimly lit ancient sculpture rooms.", "local_file": "photo19.jpg", "is_hero_slide": False},
    {"memory_date": "2025-04-12", "title": "Afternoon Mall Stroll", "location": "📍 Plaza Walk", "caption": "Walking hand in hand through busy mall hallways.", "local_file": "photo1.jpg", "is_hero_slide": True},
    {"memory_date": "2025-05-18", "title": "May Store Walk", "location": "📍 Shopping Aisle", "caption": "Browsing through colorful water bottles and tumblers.", "local_file": "photo5.jpg", "is_hero_slide": False},
    {"memory_date": "2025-07-01", "title": "Artifacts Gallery", "location": "📍 National Museum of Natural History", "caption": "Admiring the natural history exhibits and intricate specimens together.", "local_file": "photo17.jpg", "is_hero_slide": False},
    {"memory_date": "2025-07-01", "title": "Museum Moments", "location": "📍 National Museum of Natural History", "caption": "Walking through the sunlit atrium and gallery halls hand in hand.", "local_file": "photo18.jpg", "is_hero_slide": False},
    {"memory_date": "2025-07-01", "title": "History Hall", "location": "📍 National Museum of Natural History", "caption": "Taking in the classic museum architecture and timeless displays.", "local_file": "photo19.jpg", "is_hero_slide": False},
    {"memory_date": "2025-07-01", "title": "Evening Walk", "location": "📍 National Museum of Natural History", "caption": "Enjoying a cool evening walk together after our museum date.", "local_file": "photo20.jpg", "is_hero_slide": False},
    {"memory_date": "2025-08-09", "title": "Museum Exhibit Photos", "location": "📍 Cultural Display", "caption": "Capturing unique historic artifacts with your phone.", "local_file": "photo17.jpg", "is_hero_slide": False},
    {"memory_date": "2025-09-14", "title": "2 Years Journey", "location": "📍 Mall Walkway", "caption": "Celebrating 24 full months together!", "local_file": "photo3.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Arroceros Forest Park Walkway", "location": "📍 Arroceros Forest Park, Manila", "caption": "Walking along the lush green elevated wooden trail on our late 2nd Anniversary celebration.", "local_file": "arroceros_forest_canopy.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "2nd Anniversary Date at Arroceros", "location": "📍 Arroceros Forest Park, Manila", "caption": "Sitting on the wooden staircase surrounded by peaceful forest trees during our late 2nd anniversary date.", "local_file": "arroceros_stairs_him.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Forest Park Moments", "location": "📍 Arroceros Forest Park, Manila", "caption": "Looking out into the green canopy, enjoying a serene anniversary afternoon together.", "local_file": "arroceros_stairs_her_side.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Candid Forest Park Portrait", "location": "📍 Arroceros Forest Park, Manila", "caption": "A sweet candid moment sitting on the wooden stairs in the heart of Manila’s urban forest.", "local_file": "arroceros_stairs_her_candid.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Warm Anniversary Smile", "location": "📍 Arroceros Forest Park, Manila", "caption": "Your beautiful smile captured on the wooden staircase, celebrating 2 full years of love.", "local_file": "arroceros_stairs_her_smile.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Playful Staircase Tongue-Out Pose", "location": "📍 Arroceros Forest Park, Manila", "caption": "Silly and cute moment on the wooden staircase during our anniversary date!", "local_file": "arroceros_stairs_her_tongue.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Gentle Smile on the Stairs", "location": "📍 Arroceros Forest Park, Manila", "caption": "Your gentle gaze sitting comfortably on the forest park stairs.", "local_file": "arroceros_stairs_her_gentle.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Railing Portrait by the Trees", "location": "📍 Arroceros Forest Park, Manila", "caption": "Leaning on the wooden railing surrounded by beautiful green leaves.", "local_file": "arroceros_railing_her_smile.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Stairway Forest Portrait", "location": "📍 Arroceros Forest Park, Manila", "caption": "Relaxing on the stairs, soaking in the natural peaceful breeze.", "local_file": "arroceros_stairs_her_pose.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Silly Railing Pose", "location": "📍 Arroceros Forest Park, Manila", "caption": "Making cute silly faces by the forest railing that always brighten my day!", "local_file": "arroceros_railing_her_tongue.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "TIESA Tree Tag Sign", "location": "📍 Arroceros Forest Park, Manila", "caption": "A cool tree tag sign hanging in the forest park during our anniversary stroll.", "local_file": "arroceros_tiesa_tree.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Colorful Beauty Sponges Wall", "location": "📍 KKV, Gateway Mall 2", "caption": "Admiring the aesthetic wall filled with colorful pastel beauty blender sponges at KKV!", "local_file": "kkv_sponges_wall.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "Top-Down KKV Mirror Selfie", "location": "📍 KKV, Gateway Mall 2", "caption": "Taking a silly top-down mirror selfie above the snack aisles at KKV Gateway Mall 2.", "local_file": "kkv_topdown_mirror_selfie.jpg", "is_hero_slide": False},
    {"memory_date": "2025-10-05", "title": "KKV Store Mirror Selfie", "location": "📍 KKV, Gateway Mall 2", "caption": "Posing together in front of yellow KKV display frames with plushies and cute outfits!", "local_file": "kkv_store_mirror_selfie.jpg", "is_hero_slide": False},
    {"memory_date": "2025-11-10", "title": "Museum Stroll & Ribbon", "location": "📍 Art Exhibit", "caption": "Capturing your elegance in white ribbon bows.", "local_file": "photo18.jpg", "is_hero_slide": False},
    {"memory_date": "2025-12-24", "title": "Happy 21st Birthday Dra-Este Bebbu!", "location": "📍 21st Birthday Celebration", "caption": "Celebrating her 21st birthday with a beautiful photo collage—campus strolls, sunny smiles, and graduation vibes!", "local_file": "birthday_21st_collage.png", "is_hero_slide": False},
    {"memory_date": "2025-12-24", "title": "Sunset Boat Ride Adventure", "location": "📍 Boat on the Water", "caption": "Peace sign and kissy face on a boat at sunset—wearing a life vest and living the adventure!", "local_file": "boat_lifevest.png", "is_hero_slide": False},
    {"memory_date": "2025-12-25", "title": "Cozy Holiday Selfies", "location": "📍 Home Warmth", "caption": "Taking cute festive selfies with silly expressions.", "local_file": "photo16.jpg", "is_hero_slide": False},
    {"memory_date": "2026-01-01", "title": "New Year Museum Date", "location": "📍 Crimson Gallery", "caption": "Starting the new year with culture, history, and hand-in-hand strolls.", "local_file": "photo20.jpg", "is_hero_slide": False},
    {"memory_date": "2026-02-14", "title": "Sweet Valentine Date", "location": "📍 Red Ribbon Mall", "caption": "Valentine date filled with smiles and sweet cake.", "local_file": "photo1.jpg", "is_hero_slide": False},
    {"memory_date": "2026-03-18", "title": "Ancient Artifacts Tour", "location": "📍 Sculpture Room", "caption": "Admiring historical treasures in dim gallery lights.", "local_file": "photo19.jpg", "is_hero_slide": False},
    {"memory_date": "2026-04-22", "title": "Museum Photo Capture", "location": "📍 Cultural Display Case", "caption": "Taking photos of historical relics and artifacts.", "local_file": "photo17.jpg", "is_hero_slide": False},
    {"memory_date": "2026-05-16", "title": "Sweet Indoor Couple Selfie", "location": "📍 Cozy Hours", "caption": "Glasses, smiles, and leaning on each other.", "local_file": "photo9.jpg", "is_hero_slide": False},
    {"memory_date": "2026-06-24", "title": "Happy 33rd Monthsarry Bebbu!", "location": "📍 Endless Love", "caption": "33 Months of laughter, growth, and unconditional affection. Happy Monthsarry Bebbu!", "local_file": "photo2.jpg", "is_hero_slide": False},
]


def seed() -> None:
    db = get_db()
    bucket = get_bucket()

    image_files = sorted(
        p
        for p in ASSETS_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
    )
    print(f"Found {len(image_files)} image files in {ASSETS_DIR}")

    for img_path in image_files:
        storage_path = f"seed/{img_path.name}"
        blob = bucket.blob(storage_path)
        if not blob.exists():
            mime_type, _ = mimetypes.guess_type(str(img_path))
            blob.upload_from_filename(
                str(img_path), content_type=mime_type or "image/jpeg"
            )
            print(f"Uploaded {img_path.name} -> {storage_path}")

    for idx, entry in enumerate(SEED_MEMORIES):
        source_key = f"{entry['memory_date']}::{entry['local_file']}::{idx}"
        doc_id = hashlib.sha256(source_key.encode("utf-8")).hexdigest()[:24]
        doc_ref = db.collection("memories").document(doc_id)
        if not doc_ref.get().exists:
            storage_path = f"seed/{entry['local_file']}"
            doc_ref.set(
                {
                    "memory_date": entry["memory_date"],
                    "title": entry["title"],
                    "location": entry["location"],
                    "place_name": normalize_place(entry["location"]),
                    "caption": entry["caption"],
                    "storage_path": storage_path,
                    "thumb_storage_path": storage_path,
                    "is_hero_slide": entry["is_hero_slide"],
                    "uploaded_by": "seed",
                    "source_key": source_key,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }
            )
            print(f"Inserted memory: {entry['memory_date']} - {entry['title']}")

    pinned_ref = db.collection("letters").document("pinned-33rd-monthsarry")
    if not pinned_ref.get().exists:
        pinned_body = (
            "Hi Bebbu, I've made this letter while we're on a break, and I just wanted to express my love and "
            "appreciation for you. We may have a lot of fights, and i may have been avoiding you, but I want you "
            "to know that I love you very much and I miss you. I made this website to appreciate you, and our 33rd "
            "Monthsarry, I may not have been great, I may have made you suffer at the Moments. But I hope you know "
            "that it was never my intention to hurt you, and I'm so sorry for everything. I want you to know that "
            "even though We have been fighting, my love for you doesn't change. Fun fact, I'm making this at 3 am "
            "cause I can't sleep, thinking of you.\n\n"
            "Bebbu, I love you. I know I haven't been expressive on how I feel, but trust me, I do love you and I'm "
            "so grateful to have you in my life. I'm not good with words, but I hope you understand how I feel. "
            "I want you to know that you're the most special person in my life, and I can't imagine my life without "
            "you. We may have our differences, and we know how you give me an attitude (I mean always haha), Please "
            "have mercy on me haha.\n\n"
            "Thank you for your patience, your endless affection, and for being my best friend and partner in everything. "
            "Thank you for choosing me, for loving me as I am, and for making every single day sweeter just by being in it.\n\n"
            "Cheers for us to reach 33 months, and a lifetime of love, adventure, and happiness ahead of us."
        )
        pinned_ref.set(
            {
                "letter_date": "2026-06-24",
                "title": "33rd Monthsarry (3 AM)",
                "salutation": "My Dearest Love,",
                "body": pinned_body,
                "signature": "With All My Love ♥",
                "is_pinned": True,
                "created_by": "seed",
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        print("Seeded pinned Entry #1 love letter.")

    print("Firebase seed completed!")


if __name__ == "__main__":
    seed()
