// Globe Trotter API Client Service + Smart Port Auto-Routing & Multi-Currency Conversion Engine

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

// Safe Fetch JSON Helper to prevent "Unexpected end of JSON input" errors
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
            error: 'Cannot connect to Python server. Please open terminal and run "python app.py" on http://127.0.0.1:5000!' 
        };
    }
}

window.GlobeAPI = {
    // Auth
    login: async (email, password) => {
        return await safeFetchJson(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
    },

    register: async (name, email, password) => {
        return await safeFetchJson(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
    },

    updateProfile: async (userData) => {
        return await safeFetchJson(`${API_BASE}/auth/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });
    },

    // Destinations (Accepts origin_city and members count)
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

    // Trips
    getUserTrips: async (userId = 1) => {
        return await safeFetchJson(`${API_BASE}/trips?user_id=${userId}`);
    },

    getTripDetails: async (tripId) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}`);
    },

    createTrip: async (tripData) => {
        return await safeFetchJson(`${API_BASE}/trips`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(tripData)
        });
    },

    addActivityToTrip: async (tripId, stopId, activityId, dayNumber, scheduledTime) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/activities`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stop_id: stopId, activity_id: activityId, day_number: dayNumber, scheduled_time: scheduledTime })
        });
    },

    addCustomActivity: async (tripId, stopId, title, category, cost, dayNumber, scheduledTime) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/custom-activity`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stop_id: stopId, title, category, cost, day_number: dayNumber, scheduled_time: scheduledTime })
        });
    },

    removeActivityFromTrip: async (tripId, tripActId) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}/activities/${tripActId}`, {
            method: 'DELETE'
        });
    },

    deleteTrip: async (tripId) => {
        return await safeFetchJson(`${API_BASE}/trips/${tripId}`, {
            method: 'DELETE'
        });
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
