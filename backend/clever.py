import openai
import firebase_admin
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel
from typing import List, Optional
from firebase_admin import credentials, firestore

# Initialize Firebase
cred = credentials.Certificate("path/to/your/firebase/credentials.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

app = FastAPI()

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

# Error Handling
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request, exc):
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation error occurred.", "errors": exc.errors()},
    )

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred.", "message": str(exc)},
    )

# Function to generate sections from OpenAI
def generate_sections_from_openai(topic: str):
    prompt = f"Break down the topic '{topic}' into smaller sections for a learning module. Provide detailed content for each section."
    response = openai.ChatCompletion.create(
        model="gpt-3.5-turbo",
        messages=[{"role": "user", "content": prompt}]
    )
    return response['choices'][0]['message']['content'].split('\n\n')  # Assuming sections are separated by double newlines

# API Endpoints
@app.post("/start_chat/")
async def start_chat(user: User):
    # Initialize the chat session
    session_ref = db.collection("chat_sessions").add({
        "studentId": user.userId,
        "subjectId": user.subjectId,
        "topicId": user.topicId,
        "current_section": 0,  # Start with the first section
        "last_interaction": firestore.SERVER_TIMESTAMP
    })
    
    # Generate sections for the new topic
    generated_sections = generate_sections_from_openai(user.topicId)

    # Store generated sections in Firestore
    for index, content in enumerate(generated_sections):
        db.collection("sections").add({
            "topicId": user.topicId,
            "content": content,
            "order": index
        })

    # Initialize or update progress in the tutor_topic_progress collection
    progress_ref = db.collection("tutor_topic_progress").document(f"{user.userId}_{user.topicId}")
    progress_ref.set({
        "userId": user.userId,
        "topicId": user.topicId,
        "completed_sections": 0,
        "total_sections": len(generated_sections)
    })

    return {"sessionId": session_ref.id}

@app.get("/current_section/{session_id}")
async def get_current_section(session_id: str):
    session_data = db.collection("chat_sessions").document(session_id).get().to_dict()
    current_section_index = session_data["current_section"]
    topic_id = session_data["topicId"]

    section_ref = db.collection("sections").where("topicId", "==", topic_id).order_by("order").limit(1).offset(current_section_index).stream()
    section = next(section_ref, None)

    if section:
        return {"section": section.to_dict(), "index": current_section_index}
    else:
        return {"message": "No more sections available."}

@app.post("/next_section/{session_id}")
async def next_section(session_id: str):
    session_ref = db.collection("chat_sessions").document(session_id)
    session_data = session_ref.get().to_dict()
    current_section_index = session_data["current_section"] + 1
    session_ref.update({"current_section": current_section_index, "last_interaction": firestore.SERVER_TIMESTAMP})

    return {"message": "Moved to the next section."}

@app.post("/handle_response/")
async def handle_response(session_id: str, student_response: str):
    # Store the response in chat messages
    db.collection("chat_messages").add({
        "sessionId": session_id,
        "role": "student",
        "content": student_response
    })
    
    # Generate AI Tutor response based on the student response
    if "recap" in student_response.lower():
        prompt = "Can you give me a quick recap of what we've covered about this topic?"
    elif "examples" in student_response.lower():
        prompt = "Can you provide some practical examples to help me understand better?"
    elif "quiz" in student_response.lower():
        prompt = "Create a short interactive quiz with one question at a time to test my understanding of this topic."
    else:
        prompt = "What would you like to do next?"

    # Call OpenAI API to get the AI Tutor's response
    ai_response = generate_ai_response(prompt)
    
    return {"response": ai_response}

def generate_ai_response(prompt: str):
    response = openai.ChatCompletion.create(
        model="gpt-3.5-turbo",
        messages=[{"role": "user", "content": prompt}]
    )
    return response['choices'][0]['message']['content']

@app.get("/chat_history/{session_id}")
async def get_chat_history(session_id: str):
    messages_ref = db.collection("chat_messages").where("sessionId", "==", session_id).stream()
    messages = [msg.to_dict() for msg in messages_ref]
    return {"chat_history": messages}

@app.get("/summary/{user_id}/{topic_id}")
async def get_summary(user_id: str, topic_id: str):
    progress_ref = db.collection("tutor_topic_progress").document(f"{user_id}_{topic_id}")
    progress_data = progress_ref.get().to_dict() or {"completed_sections": 0, "total_sections": 5}

    summary = f"Yesterday we learnt about business cycles, but still need to finish this topic. " \
              f"Do you want to continue this or do you have a new topic to learn? " \
              f"You have completed {progress_data['completed_sections']} out of {progress_data['total_sections']} sections."

    return {"summary": summary}

@app.post("/complete_section/")
async def complete_section(user_id: str, topic_id: str):
    progress_ref = db.collection("tutor_topic_progress").document(f"{user_id}_{topic_id}")
    progress_data = progress_ref.get().to_dict() or {"completed_sections": 0, "total_sections": 5}

    progress_data["completed_sections"] += 1

    progress_ref.set(progress_data)

    completion_rate = (progress_data["completed_sections"] / progress_data["total_sections"]) * 100
    return {"completion_rate": completion_rate, "message": "Section completed!"}

# Run the application
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
