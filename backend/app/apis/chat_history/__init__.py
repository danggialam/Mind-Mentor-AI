import openai
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional
import firebase_admin
from firebase_admin import firestore, credentials
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

# Create router
router = APIRouter()

# Initialize Firebase if not already initialized
try:
    app = firebase_admin.get_app()
except ValueError:
    # Get the Firebase service account from secrets
    cred = credentials.Certificate("credentials.json")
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
    id: Optional[str] = None
    sessionId: str
    role: str
    content: str
    createdAt: Optional[datetime]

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

@router.post("/chat_history")
async def create_chat_history(item: ChatMessage):
    try:
        collection_ref = db.collection("chat_messages")
        new_data_ref = collection_ref.document()
        new_data_ref.set(item.dict())

        item.id = new_data_ref.id
        return item
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating item: {str(e)}")

# Read all history
@router.get("/chat_history/")
async def get_all_chat_history():
    items_ref = db.collection("chat_messages").stream()
    items = []
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        items.append(item_data)
    return items

# Read a specific item by ID
@router.get("/chat_history/{item_id}")
async def read_item(item_id: str):
    item_ref = db.collection("chat_messages").document(item_id).get()
    if not item_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    item_data = item_ref.to_dict()
    item_data['id'] = item_ref.id
    return item_data

# Read some histories using session_id
@router.get("/chat_history/session/{sessionId}")
async def get_chat_history(sessionId: str):
    messages_ref = db.collection("chat_messages").where("sessionId", "==", sessionId).stream()
    messages = []
    for msg in messages_ref:
        msg_data = msg.to_dict()
        msg_data['id'] = msg.id  # Add document ID
        real_data = {
            "user": msg_data['role'],
            "content": msg_data['content'],
            "time": msg_data['createdAt']
        }
        messages.append(real_data)  # Convert to Pydantic model
        # messages.append(msg_data)
    return messages

# Update an chat_history
@router.put("/chat_history/{item_id}", response_model=ChatMessage)
async def update_item(item_id: str, item: ChatMessage):
    messages_ref = db.collection("chat_messages").document(item_id)
    if not messages_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    messages_ref.update(item.dict(exclude_unset=True))  # Update only the fields that were provided
    updated_item_ref = messages_ref.get()
    update_item = updated_item_ref.to_dict()
    update_item['id'] = updated_item_ref.id
    return ChatMessage(**update_item)

# Delete an chat_history using item_id
@router.delete("/chat_history/{item_id}")
async def delete_item(item_id: str):
    messages_ref = db.collection("chat_messages").document(item_id)
    if not messages_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    messages_ref.delete()
    return {"message": "Item deleted successfully"}

# Delete some chat_history using session_id
@router.delete("/chat_history/session/{sessionId}")
async def delete_item_some_session_id(sessionId: str):
    messages_ref = db.collection("chat_messages").where("sessionId", "==", sessionId).stream()
    
    deleted_count = 0
    for doc in messages_ref:
        doc.reference.delete()
        deleted_count += 1

    return {"message": f"Deleted {deleted_count} chat history records with sessionId: {sessionId}"}
