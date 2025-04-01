import openai
import os
from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional
import firebase_admin
from firebase_admin import firestore, credentials
from dotenv import load_dotenv

load_dotenv()

# Create router
router = APIRouter()

# Initialize Firebase if not already initialized
try:
    app = firebase_admin.get_app()
except ValueError:
    # Get the Firebase service account from secrets
    cred = credentials.Certificate("credentials.json")
    print(cred)
    firebase_admin.initialize_app(cred)

# Create Firestore client
db = firestore.client()

api_key = os.getenv("OPEN_API_KEY")
client = openai.OpenAI(api_key=api_key)

# Models
class User(BaseModel):
    userId: str
    grade: str
    subjectId: str
    topicId: str

class ChatMessage(BaseModel):
    sessionId: str
    role: str
    content: str
    section: Optional[str] = None

class Section(BaseModel):
    id: str
    topicId: str
    content: str
    order: int

class Progress(BaseModel):
    userId: str
    topicId: str
    completed_sections: int
    total_sections: int

class CompleteSectionRequest(BaseModel):
    user_id: str
    topic_id: str

@router.post("/complete_section/")
async def complete_section(request: CompleteSectionRequest):
    progress_ref = db.collection("tutor_topic_progress").document(f"{request.user_id}_{request.topic_id}")
    progress_data = progress_ref.get().to_dict() or {"completed_sections": 0, "total_sections": 5}

    progress_data["completed_sections"] += 1

    progress_ref.set(progress_data)

    completion_rate = (progress_data["completed_sections"] / progress_data["total_sections"]) * 100
    return {"completion_rate": completion_rate, "message": "Section completed!"}