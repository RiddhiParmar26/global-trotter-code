# Globe Trotter — Intelligent AI Travel Planning & Discovery Application

**Globe Trotter** is a responsive full-stack travel planning web application built with a map-first discovery workflow, real-time budget estimation with visual pin glowing/dimming, AI multi-city route generation, activity search and filtering, interactive day-wise timeline and calendar itinerary builder, real-time Chart.js budget analytics, public read-only trip sharing, PDF export preview, user authentication, and an admin analytics dashboard.

---

## 🌟 Key Features

1. **Interactive Map & Smart Budget Filtering**
   - Leaflet.js world/regional interactive map with dark vector tiles.
   - Dynamic budget filter input bar (`Total Days` and `Total Budget`).
   - Dynamic marker glow: Viable destination cities within budget glow in vibrant green (`#10B981`) with cost badges; over-budget cities are dimmed.

2. **City Selection & AI Route Recommendations**
   - Clicking any glowing city pin on the map opens the **AI Route Recommendations Drawer**.
   - Recommends 3 distinct multi-city routes ("Budget Explorer Route", "Culture & Sightseeing Route", "Grand Trio Route") with city duration breakdown and 1-click itinerary creation.

3. **City Highlights & Activities Discovery**
   - Categorized filters (`All`, `Sightseeing`, `Food`, `Adventure`, `Transport`, `Stay`).
   - Activity cards showing title, duration, cost, rating, description, and an "Add to Itinerary" toggle button.

4. **Interactive Itinerary Builder & Dual View Modes**
   - Day-wise visual timeline layout with scheduled items and time slots.
   - Dual view modes: **Timeline View** and **Calendar View**.

5. **Real-time Budget & Cost Analytics**
   - Donut and bar charts powered by Chart.js breaking down expenses across `Accommodation`, `Transport`, `Activities`, and `Food`.
   - Real-time remaining budget indicator & visual warning alerts when budget is exceeded or >85% spent.

6. **Public Sharing, Copy Trip & PDF Export**
   - Public share URL generator with unique share tokens.
   - 1-Click "Copy Trip to My Account" feature for shared itineraries.
   - Printable PDF Summary preview modal.

7. **User Auth, Profile & Admin Dashboard**
   - Login, registration, and forgot password modals.
   - "My Trips" dashboard listing saved itineraries.
   - User Profile & Settings (avatar, language preferences).
   - Admin Analytics Dashboard tracking system metrics, popular cities, and activity categories.

---

## 🛠 Tech Stack

- **Frontend**: React (18), Tailwind CSS, Leaflet.js, Chart.js, FontAwesome.
- **Backend**: Node.js / Express API route compatible structure, Python Flask REST API server (Port 5000).
- **Database**: SQLite / PostgreSQL / Prisma relational schema.
- **AI Integration**: AI route recommendation engine.

---

## 📁 Project Structure

```
globe-trotter/
├── app.py                   # Flask REST API server & static server
├── schema.sql               # Relational SQLite database schema
├── seed_data.py             # Database pre-population script
├── globetrotter.db          # SQLite relational database
├── static/
│   ├── index.html           # Main Single Page Application (SPA) entry point
│   ├── css/
│   │   └── style.css        # Map marker glowing CSS, scrollbars & print layout
│   └── js/
│       ├── app.js           # Core React SPA application component
│       ├── services/
│       │   └── api.js        # API service client helper
│       └── components/
│           ├── Navbar.js             # Top navigation bar
│           ├── MapExplorer.js        # Leaflet map with budget glow markers
│           ├── AIRouteDrawer.js      # AI route recommendation drawer modal
│           ├── CityActivities.js     # Activity discovery with category filters
│           ├── ItineraryBuilder.js   # Dual view (Timeline & Calendar) itinerary builder
│           ├── CostAnalytics.js      # Real-time Chart.js budget charts
│           ├── ShareExportModal.js   # Public link generator, Copy Trip & PDF preview
│           ├── AuthModal.js          # Authentication modal
│           ├── MyTripsDashboard.js   # User saved trips listing
│           ├── ProfileSettings.js    # User settings and preferences
│           └── AdminDashboard.js     # Admin usage analytics
└── README.md
```

---

## 🚀 How to Run the Application

1. Open your terminal in the project directory:
   ```bash
   cd "C:\Users\Jiya rupareliya\.gemini\antigravity\scratch\globe-trotter"
   ```

2. Seed the database (if not already seeded):
   ```bash
   python seed_data.py
   ```

3. Start the Flask server:
   ```bash
   python app.py
   ```

4. Open your web browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```
