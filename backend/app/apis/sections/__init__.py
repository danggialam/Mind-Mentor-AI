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

# Models
class DataModel(BaseModel):
    id: Optional[str] = None  # Firestore auto-generates IDs
    topicId: str
    content: str
    order: int

@router.post("/sections/")
async def create_section(section_data: dict):
    try:
        # Add a new document without specifying an ID (Firestore auto-generates one)
        doc_ref = db.collection("sections").document()  
        doc_ref.set(section_data)  # Set the document data
        
        return {
            "message": "Section created successfully",
            "id": doc_ref.id  # Get the correct document ID
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Read all items
@router.get("/sections/")
async def read_items():
    items_ref = db.collection("sections").stream()
    items = []
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        items.append(item_data)
    return items

# Read a specific item by ID
@router.get("/sections/{item_id}", response_model=DataModel)
async def read_item(item_id: str):
    item_ref = db.collection("sections").document(item_id).get()
    if not item_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    item_data = item_ref.to_dict()
    item_data['id'] = item_ref.id
    return DataModel(**item_data)

# Read a specific item by topicId
@router.get("/sections/topicId/{topic_id}")
async def get_sections_by_topic_id(topic_id: str):
    items_ref = db.collection("sections").stream()
    items = []
    
    # Collect all items from the Firestore collection
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        items.append(item_data)
    
    results = []
    
    # Iterate through items and check for 'topicId'
    for item in items:
        # Ensure 'topicId' exists in the item
        if "topicId" in item and item["topicId"] == topic_id:
            results.append(item)
    
    if results:
        return {"message": "Sections found successfully", "sections": results}
    else:
        raise HTTPException(status_code=404, detail="No sections found for this topicId")

# Update an item
@router.put("/sections/{item_id}", response_model=DataModel)
async def update_item(item_id: str, item: DataModel):
    item_ref = db.collection("sections").document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.update(item.dict(exclude_unset=True))  # Update only the fields that were provided
    updated_item_ref = item_ref.get()
    update_item = updated_item_ref.to_dict()
    update_item['id'] = updated_item_ref.id
    return DataModel(**update_item)

# Delete an item
@router.delete("/sections/{item_id}")
async def delete_item(item_id: str):
    item_ref = db.collection("sections").document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.delete()
    return {"message": "Item deleted successfully"}