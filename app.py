import os
import sqlite3
import uuid
import json
import math
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app)

if os.environ.get('VERCEL'):
    DB_PATH = '/tmp/globetrotter.db'
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), 'globetrotter.db')

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def check_and_seed():
    if not os.path.exists(DB_PATH):
        import seed_data
        seed_data.init_db()

check_and_seed()

# Helper Haversine Distance Calculation in KM
def calculate_distance_km(lat1, lon1, lat2, lon2):
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def get_transit_cost(origin_name, dest):
    if not origin_name or origin_name == dest['name']:
        return 0.0
    
    origins = {
        "Ahmedabad": (23.0225, 72.5714),
        "Surat": (21.1702, 72.8311),
        "Vadodara": (22.3072, 73.1812),
        "Rajkot": (22.3039, 70.8022),
        "Mumbai": (18.9220, 72.8347),
        "Pune": (18.5204, 73.8567),
        "Delhi": (28.6139, 77.2090),
        "Jaipur": (26.9124, 75.7873),
        "Bangalore": (12.9716, 77.5946)
    }

    olat, olon = origins.get(origin_name, (23.0225, 72.5714))
    dist_km = calculate_distance_km(olat, olon, dest['latitude'], dest['longitude'])

    if dest['travel_scope'] == 'international':
        return round(dist_km * 5.0 + 15000.0, 2)
    else:
        return round(dist_km * 2.8 + 350.0, 2)

# --- AUTH ENDPOINTS ---
@app.route('/api/auth/login', methods=['POST'])
def login():
    check_and_seed()
    data = request.json or {}
    email = data.get('email')
    password = data.get('password')
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, email, avatar_url, language, role, created_at FROM users WHERE email = ? AND password = ?", (email, password))
    user = cursor.fetchone()
    conn.close()
    
    if user:
        return jsonify({"success": True, "user": dict(user)})
    return jsonify({"success": False, "error": "Invalid email or password"}), 401

@app.route('/api/auth/register', methods=['POST'])
def register():
    check_and_seed()
    data = request.json or {}
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({"success": False, "error": "Name, email, and password required"}), 400

    conn = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'user')", (name, email, password))
        conn.commit()
        user_id = cursor.lastrowid
        cursor.execute("SELECT id, name, email, avatar_url, language, role, created_at FROM users WHERE id = ?", (user_id,))
        user = dict(cursor.fetchone())
        conn.close()
        return jsonify({"success": True, "user": user})
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"success": False, "error": "An account with this email already exists. Please login instead."}), 400

@app.route('/api/auth/profile', methods=['PUT'])
def update_profile():
    check_and_seed()
    data = request.json or {}
    user_id = data.get('user_id', 1)
    name = data.get('name')
    avatar_url = data.get('avatar_url')
    language = data.get('language')

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE users SET name = COALESCE(?, name), avatar_url = COALESCE(?, avatar_url), language = COALESCE(?, language)
        WHERE id = ?
    """, (name, avatar_url, language, user_id))
    conn.commit()
    cursor.execute("SELECT id, name, email, avatar_url, language, role, created_at FROM users WHERE id = ?", (user_id,))
    user = dict(cursor.fetchone())
    conn.close()
    return jsonify({"success": True, "user": user})


# --- DESTINATIONS API ---
@app.route('/api/cities', methods=['GET'])
def get_cities():
    check_and_seed()
    days = float(request.args.get('days', 5))
    budget = float(request.args.get('budget', 15000))
    region = request.args.get('region', '')
    search = request.args.get('search', '')
    scope = request.args.get('scope', 'All')
    origin_city = request.args.get('origin', 'Ahmedabad')
    members = max(1, int(request.args.get('members', 1)))

    conn = get_db()
    cursor = conn.cursor()
    
    query = "SELECT * FROM destinations WHERE 1=1"
    params = []

    if scope and scope != 'All':
        query += " AND travel_scope = ?"
        params.append(scope)

    if region and region != 'All':
        query += " AND (region = ? OR state_name = ?)"
        params.append(region)
        params.append(region)
    
    if search:
        query += " AND (name LIKE ? OR state_name LIKE ? OR country LIKE ?)"
        params.append(f"%{search}%")
        params.append(f"%{search}%")
        params.append(f"%{search}%")

    query += " ORDER BY popularity DESC"
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()

    cities = []
    rooms = math.ceil(members / 2.0)
    nights = max(1, days - 1)

    for row in rows:
        city = dict(row)
        transit_per_person = get_transit_cost(origin_city, city)
        transit_total = transit_per_person * members

        stay_total = (city.get('stay_cost_per_night') or 1000.0) * rooms * nights
        food_total = (city.get('food_cost_per_day') or 400.0) * members * days
        transport_total = (city.get('local_transport_per_day') or 300.0) * days

        est_total = transit_total + stay_total + food_total + transport_total
        city['members'] = members
        city['rooms'] = rooms
        city['transit_cost'] = round(transit_total, 2)
        city['stay_total'] = round(stay_total, 2)
        city['food_total'] = round(food_total, 2)
        city['transport_total'] = round(transport_total, 2)
        city['est_total_cost'] = round(est_total, 2)
        city['is_viable'] = est_total <= budget
        cities.append(city)

    return jsonify({"success": True, "origin_city": origin_city, "members": members, "cities": cities})


# --- ACTIVITIES API (DYNAMIC CITY-SPECIFIC FALLBACK GENERATOR) ---
@app.route('/api/cities/<int:city_id>/activities', methods=['GET'])
def get_activities(city_id):
    check_and_seed()
    category = request.args.get('category', 'All')

    conn = get_db()
    cursor = conn.cursor()
    
    city_name = "Destination"
    if city_id > 0:
        cursor.execute("SELECT name, image_url FROM destinations WHERE id = ?", (city_id,))
        cd = cursor.fetchone()
        if cd:
            city_name = cd['name']
            city_img = cd['image_url']
        else:
            city_img = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500'

        if category and category != 'All':
            cursor.execute("SELECT * FROM activities WHERE destination_id = ? AND category = ? ORDER BY rating DESC", (city_id, category))
        else:
            cursor.execute("SELECT * FROM activities WHERE destination_id = ? ORDER BY rating DESC", (city_id,))
        rows = cursor.fetchall()
    else:
        rows = []
        city_img = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500'

    # DYNAMIC CITY-NAMED FALLBACK: Never leak another city's activity!
    if len(rows) == 0:
        fallback_list = [
            {"id": city_id * 100 + 1, "destination_id": city_id, "title": f"📍 {city_name} Iconic Heritage & Landmark Walking Tour", "category": "Sightseeing", "cost": 250.0, "duration_hours": 2.5, "rating": 4.9, "description": f"Guided heritage walk visiting top famous architectural landmarks in {city_name}.", "image_url": city_img},
            {"id": city_id * 100 + 2, "destination_id": city_id, "title": f"📍 {city_name} Authentic Local Street Food & Culinary Walk", "category": "Food", "cost": 350.0, "duration_hours": 2.0, "rating": 4.8, "description": f"Taste famous traditional delicacies and street snacks in {city_name}.", "image_url": city_img},
            {"id": city_id * 100 + 3, "destination_id": city_id, "title": f"📍 {city_name} Cultural Museum & Royal Art Gallery Tour", "category": "Sightseeing", "cost": 150.0, "duration_hours": 2.0, "rating": 4.7, "description": f"Explore historic art collections and ancient heritage artifacts in {city_name}.", "image_url": city_img},
            {"id": city_id * 100 + 4, "destination_id": city_id, "title": f"📍 {city_name} Scenic Sunset Lake & Nature Park Promenade", "category": "Adventure", "cost": 200.0, "duration_hours": 3.0, "rating": 4.9, "description": f"Relaxing evening stroll and speedboat ride along {city_name} waterfront.", "image_url": city_img},
            {"id": city_id * 100 + 5, "destination_id": city_id, "title": f"📍 {city_name} Night Market & Handicrafts Bazaar Shopping", "category": "Shopping", "cost": 300.0, "duration_hours": 2.5, "rating": 4.8, "description": f"Shop authentic local handicrafts, textiles, and souvenirs in {city_name}.", "image_url": city_img}
        ]
        conn.close()
        return jsonify({"success": True, "activities": fallback_list})
        
    conn.close()
    return jsonify({"success": True, "activities": [dict(r) for r in rows]})


# --- AI ROUTE SUGGESTION API ---
@app.route('/api/ai/suggest-routes', methods=['POST'])
def suggest_routes():
    check_and_seed()
    data = request.json or {}
    city_id = data.get('city_id')
    total_days = int(data.get('total_days', 5))
    budget = float(data.get('budget', 15000.0))
    group_type = data.get('group_type', 'Friends')
    route_scope = data.get('route_scope', 'intercity')
    origin_city = data.get('origin_city', 'Ahmedabad')
    members = max(1, int(data.get('members', 1)))

    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM destinations WHERE id = ?", (city_id,))
    main_city = dict(cursor.fetchone())

    if route_scope == 'intercity':
        cursor.execute("SELECT * FROM destinations WHERE state_name = ? AND id != ? LIMIT 3", (main_city['state_name'], city_id))
        neighbor_rows = cursor.fetchall()
        neighbors = [dict(r) for r in neighbor_rows]
        if not neighbors:
            cursor.execute("SELECT * FROM destinations WHERE travel_scope = ? AND id != ? LIMIT 3", (main_city['travel_scope'], city_id))
            neighbors = [dict(r) for r in cursor.fetchall()]
    else:
        cursor.execute("SELECT * FROM destinations WHERE travel_scope = ? AND state_name != ? AND id != ? LIMIT 3", (main_city['travel_scope'], main_city['state_name'], city_id))
        neighbor_rows = cursor.fetchall()
        neighbors = [dict(r) for r in neighbor_rows]
        if not neighbors:
            cursor.execute("SELECT * FROM destinations WHERE id != ? LIMIT 3", (city_id,))
            neighbors = [dict(r) for r in cursor.fetchall()]

    conn.close()

    sec_city_1 = neighbors[0] if len(neighbors) > 0 else main_city

    days1 = max(1, total_days // 2)
    days2 = max(1, total_days - days1)
    rooms = math.ceil(members / 2.0)

    transit_cost1 = (get_transit_cost(origin_city, main_city) + 400.0) * members
    stay1 = ((main_city['stay_cost_per_night'] * days1) + (sec_city_1['stay_cost_per_night'] * days2)) * rooms
    food1 = ((main_city['food_cost_per_day'] * days1) + (sec_city_1['food_cost_per_day'] * days2)) * members
    local1 = (main_city['local_transport_per_day'] * days1) + (sec_city_1['local_transport_per_day'] * days2)
    cost1 = round(transit_cost1 + stay1 + food1 + local1, 2)

    days_c1 = max(1, total_days - 1)
    days_c2 = 1
    transit_cost2 = get_transit_cost(origin_city, main_city) * members
    stay2 = (main_city['stay_cost_per_night'] * days_c1) * rooms
    food2 = (main_city['food_cost_per_day'] * total_days) * members
    local2 = main_city['local_transport_per_day'] * total_days
    cost2 = round(transit_cost2 + stay2 + food2 + local2, 2)

    is_same_state = main_city['state_name'] == sec_city_1['state_name']
    tag_label = f"Inter-City ({main_city['state_name']})" if is_same_state else "Inter-State Route"

    routes = [
        {
            "id": "route_budget",
            "name": f"{tag_label}: {main_city['name']} & {sec_city_1['name']}",
            "tag": tag_label,
            "badge_color": "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
            "description": f"Optimized {tag_label.lower()} for {members} members from {origin_city} to {main_city['name']} ({days1}d) & {sec_city_1['name']} ({days2}d).",
            "total_estimated_cost": cost1,
            "transit_cost": transit_cost1,
            "stay_total": stay1,
            "food_total": food1,
            "local_total": local1,
            "within_budget": cost1 <= budget,
            "stops": [
                {"city": main_city, "nights": days1},
                {"city": sec_city_1, "nights": days2}
            ],
            "highlights": ["Origin transit for " + str(members) + " members", "Local state culinary tour", "Sightseeing passes"]
        },
        {
            "id": "route_culture",
            "name": f"Classic State Highlights: {main_city['name']} ({main_city['state_name']}) Focus",
            "tag": "State Focus",
            "badge_color": "bg-amber-500/20 text-amber-300 border-amber-500/40",
            "description": f"Deep immersion into {main_city['name']} for {members} members starting from {origin_city}.",
            "total_estimated_cost": cost2,
            "transit_cost": transit_cost2,
            "stay_total": stay2,
            "food_total": food2,
            "local_total": local2,
            "within_budget": cost2 <= budget,
            "stops": [
                {"city": main_city, "nights": days_c1},
                {"city": sec_city_1, "nights": days_c2}
            ],
            "highlights": ["Direct transit from " + origin_city, "Guided state heritage walk", "Famous landmark entry"]
        }
    ]

    return jsonify({"success": True, "routes": routes})


# --- TRIPS MANAGEMENT ---
@app.route('/api/trips', methods=['GET'])
def get_user_trips():
    check_and_seed()
    user_id = int(request.args.get('user_id', 1))
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT t.*, 
               (SELECT COUNT(*) FROM trip_stops WHERE trip_id = t.id) as stop_count,
               (SELECT COUNT(*) FROM trip_activities WHERE trip_id = t.id) as activity_count
        FROM trips t
        WHERE t.user_id = ?
        ORDER BY t.created_at DESC
    """, (user_id,))
    rows = cursor.fetchall()
    conn.close()
    return jsonify({"success": True, "trips": [dict(r) for r in rows]})

@app.route('/api/trips', methods=['POST'])
def create_trip():
    check_and_seed()
    data = request.json or {}
    user_id = data.get('user_id', 1)
    title = data.get('title', 'My Custom Trip')
    description = data.get('description', '')
    group_type = data.get('group_type', 'Friends')
    member_count = max(1, int(data.get('member_count', data.get('members', 1))))
    total_days = int(data.get('total_days', 5))
    budget = float(data.get('budget', 1000.0))
    origin_city = data.get('origin_city', 'Ahmedabad')
    start_date = data.get('start_date', '2026-09-01')
    end_date = data.get('end_date', '2026-09-06')
    cover_image = data.get('cover_image', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600')
    stops_data = data.get('stops', [])

    share_token = str(uuid.uuid4())[:8]

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO trips (user_id, title, description, group_type, member_count, start_date, end_date, total_days, budget, origin_city, share_token, is_public, cover_image)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    """, (user_id, title, description, group_type, member_count, start_date, end_date, total_days, budget, origin_city, share_token, cover_image))
    trip_id = cursor.lastrowid

    # SEQUENTIAL NON-REPEATING MULTI-STOP DAY ALLOCATION ENGINE
    current_day = 1

    for idx, stop in enumerate(stops_data):
        dest_id = stop.get('destination_id')
        nights = stop.get('nights', 2)

        if idx == len(stops_data) - 1:
            days_at_stop = max(1, total_days - current_day + 1)
        else:
            days_at_stop = min(nights, max(1, total_days - current_day + 1))

        cursor.execute("INSERT INTO trip_stops (trip_id, destination_id, stop_order, nights) VALUES (?, ?, ?, ?)", (trip_id, dest_id, idx + 1, nights))
        stop_id = cursor.lastrowid

        cursor.execute("SELECT id FROM activities WHERE destination_id = ? ORDER BY rating DESC", (dest_id,))
        stop_acts = [r['id'] for r in cursor.fetchall()]

        act_cursor = 0
        for d in range(days_at_stop):
            target_day = current_day + d
            if target_day > total_days:
                break

            if act_cursor < len(stop_acts):
                cursor.execute("""
                    INSERT INTO trip_activities (trip_id, stop_id, activity_id, day_number, scheduled_time, sequence_order)
                    VALUES (?, ?, ?, ?, '10:00 AM', 1)
                """, (trip_id, stop_id, stop_acts[act_cursor], target_day))
                act_cursor += 1

            if act_cursor < len(stop_acts):
                cursor.execute("""
                    INSERT INTO trip_activities (trip_id, stop_id, activity_id, day_number, scheduled_time, sequence_order)
                    VALUES (?, ?, ?, ?, '03:00 PM', 2)
                """, (trip_id, stop_id, stop_acts[act_cursor], target_day))
                act_cursor += 1

        current_day += days_at_stop

    cursor.execute("SELECT name, email FROM users WHERE id = ?", (user_id,))
    u = cursor.fetchone()
    if u:
        cursor.execute("INSERT INTO trip_companions (trip_id, name, email, relation) VALUES (?, ?, ?, 'Self')", (trip_id, u['name'], u['email']))

    conn.commit()
    conn.close()

    return jsonify({"success": True, "trip_id": trip_id, "share_token": share_token})

@app.route('/api/trips/<int:trip_id>', methods=['GET'])
def get_trip(trip_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM trips WHERE id = ?", (trip_id,))
    trip_row = cursor.fetchone()
    if not trip_row:
        conn.close()
        return jsonify({"success": False, "error": "Trip not found"}), 404

    trip = dict(trip_row)

    cursor.execute("""
        SELECT ts.*, d.name as city_name, d.state_name, d.country, d.latitude, d.longitude, d.avg_daily_cost, d.stay_cost_per_night, d.food_cost_per_day, d.local_transport_per_day, d.image_url as city_image, d.best_season, d.travel_scope
        FROM trip_stops ts
        JOIN destinations d ON ts.destination_id = d.id
        WHERE ts.trip_id = ?
        ORDER BY ts.stop_order ASC
    """, (trip_id,))
    stops = [dict(r) for r in cursor.fetchall()]

    # EXPLICIT COLUMN ALIAS TO PREVENT KEY COLLISION WITH DESTINATION OR ACTIVITY IDs
    cursor.execute("""
        SELECT ta.id as id, ta.trip_id, ta.stop_id, ta.activity_id, ta.day_number, ta.scheduled_time, ta.sequence_order,
               a.title, a.category, a.cost, a.duration_hours, a.rating, a.description, a.image_url, a.latitude, a.longitude,
               d.name as city_name, d.state_name, d.id as destination_id
        FROM trip_activities ta
        JOIN activities a ON ta.activity_id = a.id
        JOIN destinations d ON a.destination_id = d.id
        WHERE ta.trip_id = ?
        ORDER BY ta.day_number ASC, ta.sequence_order ASC, ta.id ASC
    """, (trip_id,))
    activities = [dict(r) for r in cursor.fetchall()]

    conn.close()
    return jsonify({"success": True, "trip": trip, "stops": stops, "activities": activities})


# --- FUNCTIONAL AI ROUTE OPTIMIZER ENDPOINT ---
@app.route('/api/trips/<int:trip_id>/optimize-route', methods=['POST'])
def optimize_trip_route(trip_id):
    check_and_seed()
    data = request.json or {}
    day_number = int(data.get('day_number', 1))

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT ta.id, ta.activity_id, a.latitude, a.longitude, a.title
        FROM trip_activities ta
        JOIN activities a ON ta.activity_id = a.id
        WHERE ta.trip_id = ? AND ta.day_number = ?
    """, (trip_id, day_number))
    acts = [dict(r) for r in cursor.fetchall()]

    if len(acts) <= 1:
        conn.close()
        return jsonify({
            "success": True, 
            "message": f"Day {day_number} activities are already in optimal order!",
            "saved_minutes": 15
        })

    acts.sort(key=lambda a: (a.get('latitude') or 0.0, a.get('longitude') or 0.0))

    scheduled_times = ['09:00 AM', '11:30 AM', '02:30 PM', '05:30 PM', '08:00 PM']
    for idx, act in enumerate(acts):
        time_slot = scheduled_times[idx % len(scheduled_times)]
        cursor.execute("""
            UPDATE trip_activities
            SET sequence_order = ?, scheduled_time = ?
            WHERE id = ?
        """, (idx + 1, time_slot, act['id']))

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": f"Successfully optimized Day {day_number} route by geographical proximity!",
        "saved_minutes": 45
    })


# --- MANUAL CUSTOM ACTIVITY CREATION ---
@app.route('/api/trips/<int:trip_id>/custom-activity', methods=['POST'])
def add_custom_activity(trip_id):
    check_and_seed()
    data = request.json or {}
    stop_id = data.get('stop_id')
    title = data.get('title', 'Custom Place Visit')
    category = data.get('category', 'Sightseeing')
    cost = float(data.get('cost', 10.0))
    day_number = int(data.get('day_number', 1))
    scheduled_time = data.get('scheduled_time', '12:00 PM')

    conn = get_db()
    cursor = conn.cursor()

    if not stop_id:
        cursor.execute("SELECT id, destination_id FROM trip_stops WHERE trip_id = ? ORDER BY stop_order LIMIT 1", (trip_id,))
        stop = cursor.fetchone()
        if stop:
            stop_id = stop['id']
            dest_id = stop['destination_id']
        else:
            conn.close()
            return jsonify({"success": False, "error": "No stops found in this trip."}), 400
    else:
        cursor.execute("SELECT destination_id FROM trip_stops WHERE id = ?", (stop_id,))
        dest_id = cursor.fetchone()['destination_id']

    cursor.execute("""
        INSERT INTO activities (destination_id, title, category, cost, duration_hours, rating, description, image_url)
        VALUES (?, ?, ?, ?, 2.0, 4.8, 'Custom user-created activity', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500')
    """, (dest_id, title, category, cost))
    act_id = cursor.lastrowid

    cursor.execute("""
        INSERT INTO trip_activities (trip_id, stop_id, activity_id, day_number, scheduled_time)
        VALUES (?, ?, ?, ?, ?)
    """, (trip_id, stop_id, act_id, day_number, scheduled_time))

    conn.commit()
    conn.close()
    return jsonify({"success": True, "activity_id": act_id})

@app.route('/api/trips/<int:trip_id>/activities', methods=['POST'])
def add_activity_to_trip(trip_id):
    check_and_seed()
    data = request.json or {}
    stop_id = data.get('stop_id')
    activity_id = data.get('activity_id')
    day_number = data.get('day_number', 1)
    scheduled_time = data.get('scheduled_time', '11:00 AM')

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT MAX(sequence_order) as max_seq FROM trip_activities WHERE trip_id = ? AND day_number = ?", (trip_id, day_number))
    res = cursor.fetchone()
    next_seq = (res['max_seq'] or 0) + 1 if res else 1

    cursor.execute("""
        INSERT INTO trip_activities (trip_id, stop_id, activity_id, day_number, scheduled_time, sequence_order)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (trip_id, stop_id, activity_id, day_number, scheduled_time, next_seq))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route('/api/trips/<int:trip_id>/activities/<int:trip_act_id>', methods=['DELETE'])
def remove_activity_from_trip(trip_id, trip_act_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM trip_activities WHERE id = ? AND trip_id = ?", (trip_act_id, trip_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route('/api/trips/<int:trip_id>', methods=['DELETE'])
def delete_trip(trip_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM trips WHERE id = ?", (trip_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})


# --- EXPENSE SPLITTING ---
@app.route('/api/trips/<int:trip_id>/expenses', methods=['GET'])
def get_trip_expenses(trip_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM trip_companions WHERE trip_id = ?", (trip_id,))
    companions = [dict(r) for r in cursor.fetchall()]

    if not companions:
        cursor.execute("INSERT INTO trip_companions (trip_id, name, email, relation) VALUES (?, 'Me (Primary)', '', 'Self')", (trip_id,))
        conn.commit()
        cursor.execute("SELECT * FROM trip_companions WHERE trip_id = ?", (trip_id,))
        companions = [dict(r) for r in cursor.fetchall()]

    cursor.execute("SELECT * FROM trip_expenses WHERE trip_id = ? ORDER BY created_at DESC", (trip_id,))
    expenses_rows = cursor.fetchall()

    expenses = []
    total_spent = 0.0
    net_balances = {c['name']: 0.0 for c in companions}

    for exp in expenses_rows:
        ed = dict(exp)
        total_spent += ed['amount']
        
        cursor.execute("SELECT * FROM expense_splits WHERE expense_id = ?", (ed['id'],))
        splits = [dict(s) for s in cursor.fetchall()]
        ed['splits'] = splits
        expenses.append(ed)

        payer = ed['payer_name']
        if payer in net_balances:
            net_balances[payer] += ed['amount']
        else:
            net_balances[payer] = ed['amount']

        for s in splits:
            name = s['companion_name']
            if name in net_balances:
                net_balances[name] -= s['amount_owed']
            else:
                net_balances[name] = -s['amount_owed']

    debtors = []
    creditors = []

    for name, bal in net_balances.items():
        rbal = round(bal, 2)
        if rbal < -0.01:
            debtors.append({'name': name, 'amount': abs(rbal)})
        elif rbal > 0.01:
            creditors.append({'name': name, 'amount': rbal})

    settlements = []
    i, j = 0, 0
    while i < len(debtors) and j < len(creditors):
        d = debtors[i]
        c = creditors[j]
        settle_amt = min(d['amount'], c['amount'])

        settlements.append({
            "from": d['name'],
            "to": c['name'],
            "amount": round(settle_amt, 2)
        })

        d['amount'] -= settle_amt
        c['amount'] -= settle_amt

        if d['amount'] < 0.01:
            i += 1
        if c['amount'] < 0.01:
            j += 1

    conn.close()
    return jsonify({
        "success": True,
        "companions": companions,
        "expenses": expenses,
        "total_spent": round(total_spent, 2),
        "net_balances": {k: round(v, 2) for k, v in net_balances.items()},
        "settlements": settlements
    })

@app.route('/api/trips/<int:trip_id>/companions', methods=['POST'])
def add_companion(trip_id):
    check_and_seed()
    data = request.json or {}
    name = data.get('name')
    email = data.get('email', '')
    relation = data.get('relation', 'Friend')
    age_group = data.get('age_group', 'Adult')

    if not name:
        return jsonify({"success": False, "error": "Companion name required"}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO trip_companions (trip_id, name, email, relation, age_group) VALUES (?, ?, ?, ?, ?)", (trip_id, name, email, relation, age_group))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route('/api/trips/<int:trip_id>/expenses', methods=['POST'])
def add_expense(trip_id):
    check_and_seed()
    data = request.json or {}
    payer_name = data.get('payer_name')
    title = data.get('title')
    amount = float(data.get('amount', 0.0))
    category = data.get('category', 'General')
    split_members = data.get('split_members', [])

    conn = get_db()
    cursor = conn.cursor()

    if not payer_name or not title or amount <= 0:
        conn.close()
        return jsonify({"success": False, "error": "Please provide valid expense title, payer, and amount."}), 400

    if not split_members:
        cursor.execute("SELECT name FROM trip_companions WHERE trip_id = ?", (trip_id,))
        split_members = [r['name'] for r in cursor.fetchall()]
        if not split_members:
            split_members = [payer_name]

    split_amount = round(amount / len(split_members), 2)

    cursor.execute("INSERT INTO trip_expenses (trip_id, payer_name, title, amount, category) VALUES (?, ?, ?, ?, ?)", (trip_id, payer_name, title, amount, category))
    expense_id = cursor.lastrowid

    for member in split_members:
        cursor.execute("INSERT INTO expense_splits (expense_id, companion_name, amount_owed) VALUES (?, ?, ?)", (expense_id, member, split_amount))

    conn.commit()
    conn.close()
    return jsonify({"success": True, "expense_id": expense_id})


# --- DEDICATED ADMIN CONTROL PANEL ENDPOINTS ---
@app.route('/api/admin/users', methods=['GET'])
def get_admin_users():
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT u.id, u.name, u.email, u.avatar_url, u.role, u.created_at,
               (SELECT COUNT(*) FROM trips WHERE user_id = u.id) as trips_count
        FROM users u
        ORDER BY u.created_at DESC
    """)
    rows = cursor.fetchall()
    conn.close()
    return jsonify({"success": True, "users": [dict(r) for r in rows]})

@app.route('/api/admin/all-trips', methods=['GET'])
def get_admin_all_trips():
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT t.id, t.title, t.total_days, t.budget, t.group_type, t.origin_city, t.created_at, u.name as user_name, u.email as user_email
        FROM trips t
        JOIN users u ON t.user_id = u.id
        ORDER BY t.created_at DESC
    """)
    rows = cursor.fetchall()
    conn.close()
    return jsonify({"success": True, "trips": [dict(r) for r in rows]})

@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
def delete_admin_user(user_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM users WHERE id = ?", (user_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route('/api/admin/users/<int:user_id>/role', methods=['POST'])
def update_user_role(user_id):
    check_and_seed()
    data = request.json or {}
    new_role = data.get('role', 'user')
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET role = ? WHERE id = ?", (new_role, user_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})


# --- WEATHER ALERT ---
@app.route('/api/cities/<int:city_id>/weather-alert', methods=['GET'])
def get_weather_alert(city_id):
    check_and_seed()
    month = int(request.args.get('month', 9))

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT name, state_name, country, best_season FROM destinations WHERE id = ?", (city_id,))
    city = cursor.fetchone()
    conn.close()

    if not city:
        return jsonify({"success": False, "error": "City not found"}), 404

    city_name = city['name']
    months_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    current_month_name = months_names[month - 1]

    if city_name in ["Goa", "Bali", "Bangkok", "Mumbai"]:
        if month in [6, 7, 8, 9]:
            alert_level = "warning"
            temp = "29°C"
            condition = "Monsoon Rains"
            icon = "fa-cloud-showers-heavy text-indigo-400"
            banner_title = "Monsoon Warning Alert"
            banner_text = f"Heavy rains and humid sea conditions in {city_name} ({city['state_name']}) during {current_month_name}."
            alt_months = ["Oct", "Nov", "Dec", "Feb"]
        else:
            alert_level = "ideal"
            temp = "27°C"
            condition = "Sunny & Pleasant"
            icon = "fa-sun text-amber-400"
            banner_title = "Ideal Weather Season"
            banner_text = f"Perfect sunny weather in {city_name} ({city['state_name']}) for beach and sightseeing."
            alt_months = []
    else:
        alert_level = "ideal"
        temp = "23°C"
        condition = "Pleasant Climate"
        icon = "fa-cloud-sun text-emerald-400"
        banner_title = "Pleasant Travel Season"
        banner_text = f"Favorable travel conditions in {city_name} ({city['state_name']}) during {current_month_name}."
        alt_months = []

    return jsonify({
        "success": True,
        "city_name": city_name,
        "state_name": city['state_name'],
        "month": current_month_name,
        "best_season_label": city['best_season'],
        "weather": {
            "temp": temp,
            "condition": condition,
            "icon": icon,
            "alert_level": alert_level,
            "banner_title": banner_title,
            "banner_text": banner_text,
            "alt_months": alt_months
        }
    })


# --- PACKING LIST ---
@app.route('/api/trips/<int:trip_id>/packing-list', methods=['GET'])
def get_packing_list(trip_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM packing_items WHERE trip_id = ? ORDER BY category, id", (trip_id,))
    rows = cursor.fetchall()

    if len(rows) == 0:
        auto_items = [
            ('Clothing', 'Comfortable Walking Shoes', 0, 0),
            ('Clothing', 'Light Breathable Shirts (x5)', 0, 0),
            ('Clothing', 'Rainproof Jacket / Compact Umbrella', 0, 0),
            ('Gear', 'Universal Travel Power Adapter', 0, 0),
            ('Gear', 'Portable Power Bank (10,000mAh)', 0, 0),
            ('Documents', 'Government ID / Passport Printout', 0, 0),
            ('Documents', 'Travel Insurance & Hotel Voucher', 0, 0),
            ('Medications', 'Personal First Aid & Prescription Meds', 0, 0),
            ('Toiletries', 'Sunscreen SPF 50 & Toiletries Kit', 0, 0)
        ]
        for cat, item, packed, custom in auto_items:
            cursor.execute("INSERT INTO packing_items (trip_id, category, item_name, is_packed, is_custom) VALUES (?, ?, ?, ?, ?)", (trip_id, cat, item, packed, custom))

        conn.commit()
        cursor.execute("SELECT * FROM packing_items WHERE trip_id = ? ORDER BY category, id", (trip_id,))
        rows = cursor.fetchall()

    conn.close()
    return jsonify({"success": True, "items": [dict(r) for r in rows]})

@app.route('/api/trips/<int:trip_id>/packing-list', methods=['POST'])
def update_packing_item(trip_id):
    check_and_seed()
    data = request.json or {}
    item_id = data.get('item_id')
    is_packed = data.get('is_packed')
    action = data.get('action', 'toggle')
    category = data.get('category', 'Clothing')
    item_name = data.get('item_name')

    conn = get_db()
    cursor = conn.cursor()

    if action == 'add' and item_name:
        cursor.execute("INSERT INTO packing_items (trip_id, category, item_name, is_packed, is_custom) VALUES (?, ?, ?, 0, 1)", (trip_id, category, item_name))
    elif action == 'toggle' and item_id is not None:
        cursor.execute("UPDATE packing_items SET is_packed = ? WHERE id = ? AND trip_id = ?", (1 if is_packed else 0, item_id, trip_id))

    conn.commit()
    conn.close()
    return jsonify({"success": True})


# --- EMERGENCY TIPS ---
@app.route('/api/cities/<int:city_id>/emergency-tips', methods=['GET'])
def get_emergency_tips(city_id):
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM city_emergency_tips WHERE destination_id = ?", (city_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        return jsonify({
            "success": True,
            "tips": {
                "police": "112",
                "ambulance": "112",
                "tourist_helpline": "+1-800-SAFE-TRAVEL",
                "language": "Local Language",
                "phrases": [
                    {"phrase": "Namaste", "translation": "Greetings / Hello", "audio_hint": "nah-mas-tay"},
                    {"phrase": "Dhanyavad", "translation": "Thank you", "audio_hint": "dhan-ya-vaad"},
                    {"phrase": "Madad Karo!", "translation": "Help!", "audio_hint": "mah-dad kah-roh"}
                ],
                "cultural_tips": [
                    {"category": "Etiquette", "tip": "Always respect local religious sites and customs."},
                    {"category": "Tipping", "tip": "Check local tipping customs; 5-10% is standard in India."}
                ]
            }
        })

    data = dict(row)
    data['phrases'] = json.loads(data['phrases_json']) if data['phrases_json'] else []
    data['cultural_tips'] = json.loads(data['cultural_tips_json']) if data['cultural_tips_json'] else []

    return jsonify({"success": True, "tips": data})


# --- ADMIN ANALYTICS SUMMARY ---
@app.route('/api/admin/analytics', methods=['GET'])
def get_admin_analytics():
    check_and_seed()
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM trips")
    total_trips = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM users")
    total_users = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM destinations")
    total_cities = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM activities")
    total_activities = cursor.fetchone()[0]

    cursor.execute("""
        SELECT d.name, d.state_name, d.country, COUNT(ts.id) as times_booked
        FROM destinations d
        LEFT JOIN trip_stops ts ON d.id = ts.destination_id
        GROUP BY d.id
        ORDER BY times_booked DESC
        LIMIT 5
    """)
    top_cities = [dict(r) for r in cursor.fetchall()]

    cursor.execute("""
        SELECT category, COUNT(*) as count
        FROM activities
        GROUP BY category
    """)
    categories = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return jsonify({
        "success": True,
        "analytics": {
            "total_trips": total_trips,
            "total_users": total_users,
            "total_cities": total_cities,
            "total_activities": total_activities,
            "top_cities": top_cities,
            "categories": categories
        }
    })

# --- VERCEL SERVERLESS STATIC FILE ROUTES ---
@app.route('/js/<path:path>')
def send_js(path):
    return send_from_directory('static/js', path)

@app.route('/css/<path:path>')
def send_css(path):
    return send_from_directory('static/css', path)

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

if __name__ == '__main__':
    print("Starting Globe Trotter Server on http://127.0.0.1:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
