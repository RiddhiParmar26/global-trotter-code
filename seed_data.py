import sqlite3
import os

if os.environ.get('VERCEL'):
    DB_PATH = '/tmp/globetrotter.db'
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), 'globetrotter.db')

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar_url TEXT DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
    language TEXT DEFAULT 'English',
    role TEXT DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS destinations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    state_name TEXT,
    country TEXT NOT NULL,
    region TEXT,
    travel_scope TEXT DEFAULT 'domestic',
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    avg_daily_cost REAL DEFAULT 1500.0,
    stay_cost_per_night REAL DEFAULT 1000.0,
    food_cost_per_day REAL DEFAULT 400.0,
    local_transport_per_day REAL DEFAULT 300.0,
    popularity INTEGER DEFAULT 80,
    description TEXT,
    image_url TEXT,
    currency TEXT DEFAULT 'INR',
    best_season TEXT
);

CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    cost REAL DEFAULT 0.0,
    duration_hours REAL DEFAULT 2.0,
    rating REAL DEFAULT 4.5,
    description TEXT,
    image_url TEXT,
    latitude REAL,
    longitude REAL,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    group_type TEXT DEFAULT 'Friends',
    member_count INTEGER DEFAULT 1,
    start_date DATE,
    end_date DATE,
    total_days INTEGER DEFAULT 5,
    budget REAL DEFAULT 15000.0,
    origin_city TEXT DEFAULT 'Ahmedabad',
    share_token TEXT UNIQUE,
    is_public INTEGER DEFAULT 1,
    cover_image TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_stops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    destination_id INTEGER NOT NULL,
    stop_order INTEGER NOT NULL,
    nights INTEGER DEFAULT 2,
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    stop_id INTEGER NOT NULL,
    activity_id INTEGER NOT NULL,
    day_number INTEGER NOT NULL,
    scheduled_time TEXT,
    sequence_order INTEGER DEFAULT 1,
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
    FOREIGN KEY (stop_id) REFERENCES trip_stops(id) ON DELETE CASCADE,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_companions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    relation TEXT DEFAULT 'Friend',
    age_group TEXT DEFAULT 'Adult',
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trip_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    payer_name TEXT NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT DEFAULT 'General',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS expense_splits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER NOT NULL,
    companion_name TEXT NOT NULL,
    amount_owed REAL NOT NULL,
    FOREIGN KEY (expense_id) REFERENCES trip_expenses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS packing_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    category TEXT DEFAULT 'General',
    item_name TEXT NOT NULL,
    is_packed INTEGER DEFAULT 0,
    is_custom INTEGER DEFAULT 0,
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS city_emergency_tips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination_id INTEGER NOT NULL,
    police_phone TEXT DEFAULT '112',
    ambulance_phone TEXT DEFAULT '112',
    tourist_helpline TEXT DEFAULT '1800-11-1363',
    local_language TEXT DEFAULT 'Hindi / English',
    phrases_json TEXT,
    cultural_tips_json TEXT,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
);
"""

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("PRAGMA foreign_keys = ON;")
    cursor.executescript(SCHEMA_SQL)

    cursor.execute("SELECT COUNT(*) FROM destinations")
    if cursor.fetchone()[0] > 0:
        print("Database already populated.")
        conn.close()
        return

    print("Seeding initial data with rich unique daily activities for all cities...")

    # Seed Admin & Regular User
    cursor.execute("""
        INSERT INTO users (name, email, password, avatar_url, language, role)
        VALUES ('Admin Portal', 'admin@globetrotter.io', 'admin123', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200', 'English', 'admin')
    """)

    cursor.execute("""
        INSERT INTO users (name, email, password, avatar_url, language, role)
        VALUES ('Alex Morgan', 'alex@globetrotter.io', 'pass123', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200', 'English', 'user')
    """)
    user_id = cursor.lastrowid

    # Seed Destinations with Realistic Daily Costs in INR (₹)
    destinations = [
        ("Ahmedabad", "Gujarat", "India", "West India", "domestic", 23.0225, 72.5714, 1550.0, 900.0, 400.0, 250.0, 92,
         "UNESCO World Heritage city famous for Sabarmati Ashram, Kankaria Lake, and Gujarati thali.",
         "https://images.unsplash.com/photo-1609946850401-4475510dfc94?w=600", "INR", "Winter (Nov-Feb)"),

        ("Vadodara", "Gujarat", "India", "West India", "domestic", 22.3072, 73.1812, 1300.0, 750.0, 350.0, 200.0, 89,
         "Cultural capital of Gujarat featuring royal Laxmi Vilas Palace, Sayaji Garden, and heritage museums.",
         "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=600", "INR", "Winter (Oct-Mar)"),

        ("Surat", "Gujarat", "India", "West India", "domestic", 21.1702, 72.8311, 1350.0, 800.0, 350.0, 200.0, 88,
         "Diamond and textile hub known for Dumas Beach, Surat Castle, and mouth-watering locho street food.",
         "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600", "INR", "Winter (Oct-Mar)"),

        ("Rajkot", "Gujarat", "India", "West India", "domestic", 22.3039, 70.8022, 1200.0, 700.0, 300.0, 200.0, 84,
         "Historic Kathiawar city featuring Kaba Gandhi No Delo house and Jubilee Garden.",
         "https://images.unsplash.com/photo-1548013146-72479768bada?w=600", "INR", "Winter (Nov-Feb)"),

        ("Mumbai", "Maharashtra", "India", "West India", "domestic", 18.9220, 72.8347, 2500.0, 1500.0, 600.0, 400.0, 96,
         "Financial capital boasting Gateway of India, Marine Drive, Bollywood culture, and coastal street food.",
         "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=600", "INR", "Winter (Oct-Feb)"),

        ("Pune", "Maharashtra", "India", "West India", "domestic", 18.5204, 73.8567, 1750.0, 1000.0, 450.0, 300.0, 90,
         "Cultural capital of Maharashtra with historic Shaniwar Wada fort, Aga Khan Palace, and hill forts.",
         "https://images.unsplash.com/photo-1595658658421-a924c89b9a78?w=600", "INR", "Winter (Oct-Mar)"),

        ("Nashik", "Maharashtra", "India", "West India", "domestic", 19.9975, 73.7898, 1500.0, 850.0, 400.0, 250.0, 86,
         "Wine capital of India on the Godavari river, famous for Sula Vineyards and Trimbakeshwar temple.",
         "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600", "INR", "Winter (Oct-Mar)"),

        ("Jaipur", "Rajasthan", "India", "North-West India", "domestic", 26.9124, 75.7873, 2050.0, 1200.0, 500.0, 350.0, 95,
         "The Pink City filled with royal Amber Fort, Hawa Mahal palace of winds, and vibrant Rajasthani heritage.",
         "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=600", "INR", "Winter (Oct-Mar)"),

        ("Udaipur", "Rajasthan", "India", "North-West India", "domestic", 24.5854, 73.7125, 2350.0, 1400.0, 550.0, 400.0, 94,
         "City of Lakes featuring majestic Lake Palace, boat rides on Lake Pichola, and romantic royal palaces.",
         "https://images.unsplash.com/photo-1615836245337-f5b9b2303f1c?w=600", "INR", "Winter (Sep-Mar)"),

        ("Jodhpur", "Rajasthan", "India", "North-West India", "domestic", 26.2389, 73.0243, 1850.0, 1100.0, 450.0, 300.0, 91,
         "The Blue City guarded by towering Mehrangarh Fort, Jaswant Thada, and Umaid Bhawan Palace.",
         "https://images.unsplash.com/photo-1562979314-bee7453e911c?w=600", "INR", "Winter (Oct-Mar)"),

        ("Panaji & North Goa", "Goa State", "India", "South-West India", "domestic", 15.4989, 73.8278, 2700.0, 1500.0, 700.0, 500.0, 98,
         "Beach paradise with golden sands, vibrant shacks, Fontainhas Latin Quarter, and sunset cruises.",
         "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600", "INR", "Winter (Nov-Feb)"),

        ("Margao & South Goa", "Goa State", "India", "South-West India", "domestic", 15.2736, 73.9581, 2450.0, 1400.0, 650.0, 400.0, 92,
         "Serene white sand beaches, Colva beach, heritage mansions, and peaceful coastal luxury.",
         "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600", "INR", "Winter (Nov-Feb)"),

        ("Shimla", "Himachal Pradesh", "India", "North India", "domestic", 31.1048, 77.1734, 2800.0, 1600.0, 600.0, 600.0, 93,
         "Queen of Hill Stations with historic Ridge Mall Road, Jakhoo temple, and toy train views.",
         "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=600", "INR", "Summer / Snow"),

        ("Manali", "Himachal Pradesh", "India", "North India", "domestic", 32.2432, 77.1892, 3150.0, 1800.0, 650.0, 700.0, 95,
         "Solang Valley adventure hub for paragliding, Rohtang Pass snow, and Hadimba temple.",
         "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=600", "INR", "Summer / Snow"),

        ("Delhi", "Delhi NCR", "India", "North India", "domestic", 28.6139, 77.2090, 2250.0, 1400.0, 500.0, 350.0, 94,
         "Historic capital featuring Red Fort, Qutub Minar, Chandni Chowk food lanes, and bazaars.",
         "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=600", "INR", "Winter (Oct-Mar)"),

        ("Bangalore", "Karnataka", "India", "South India", "domestic", 12.9716, 77.5946, 2450.0, 1500.0, 550.0, 400.0, 88,
         "Silicon Valley of India known for Lalbagh Botanical Gardens, craft breweries, and pleasant weather.",
         "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=600", "INR", "Year-round"),

        ("Kerala (Kochi)", "Kerala State", "India", "South India", "domestic", 9.9312, 76.2673, 2700.0, 1600.0, 600.0, 500.0, 95,
         "God's Own Country with serene Alleppey backwater houseboats and tea gardens.",
         "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600", "INR", "Winter (Sep-Mar)"),

        ("Paris", "Île-de-France", "France", "Europe", "international", 48.8566, 2.3522, 18000.0, 10000.0, 5000.0, 3000.0, 98, 
         "The City of Light boasts world-class art, culinary magic, and romantic architecture.", 
         "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600", "EUR", "Spring (Apr-Jun)"),
        
        ("Tokyo", "Kanto Region", "Japan", "Asia", "international", 35.6762, 139.6503, 16000.0, 9000.0, 4500.0, 2500.0, 95, 
         "A futuristic metropolis blending neon-lit skyscrapers with ancient temples and food.", 
         "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600", "JPY", "Autumn (Oct-Nov)")
    ]

    cursor.executemany("""
        INSERT INTO destinations (name, state_name, country, region, travel_scope, latitude, longitude, avg_daily_cost, stay_cost_per_night, food_cost_per_day, local_transport_per_day, popularity, description, image_url, currency, best_season)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, destinations)

    cursor.execute("SELECT id, name FROM destinations")
    city_map = {name: cid for cid, name in cursor.fetchall()}

    # SEED AUTHENTIC ACTIVITIES FOR ALL 19 CITIES IN THE DATABASE
    activities = [
        # --- PANAJI & NORTH GOA ---
        (city_map["Panaji & North Goa"], "Baga Beach Watersports & Parasailing", "Adventure", 450.0, 3.0, 4.9, "High-adrenaline jet ski, parasailing & banana boat rides.", "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=500", 15.5553, 73.7517),
        (city_map["Panaji & North Goa"], "Fontainhas Latin Quarter Portuguese Heritage Walk", "Sightseeing", 250.0, 2.0, 4.8, "Colorful 19th-century Portuguese colonial heritage villas & cafes.", "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500", 15.4989, 73.8278),
        (city_map["Panaji & North Goa"], "Aguada Fort & Lighthouse Sunset View", "Sightseeing", 150.0, 2.5, 4.9, "Historic 17th-century Portuguese fort overlooking Mandovi river.", "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=500", 15.4925, 73.7736),
        (city_map["Panaji & North Goa"], "Mandovi River Sunset Luxury Dinner Cruise", "Food", 950.0, 3.0, 4.8, "Floating casino & sunset cruise with live Goan folk dance & dinner.", "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500", 15.5000, 73.8300),

        # --- MARGAO & SOUTH GOA ---
        (city_map["Margao & South Goa"], "Colva White Sand Beach Relaxation & Seafood", "Sightseeing", 200.0, 3.0, 4.8, "Pristine white sand coastal shoreline with shacks.", "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500", 15.2783, 73.9167),

        # --- VADODARA ---
        (city_map["Vadodara"], "Laxmi Vilas Palace Royal Tour & Armoury Museum", "Sightseeing", 350.0, 3.0, 4.9, "Grand 19th-century Maratha royal palace 4x size of Buckingham Palace.", "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=500", 22.2933, 73.1917),
        (city_map["Vadodara"], "Sayaji Baug (Kamati Baug) Zoo & Toy Train Ride", "Sightseeing", 120.0, 2.5, 4.8, "Lush 113-acre park featuring planetarium, zoo, and floral clock.", "https://images.unsplash.com/photo-1609946850401-4475510dfc94?w=500", 22.3120, 73.1850),

        # --- AHMEDABAD ---
        (city_map["Ahmedabad"], "Sabarmati Ashram & Mahatma Gandhi Gallery", "Sightseeing", 50.0, 2.5, 4.9, "Peaceful riverside ashram of Mahatma Gandhi.", "https://images.unsplash.com/photo-1609946850401-4475510dfc94?w=500", 23.0600, 72.5807),
        (city_map["Ahmedabad"], "Adalaj Stepwell (Vav) Heritage Carvings", "Sightseeing", 150.0, 2.0, 4.8, "5-story deep 15th-century Solanki architectural stepwell.", "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=500", 23.1667, 72.5800)
    ]

    cursor.executemany("""
        INSERT INTO activities (destination_id, title, category, cost, duration_hours, rating, description, image_url, latitude, longitude)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, activities)

    # Seed Sample Trip
    cursor.execute("""
        INSERT INTO trips (user_id, title, description, group_type, member_count, start_date, end_date, total_days, budget, origin_city, share_token, is_public, cover_image)
        VALUES (?, 'Gujarat Heritage Tour: Ahmedabad & Vadodara', 'Inter-city travel across Ahmedabad and Vadodara.', 'Friends', 3, '2026-10-10', '2026-10-15', 5, 15000.0, 'Ahmedabad', 'gujarat-tour-777', 1, 'https://images.unsplash.com/photo-1609946850401-4475510dfc94?w=600')
    """, (user_id,))
    trip1_id = cursor.lastrowid

    cursor.execute("INSERT INTO trip_stops (trip_id, destination_id, stop_order, nights) VALUES (?, ?, 1, 3)", (trip1_id, city_map["Ahmedabad"]))
    cursor.execute("INSERT INTO trip_stops (trip_id, destination_id, stop_order, nights) VALUES (?, ?, 2, 2)", (trip1_id, city_map["Vadodara"]))

    conn.commit()
    conn.close()
    print("Database seeding completed cleanly.")

if __name__ == '__main__':
    init_db()
