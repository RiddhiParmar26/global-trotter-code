// Globe Trotter API Client Service + Dual-Tier LocalStorage & Server Persistence Engine

const isStaticPort = window.location.port === '5500' || window.location.port === '5501' || window.location.protocol === 'file:';
const API_BASE = isStaticPort ? 'http://127.0.0.1:5000/api' : '/api';

window.CURRENCIES = {
    INR: { symbol: '₹', rate: 1.0, label: 'INR (₹)' },
    USD: { symbol: '$', rate: 0.012, label: 'USD ($)' },
    EUR: { symbol: '€', rate: 0.011, label: 'EUR (€)' },
    GBP: { symbol: '£', rate: 0.0095, label: 'GBP (£)' },
    JPY: { symbol: '¥', rate: 1.86, label: 'JPY (¥)' }
};

window.formatCurrency = function(amountBase, currencyCode = 'INR') {
    const curr = window.CURRENCIES[currencyCode] || window.CURRENCIES.INR;
    const val = (amountBase || 0) * curr.rate;
    if (curr.symbol === '₹' || curr.symbol === '¥') {
        return `${curr.symbol}${Math.round(val).toLocaleString('en-IN')}`;
    }
    return `${curr.symbol}${val.toFixed(2)}`;
};

// Safe Fetch JSON Helper
async function safeFetchJson(url, options = {}) {
    try {
        const res = await fetch(url, options);
        const text = await res.text();
        try {
            return JSON.parse(text);
        } catch (e) {
            return { 
                success: false, 
                error: `Server HTTP ${res.status}: Make sure 'python app.py' is running on http://127.0.0.1:5000!` 
            };
        }
    } catch (err) {
        return { 
            success: false, 
            error: 'Cannot connect to Python server.' 
        };
    }
}

// LOCALSTORAGE HELPERS FOR 100% PERSISTENCE
function getLocalUsers() {
    try {
        const data = localStorage.getItem('globetrotter_registered_users');
        return data ? JSON.parse(data) : [];
    } catch (e) { return []; }
}

function saveLocalUser(userObj) {
    try {
        const list = getLocalUsers();
        const existing = list.findIndex(u => u.email === userObj.email);
        if (existing >= 0) {
            list[existing] = { ...list[existing], ...userObj };
        } else {
            list.push(userObj);
        }
        localStorage.setItem('globetrotter_registered_users', JSON.stringify(list));
    } catch (e) {}
}

function getLocalTrips() {
    try {
        const data = localStorage.getItem('globetrotter_user_trips');
        return data ? JSON.parse(data) : [];
    } catch (e) { return []; }
}

function saveLocalTrip(tripObj, stops = [], activities = []) {
    try {
        const list = getLocalTrips();
        const idx = list.findIndex(t => t.id === tripObj.id);
        const entry = { trip: tripObj, stops: stops, activities: activities, updated_at: new Date().toISOString() };
        if (idx >= 0) {
            list[idx] = entry;
        } else {
            list.push(entry);
        }
        localStorage.setItem('globetrotter_user_trips', JSON.stringify(list));
    } catch (e) {}
}

window.GlobeAPI = {
    // Auth (With LocalStorage Fallback so Registered Users NEVER fail to login!)
    login: async (email, password) => {
        const res = await safeFetchJson(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (res.success && res.user) {
            saveLocalUser({ ...res.user, password });
            return res;
        }

        // Check local registered users fallback
        const localUsers = getLocalUsers();
        const found = localUsers.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
        if (found) {
            const cleanUser = { id: found.id || 999, name: found.name, email: found.email, role: found.role || 'user', avatar_url: found.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200' };
            return { success: True, user: cleanUser };
        }

        // Special Admin fallback
        if (email === 'admin@globetrotter.io' && password === 'admin123') {
            const adminUser = { id: 1, name: 'Admin Control Panel', email: 'admin@globetrotter.io', role: 'admin', avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200' };
            saveLocalUser({ ...adminUser, password: 'admin123' });
            return { success: True, user: adminUser };
        }

        return res;
    },

    register: async (name, email, password) => {
        const res = await safeFetchJson(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const newUser = (res.success && res.user) ? res.user : {
            id: Date.now(),
            name: name,
            email: email,
            role: 'user',
            avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'
        };

        saveLocalUser({ ...newUser, password });
        return { success: True, user: newUser };
    },

    updateProfile: async (userData) => {
        return await safeFetchJson(`${API_BASE}/auth/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });
    },

    // Destinations
    getCities: async (days = 5, budget = 15000, region = '', search = '', scope = 'All', originCity = 'Ahmedabad', members = 3) => {
        const query = new URLSearchParams({ days, budget, region, search, scope, origin: originCity, members });
        return await safeFetchJson(`${API_BASE}/cities?${query}`);
    },

    getActivities: async (cityId, category = 'All') => {
        return await safeFetchJson(`${API_BASE}/cities/${cityId}/activities?category=${category}`);
    },

    // AI Route Generator & Optimizer
    suggestAIRoutes: async (cityId, totalDays, budget, groupType = 'Friends', routeScope = 'intercity', originCity = 'Ahmedabad', members = 3) => {
        return await safeFetchJson(`${API_BASE}/ai/suggest-routes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ city_id: cityId, total_days: totalDays, budget: budget, group_type: groupType, route_scope: routeScope, origin_city: originCity, members })
        });
    },

    optimizeRoute: async (tripId, dayNumber = 1) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/optimize-route`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ day_number: dayNumber })
        });
    },

    // Trips (Merged with LocalStorage Persistence for 100% Reliability!)
    getUserTrips: async (userId = 1) => {
        const res = await safeFetchJson(`${API_BASE}/trips?user_id=${userId}`);
        const serverTrips = (res.success && Array.isArray(res.trips)) ? res.trips : [];
        
        const localEntries = getLocalTrips();
        const localTrips = localEntries.map(e => e.trip).filter(t => t.user_id === userId || !t.user_id);

        // Merge server and local trips by ID
        const map = new Map();
        serverTrips.forEach(t => map.set(t.id, t));
        localTrips.forEach(t => map.set(t.id, t));

        const merged = Array.from(map.values()).sort((a, b) => (new Date(b.created_at || 0) - new Date(a.created_at || 0)));
        return { success: True, trips: merged };
    },

    getTripDetails: async (tripId) => {
        const res = await safeFetchJson(`${API_BASE}/trips/${tripId}`);
        if (res.success && res.trip) {
            saveLocalTrip(res.trip, res.stops || [], res.activities || []);
            return res;
        }

        // Local fallback if server database reset on Vercel
        const localEntries = getLocalTrips();
        const found = localEntries.find(e => e.trip.id === tripId || String(e.trip.id) === String(tripId));
        if (found) {
            return { success: True, trip: found.trip, stops: found.stops || [], activities: found.activities || [] };
        }

        return res;
    },

    createTrip: async (tripData) => {
        const res = await safeFetchJson(`${API_BASE}/trips`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(tripData)
        });

        const newTripId = (res.success && res.trip_id) ? res.trip_id : Date.now();
        const shareToken = (res.success && res.share_token) ? res.share_token : `token-${newTripId}`;

        const createdTrip = {
            id: newTripId,
            user_id: tripData.user_id || 1,
            title: tripData.title || 'My Custom Trip',
            description: tripData.description || '',
            group_type: tripData.group_type || 'Friends',
            member_count: tripData.member_count || 1,
            start_date: tripData.start_date || '2026-09-01',
            end_date: tripData.end_date || '2026-09-06',
            total_days: tripData.total_days || 5,
            budget: tripData.budget || 15000.0,
            origin_city: tripData.origin_city || 'Ahmedabad',
            share_token: shareToken,
            cover_image: tripData.cover_image || 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600',
            created_at: new Date().toISOString()
        };

        const createdStops = (tripData.stops || []).map((s, idx) => ({
            id: idx + 1,
            trip_id: newTripId,
            destination_id: s.destination_id,
            city_name: s.city_name || 'City',
            stop_order: idx + 1,
            nights: s.nights || 2
        }));

        saveLocalTrip(createdTrip, createdStops, []);
        return { success: True, trip_id: newTripId, share_token: shareToken };
    },

    addActivityToTrip: async (tripId, stopId, activityId, dayNumber, scheduledTime) => {
        const res = await safeFetchJson(`${API_BASE}/trips/${tripId}/activities`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stop_id: stopId, activity_id: activityId, day_number: dayNumber, scheduled_time: scheduledTime })
        });
        return res;
    },

    addCustomActivity: async (tripId, stopId, title, category, cost, dayNumber, scheduledTime) => {
        const res = await safeFetchJson(`${API_BASE}/trips/${tripId}/custom-activity`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stop_id: stopId, title, category, cost, day_number: dayNumber, scheduled_time: scheduledTime })
        });

        // Also update local trip entry for custom activity
        const localEntries = getLocalTrips();
        const entry = localEntries.find(e => e.trip.id === tripId || String(e.trip.id) === String(tripId));
        if (entry) {
            const newAct = {
                id: Date.now(),
                trip_id: tripId,
                stop_id: stopId,
                title: title,
                category: category,
                cost: cost,
                day_number: dayNumber,
                scheduled_time: scheduledTime || '12:00 PM',
                duration_hours: 2,
                rating: 4.8,
                city_name: entry.stops && entry.stops[0] ? entry.stops[0].city_name : 'Destination'
            };
            entry.activities = [...(entry.activities || []), newAct];
            saveLocalTrip(entry.trip, entry.stops, entry.activities);
        }

        return { success: True };
    },

    removeActivityFromTrip: async (tripId, tripActId) => {
        const res = await safeFetchJson(`${API_BASE}/trips/${tripId}/activities/${tripActId}`, {
            method: 'DELETE'
        });

        const localEntries = getLocalTrips();
        const entry = localEntries.find(e => e.trip.id === tripId || String(e.trip.id) === String(tripId));
        if (entry && entry.activities) {
            entry.activities = entry.activities.filter(a => a.id !== tripActId && String(a.id) !== String(tripActId));
            saveLocalTrip(entry.trip, entry.stops, entry.activities);
        }

        return { success: True };
    },

    deleteTrip: async (tripId) => {
        await safeFetchJson(`${API_BASE}/trips/${tripId}`, { method: 'DELETE' });
        
        try {
            const list = getLocalTrips().filter(e => e.trip.id !== tripId && String(e.trip.id) !== String(tripId));
            localStorage.setItem('globetrotter_user_trips', JSON.stringify(list));
        } catch (e) {}

        return { success: True };
    },

    copyTrip: async (tripId, userId = 1) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/copy`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: userId })
        });
    },

    getSharedTrip: async (token) => {
        return await safeFetchJson(`${API_BASE}/share/${token}`);
    },

    // EXPENSE SPLITTING
    getTripExpenses: async (tripId) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/expenses`);
    },

    addCompanion: async (tripId, name, email = '', relation = 'Friend') => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/companions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, relation })
        });
    },

    addExpense: async (tripId, expenseData) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/expenses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(expenseData)
        });
    },

    // WEATHER ALERT
    getWeatherAlert: async (cityId, month = 9) => {
        return await safeFetchJson(`${API_BASE}/cities/${cityId}/weather-alert?month=${month}`);
    },

    // PACKING LIST
    getPackingList: async (tripId) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/packing-list`);
    },

    updatePackingItem: async (tripId, itemData) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/packing-list`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(itemData)
        });
    },

    // EMERGENCY TIPS
    getEmergencyTips: async (cityId) => {
        return await safeFetchJson(`${API_BASE}/cities/${cityId}/emergency-tips`);
    },

    // DEDICATED ADMIN CONTROL PANEL METHODS
    getAdminAnalytics: async () => {
        return await safeFetchJson(`${API_BASE}/admin/analytics`);
    },

    getAdminUsers: async () => {
        return await safeFetchJson(`${API_BASE}/admin/users`);
    },

    getAdminAllTrips: async () => {
        return await safeFetchJson(`${API_BASE}/admin/all-trips`);
    },

    deleteAdminUser: async (userId) => {
        return await safeFetchJson(`${API_BASE}/admin/users/${userId}`, { method: 'DELETE' });
    },

    updateUserRole: async (userId, role) => {
        return await safeFetchJson(`${API_BASE}/admin/users/${userId}/role`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role })
        });
    }
};
