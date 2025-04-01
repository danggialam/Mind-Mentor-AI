from fastapi import APIRouter, HTTPException, Body, Query, Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import firebase_admin
from firebase_admin import firestore, credentials
from firebase_admin.firestore import FieldFilter
from datetime import datetime

# Create router
router = APIRouter()
data_collection = "items"

# Initialize Firebase if not already initialized
try:
    app = firebase_admin.get_app()
except ValueError:
    # Get the Firebase service account from secrets
    cred = credentials.Certificate("credentials.json")
    firebase_admin.initialize_app(cred)

db = firestore.client()

# Models
class Item(BaseModel):
    id: Optional[str] = None  # Firestore auto-generates IDs
    name: str

# Create an item
@router.post("/items/", response_model=Item)
async def create_item(item: Item):
    try:
        collection_ref = db.collection(data_collection)
        new_data_ref = collection_ref.document()
        new_data_ref.set(item.dict())

        item.id = new_data_ref.id
        return item
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating data: {str(e)}") from e
    

# Read all items
@router.get("/items/", response_model=List[Item])
async def read_items():
    items_ref = db.collection(data_collection).stream()
    items = []
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        items.append(item_data)
    return items

# Read a specific item by ID
@router.get("/items/{item_id}", response_model=Item)
async def read_item(item_id: str):
    item_ref = db.collection(data_collection).document(item_id).get()
    if not item_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    item_data = item_ref.to_dict()
    item_data['id'] = item_ref.id
    return Item(**item_data)

# Update an item
@router.put("/items/{item_id}", response_model=Item)
async def update_item(item_id: str, item: Item):
    item_ref = db.collection(data_collection).document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.update(item.dict(exclude_unset=True))  # Update only the fields that were provided
    updated_item_ref = item_ref.get()
    update_item = updated_item_ref.to_dict()
    update_item['id'] = updated_item_ref.id
    return Item(**update_item)

# Delete an item
@router.delete("/items/{item_id}")
async def delete_item(item_id: str):
    item_ref = db.collection(data_collection).document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.delete()
    return {"message": "Item deleted successfully"}