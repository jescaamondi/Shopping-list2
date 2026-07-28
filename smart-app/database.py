# database.py (Inside smart-app folder)
import sqlite3
from datetime import datetime, timedelta

DB_FILE = "smartlist.db"

def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Existing Table: Household Items Tracker
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS household_items (
            id TEXT PRIMARY KEY,
            item_name TEXT UNIQUE,
            aisle_category TEXT,
            unit TEXT,
            estimated_lifespan_days INTEGER
        )
    """)

    # 2. Existing Table: Purchase logs
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS purchase_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            item_name TEXT,
            purchase_date TEXT,
            qty REAL
        )
    """)

    # 3. NEW Table: Meals Database
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meals (
            id TEXT PRIMARY KEY,
            name TEXT UNIQUE
        )
    """)

    # 4. NEW Table: Recipe Ingredients Mapping
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS recipe_ingredients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            meal_id TEXT,
            name TEXT,
            qty REAL,
            unit TEXT,
            aisle TEXT,
            FOREIGN KEY(meal_id) REFERENCES meals(id)
        )
    """)

    conn.commit()

    # Seed core historical household elements if empty
    cursor.execute("SELECT COUNT(*) FROM household_items")
    if cursor.fetchone()[0] == 0:
        cursor.executemany("""
            INSERT INTO household_items (id, item_name, aisle_category, unit, estimated_lifespan_days)
            VALUES (?, ?, ?, ?, ?)
        """, [
            ("1", "Toilet Paper Pack", "Paper Goods", "rolls", 14),
            ("2", "Laundry Detergent", "Cleaning Supplies", "bottle", 30),
            ("3", "Dish Soap", "Cleaning Supplies", "bottle", 21)
        ])
        cursor.executemany("""
            INSERT INTO purchase_history (item_name, purchase_date, qty)
            VALUES (?, ?, ?)
        """, [
            ("Laundry Detergent", (datetime.now() - timedelta(days=30)).isoformat(), 1),
            ("Toilet Paper Pack", (datetime.now() - timedelta(days=5)).isoformat(), 1)
        ])

    # Seed the recipe calculations data directly from your prototype!
    cursor.execute("SELECT COUNT(*) FROM meals")
    if cursor.fetchone()[0] == 0:
        # Seed recipes
        cursor.executemany("INSERT INTO meals (id, name) VALUES (?, ?)", [
            ("tacos", "Beef Tacos"),
            ("pasta", "Tomato Basil Pasta"),
            ("stirfry", "Chicken Stir Fry")
        ])
        
        # Seed matching recipe ingredients profile values
        cursor.executemany("""
            INSERT INTO recipe_ingredients (meal_id, name, qty, unit, aisle)
            VALUES (?, ?, ?, ?, ?)
        """, [
            ("tacos", "Ground Beef", 150, "g", "Meat Aisle"),
            ("tacos", "Tortillas", 3, "pcs", "Bakery Aisle"),
            ("tacos", "Tomatoes", 1, "pcs", "Produce Aisle"),
            ("tacos", "Cheddar Cheese", 50, "g", "Dairy Aisle"),
            
            ("pasta", "Spaghetti", 100, "g", "Pantry Aisle"),
            ("pasta", "Tomatoes", 2, "pcs", "Produce Aisle"),
            ("pasta", "Garlic", 0.2, "bulb", "Produce Aisle"),
            
            ("stirfry", "Chicken Breast", 120, "g", "Meat Aisle"),
            ("stirfry", "Broccoli", 0.3, "head", "Produce Aisle"),
            ("stirfry", "Garlic", 0.2, "bulb", "Produce Aisle"),
            ("stirfry", "Soy Sauce", 0.1, "bottle", "Pantry Aisle")
        ])
    
    conn.commit()
    conn.close()

init_db()
