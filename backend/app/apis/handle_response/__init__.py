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

class StudentResponse(BaseModel):
    session_id: str
    student_response: str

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
        print(firestore.SERVER_TIMESTAMP)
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

def generate_ai_response(prompt: str):
    response = client.chat.completions.create(
        model="gpt-3.5-turbo",
        messages=[{"role": "user", "content": prompt}]
    )
    return response.choices[0].message.content

@router.get("/handle_response/detail/{section_id}")
async def get_detail(section_id: str):
     # Query the 'sections' collection for a document with the matching 'id'
    sections_ref = db.collection("sections").document(section_id).get()
    if not sections_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    section_data = sections_ref.to_dict()
    section_content = section_data["content"]
    prompt = f"Please provide more details about {section_content}."

    # Call OpenAI API to get the AI Tutor's response
    ai_response = generate_ai_response(prompt)

    await add_chat_history({
        "sessionId": section_data['sessionId'],
        "role": "student",
        "content": "more detail data of this section"
    })

    await add_chat_history({
        "sessionId": section_data['sessionId'],
        "role": "tutor",
        "content": ai_response
    })
    
    return ai_response


@router.get("/handle_response/example/{section_id}")
async def get_detail(section_id: str):
     # Query the 'sections' collection for a document with the matching 'id'
    sections_ref = db.collection("sections").document(section_id).get()
    if not sections_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    section_data = sections_ref.to_dict()
    section_content = section_data["content"]
    prompt = f"Please provide 1 example about {section_content}."

    # Call OpenAI API to get the AI Tutor's response
    ai_response = generate_ai_response(prompt)

    await add_chat_history({
        "sessionId": section_data['sessionId'],
        "role": "student",
        "content": "Example of this section"
    })

    await add_chat_history({
        "sessionId": section_data['sessionId'],
        "role": "tutor",
        "content": ai_response
    })
    
    return ai_response

@router.get("/handle_response/quiz/{section_id}")
async def get_detail(section_id: str):
     # Query the 'sections' collection for a document with the matching 'id'
    sections_ref = db.collection("sections").document(section_id).get()
    if not sections_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    section_data = sections_ref.to_dict()
    section_content = section_data["content"]
    prompt = f"Please provide 1 quiz about {section_content}."

    # Call OpenAI API to get the AI Tutor's response
    ai_response = generate_ai_response(prompt)

    await add_chat_history({
        "sessionId": section_data['sessionId'],
        "role": "student",
        "content": "Next section"
    })

    await add_chat_history({
        "sessionId": section_data['sessionId'],
        "role": "tutor",
        "content": ai_response
    })
    
    return ai_response

# Function to generate section content from OpenAI
def generate_section_content_from_openai(section_title: str):
    prompt = f"Please show details related to {section_title}. Do not include the title at first, but show content related to the topic. Do not include questions."
    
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

@router.get("/handle_response/next_section/{session_id}")
async def next_section(session_id: str):
    session_ref = db.collection("chat_sessions").document(session_id)
    session_data = session_ref.get().to_dict()

    if not session_data:
        raise HTTPException(status_code=404, detail="Session not found")

    current_section_index = session_data["current_section"] + 1
    session_ref.update({"current_section": current_section_index, "last_interaction": firestore.SERVER_TIMESTAMP})

    topicId = session_data["topicId"]
    order = current_section_index

    items_ref = db.collection("sections").stream()
    
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        if item_data['topicId'] != topicId: continue
        if item_data['order'] != order: continue
        section = item_data
        break

    section_content = generate_section_content_from_openai(section['content'])

    await add_chat_history({
        "sessionId": session_id,
        "role": "student",
        "content": "Next section"
    })

    await add_chat_history({
        "sessionId": session_id,
        "role": "tutor",
        "content": f"{section['content']}/n{section_content}"
    })

    return {
        "status": 1,
        "sessionId": session_id,
        "sectionId": section['id'],
        "content": f"{section['content']}/n{section_content}"
    }