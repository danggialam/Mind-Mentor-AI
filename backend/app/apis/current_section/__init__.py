import openai
import os
from fastapi import APIRouter, HTTPException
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

@router.get("/current_section/{session_id}")
async def get_current_section(session_id: str):
    session_ref = db.collection("chat_sessions").document(session_id)
    session_data = session_ref.get().to_dict()
    
    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found")

    current_section_index = session_data["current_section"]
    topic_id = session_data["topicId"]

    section_query = db.collection("sections").where("topicId", "==", topic_id).order_by("order").limit(1).offset(current_section_index).stream()
    
    section = next(section_query, None)

    if section:
        return current_section_index
    else:
        return {"message": "No more sections available."}