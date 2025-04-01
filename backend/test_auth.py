import os
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
import firebase_admin
from firebase_admin import credentials, firestore, auth

# Initialize Firebase Admin SDK
cred = credentials.Certificate("credentials.json")  # Replace with your path
firebase_admin.initialize_app(cred)

app = FastAPI()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# Firestore client
db = firestore.client()

# Pydantic models
class UserCreate(BaseModel):
    email: EmailStr
    displayName: str
    grade: str
    password: str
    subjects: List[str]
    role: Optional[str] = "student"  # "student" or "admin"

class User(BaseModel):
    email: EmailStr
    displayName: str
    grade: str
    subjects: List[str]
    role: str
    createdAt: datetime
    updatedAt: datetime

class UserInDB(User):
    password: str  # This should not be exposed in response

# Utility functions
def get_user_from_token(token: str):
    try:
        decoded_token = auth.verify_id_token(token)
        return decoded_token
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

@app.post("/signup/", response_model=User)
async def signup(user: UserCreate):
    # Create a user in Firebase Authentication
    try:
        user_record = auth.create_user(
            email=user.email,
            password=user.password,
            display_name=user.displayName
        )

        # Store user information in Firestore
        user_data = {
            "email": user.email,
            "displayName": user.displayName,
            "grade": user.grade,
            "subjects": user.subjects,
            "role": user.role,
            "createdAt": datetime.utcnow(),
            "updatedAt": datetime.utcnow(),
        }
        db.collection("users").document(user_record.uid).set(user_data)

        return User(**user_data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/login/")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    # Authenticate user
    try:
        user_record = auth.get_user_by_email(form_data.username)
        
        # Check if the password matches (using your own method)
        # Note: Firebase does not allow you to validate passwords; this is just for demonstration.
        if form_data.password:  # Implement actual password verification
            token = auth.create_custom_token(user_record.uid)
            return {"access_token": token, "token_type": "bearer"}
        
        raise HTTPException(status_code=401, detail="Invalid credentials")
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid credentials")

@app.get("/logout/")
async def logout(token: str = Depends(oauth2_scheme)):
    # In practice, you would handle token invalidation here if required
    return {"msg": "Logged out"}

@app.get("/current-user/", response_model=User)
async def get_current_user(token: str = Depends(oauth2_scheme)):
    decoded_user = get_user_from_token(token)
    user_id = decoded_user['uid']
    
    # Fetch user data from Firestore
    user_ref = db.collection("users").document(user_id)
    user_data = user_ref.get()
    
    if user_data.exists:
        user_info = user_data.to_dict()
        return User(**user_info)
    else:
        raise HTTPException(status_code=404, detail="User not found")

# Run the application
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)