import firebase_admin
from firebase_admin import credentials, firestore
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional

# Initialize Firebase
cred = credentials.Certificate("dev_cred.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

app = FastAPI()

# Models
class Item(BaseModel):
    id: Optional[str] = None  # Firestore auto-generates IDs
    name: str

# Create an item
@app.post("/items/", response_model=Item)
async def create_item(item: Item):
    try:
        collection_ref = db.collection("items")
        new_data_ref = collection_ref.document()
        new_data_ref.set(item.dict())

        item.id = new_data_ref.id
        return item
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating item: {str(e)}") from e
    

# Read all items
@app.get("/items/", response_model=List[Item])
async def read_items():
    items_ref = db.collection("items").stream()
    items = []
    for doc in items_ref:
        item_data = doc.to_dict()
        item_data['id'] = doc.id
        items.append(item_data)
    return items

# Read a specific item by ID
@app.get("/items/{item_id}", response_model=Item)
async def read_item(item_id: str):
    item_ref = db.collection("items").document(item_id).get()
    if not item_ref.exists:
        raise HTTPException(status_code=404, detail="Item not found")
    item_data = item_ref.to_dict()
    item_data['id'] = item_ref.id
    return Item(**item_data)

# Update an item
@app.put("/items/{item_id}", response_model=Item)
async def update_item(item_id: str, item: Item):
    item_ref = db.collection("items").document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.update(item.dict(exclude_unset=True))  # Update only the fields that were provided
    updated_item_ref = item_ref.get()
    update_item = updated_item_ref.to_dict()
    update_item['id'] = updated_item_ref.id
    return Item(**update_item)

# Delete an item
@app.delete("/items/{item_id}")
async def delete_item(item_id: str):
    item_ref = db.collection("items").document(item_id)
    if not item_ref.get().exists:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item_ref.delete()
    return {"message": "Item deleted successfully"}

# Run the application
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)