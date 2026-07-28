# main.py (Inside smart-app folder)
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import List
import os
import sys

# Forces python to find database.py in the same folder space
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import get_db_connection

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data verification structures for incoming requests
class PurchasedItem(BaseModel):
    name: str
    qty: float

class PurchaseLogRequest(BaseModel):
    items: List[PurchasedItem]

@app.get("/")
def home():
    return {"message": "SmartList SQLite Predictive API is Running!"}

@app.get("/api/recipes")
def get_all_recipes():
    """Fetches full recipe profiles and ingredients from SQLite."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM meals")
    meals = cursor.fetchall()
    
    output = []
    for m in meals:
        cursor.execute("SELECT name, qty, unit, aisle FROM recipe_ingredients WHERE meal_id = ?", (m["id"],))
        ingredients = cursor.fetchall()
        output.append({
            "id": m["id"],
            "name": m["name"],
            "ingredients": [dict(i) for i in ingredients]
        })
        
    conn.close()
    return output

@app.get("/api/predictive-draft")
def get_predictive_draft():
    """Fetches inventory items from SQLite and dynamically calculates restock drafts."""
    restock_draft = []
    today = datetime.now()
    max_prediction_window = today + timedelta(days=30)

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM household_items")
    household_items = cursor.fetchall()

    for item in household_items:
        item_name = item["item_name"]
        cursor.execute("SELECT purchase_date FROM purchase_history WHERE item_name = ? ORDER BY purchase_date DESC LIMIT 1", (item_name,))
        history_record = cursor.fetchone()

        if not history_record:
            restock_draft.append({
                "id": item["id"],
                "item_name": item_name,
                "aisle_category": item["aisle_category"],
                "unit": item["unit"],
                "reason": "Never purchased before"
            })
            continue

        latest_purchase_date = datetime.fromisoformat(history_record["purchase_date"])
        days_span = item["estimated_lifespan_days"]
        predicted_empty_date = latest_purchase_date + timedelta(days=days_span)

        if today <= predicted_empty_date <= max_prediction_window:
            restock_draft.append({
                "id": item["id"],
                "item_name": item_name,
                "aisle_category": item["aisle_category"],
                "unit": item["unit"],
                "reason": f"Expected depletion in {days_span} days based on usage rates"
            })

    conn.close()
    return restock_draft

@app.post("/api/log-purchase")
def log_completed_purchase(request: PurchaseLogRequest):
    """Saves completed shopping list items into permanent SQLite tracking history."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    today_str = datetime.now().isoformat()
    
    for item in request.items:
        cursor.execute("""
            INSERT INTO purchase_history (item_name, purchase_date, qty)
            VALUES (?, ?, ?)
        """, (item.name, today_str, item.qty))
        
    conn.commit()
    conn.close()
    return {"status": "success", "message": "Successfully logged items to history!"}
