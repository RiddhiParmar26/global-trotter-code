-- Globe Trotter SQLite Database Schema (With Member Count & Realistic Itemized Cost Columns)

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
