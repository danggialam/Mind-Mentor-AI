from fastapi import APIRouter, HTTPException, Body, Query, Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import firebase_admin
from firebase_admin import firestore, credentials
from firebase_admin.firestore import FieldFilter
import json
import os
import traceback
import uuid
import dotenv
import openai
from datetime import datetime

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
class DataModel(BaseModel):
    id: Optional[str] = None  # Firestore auto-generates IDs
    studentId: str
    subjectId: str
    topicId: str
    current_section: int
    last_interaction: Optional[datetime]

class User(BaseModel):
    userId: str
    grade: str
    subjectId: str
    topicId: str

class Add_history(BaseModel):
    sessionId: str
    role: str
    content: str

class ChatMessage(BaseModel):
    id: Optional[str] = None
    sessionId: str
    role: str
    content: str
    order: int

async def add_chat_history(item: Add_history):
    # add chat_history
    try:
        print("################")
        print("correct entered!")
        print("################")

        # add chat_history
        db.collection("chat_messages").add({
            "sessionId": item['sessionId'],
            "role": item['role'],
            "content": item['content'],
            "createdAt": firestore.SERVER_TIMESTAMP
        })

        return "Create correctly chat_history!"
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating history: {str(e)}")


# Function to generate summary from OpenAI
def generate_summary_from_openai(topic: str):
    prompt = f"I want to learn about {topic}. Please give me a simple summary."
    
    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": prompt}
        ]
    )
    # # Convert response to dictionary
    response_dict = response.model_dump()
    return response_dict['choices'][0]['message']['content'].split('\n\n')  # Assuming sections are separated by double newlines

# Function to generate sections from OpenAI
def generate_sections_from_openai(topic: str):
    prompt = f"Break down the topic '{topic}' into smaller sections for a learning module. Provide detailed content for each section."
    
    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": prompt}
        ]
    )
    # Convert response to dictionary
    response_dict = response.model_dump()
    return response_dict['choices'][0]['message']['content'].split('\n\n')  # Assuming sections are separated by double newlines

# Create an item
@router.post("/chat_sessions/")
async def create_item(user: User):
    # Initialize the chat session
    session_ref = db.collection("chat_sessions").add({
        "studentId": user.userId,
        "subjectId": user.subjectId,
        "topicId": user.topicId,
        "current_section": 0,  # Start with the first section
        "last_interaction": firestore.SERVER_TIMESTAMP
    })

    # Get topic content
    topic_content = db.collection("topics").document(user.topicId).get().to_dict()

    # Generate sections for the new topic
    generated_summary = generate_summary_from_openai(topic_content)
    
    # Generate sections for the new topic
    generated_sections = generate_sections_from_openai(topic_content)

    # Store generated sections in Firestore
    sections_num = len(generated_sections) - 2
    for index, content in enumerate(generated_sections):
        if index == 0: continue
        if index == sections_num + 1: continue

        db.collection("sections").add({
            "topicId": user.topicId,
            "content": content,
            "order": index,
            "sessionId": session_ref[1].id
        })

    await add_chat_history({
        "sessionId": session_ref[1].id,
        "role": "tutor",
        "content": generated_summary[0]
    })

    # Initialize or update progress in the tutor_topic_progress collection
    progress_ref = db.collection("tutor_topic_progress").document(f"{user.userId}_{user.topicId}")
    progress_ref.set({
        "userId": user.userId,
        "topicId": user.topicId,
        "completed_sections": 0,
        "total_sections": sections_num
    })

    session_ref = db.collection("chat_sessions").document(session_ref[1].id).get()
    if not session_ref.exists:
        raise HTTPException(status_code=404, detail="session not found")
    session_data = session_ref.to_dict()
    session_data['id'] = session_ref.id

    # get subject data using subject_id
    subject_ref = db.collection("subjects").document(session_data['subjectId']).get()
    if not subject_ref.exists:
        raise HTTPException(status_code=404, detail="subject not found")
    subject_data = subject_ref.to_dict()

    # get topic data using topic_id
    topic_ref = db.collection("topics").document(session_data['topicId']).get()
    if not topic_ref.exists:
        raise HTTPException(status_code=404, detail="topic not found")
    topic_data = topic_ref.to_dict()

    return {
        "sessionId": session_data['id'],
        "subjectName": subject_data['name'],
        "topicName": topic_data['name'],
        "createAt": session_data['last_interaction'],
        "summary": generated_summary[0]
    }

# Read all items
@router.get("/chat_sessions/")
async def read_items():
    items_ref = db.collection("chat_sessions").stream()
    items = []
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        items.append(item_data)
    return items

# Read a specific item by ID
@router.get("/chat_sessions/{item_id}")
async def read_item(item_id: str):
    item_ref = db.collection("chat_sessions").document(item_id).get()
    if not item_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    item_data = item_ref.to_dict()
    item_data['id'] = item_ref.id
    return item_data

# Read a specific item by userId
@router.get("/chat_sessions/user/{user_id}")
async def get_session_by_user_id(user_id: str):
    # Query the Firestore collection for a document where 'studentId' matches the given 'user_id'
    query = db.collection("chat_sessions").where("studentId", "==", user_id)
    results = query.stream()

    sessions = []
    for doc in results:
        session_data = doc.to_dict()
        session_data["id"] = doc.id  # Include the document ID in the response
        # get subject data using subject_id
        subject_ref = db.collection("subjects").document(session_data['subjectId']).get()
        if not subject_ref.exists:
            raise HTTPException(status_code=404, detail="subject not found")
        subject_data = subject_ref.to_dict()
        
        # get topic data using topic_id
        topic_ref = db.collection("topics").document(session_data['topicId']).get()
        if not topic_ref.exists:
            raise HTTPException(status_code=404, detail="topic not found")
        topic_data = topic_ref.to_dict()
        
        session_data['subjectName'] = subject_data['name']
        session_data['topicName'] = topic_data['name']
        sessions.append(session_data)


    return {"sessions": sessions}

# Update an item
@router.put("/chat_sessions/{item_id}")
async def update_item(item_id: str, item):
    item_ref = db.collection("chat_sessions").document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.update(item.dict(exclude_unset=True))  # Update only the fields that were provided
    updated_item_ref = item_ref.get()
    update_item = updated_item_ref.to_dict()
    update_item['id'] = updated_item_ref.id
    return {update_item}

# Delete an item
@router.delete("/chat_sessions/{item_id}")
async def delete_item(item_id: str):
    item_ref = db.collection("chat_sessions").document(item_id)
    session_ref = db.collection("chat_sessions").document(item_id).get()
    session_data = session_ref.to_dict()
    session_data['id'] = session_ref.id
    
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.delete()

    topicId = session_data['topicId']

    # Stream all documents from the "sections" collection
    items_ref = db.collection("sections").stream()

    # Iterate through documents and delete those with matching topicId
    for doc in items_ref:
        item_data = doc.to_dict()
        if item_data.get('topicId') == topicId:
            db.collection("sections").document(doc.id).delete()
            print(f"Deleted section: {doc.id}")

    messages_ref = db.collection("chat_messages").where("sessionId", "==", item_id).stream()
    
    for msg in messages_ref:
        msg_data = msg.to_dict()
        msg_data['id'] = msg.id  # Add document ID
        db.collection("chat_messages").document(msg.id).delete()
        print(f"Deleted chat_history: {msg.id}")

    return {"message": "Item deleted successfully"}