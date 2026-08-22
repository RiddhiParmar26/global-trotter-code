// Dedicated Admin Control Panel Component (User Management & Master Trip Logs)

window.AdminDashboard = function AdminDashboard() {
    const [analytics, setAnalytics] = React.useState(null);
    const [users, setUsers] = React.useState([]);
    const [allTrips, setAllTrips] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [activeTab, setActiveTab] = React.useState('users'); // 'users' or 'trips' or 'analytics'

    const loadAdminData = React.useCallback(async () => {
        setLoading(true);
        try {
            const [analyticsRes, usersRes, tripsRes] = await Promise.all([
                window.GlobeAPI.getAdminAnalytics(),
                window.GlobeAPI.getAdminUsers(),
                window.GlobeAPI.getAdminAllTrips()
            ]);

            if (analyticsRes.success) setAnalytics(analyticsRes.analytics);
            if (usersRes.success) setUsers(usersRes.users);
            if (tripsRes.success) setAllTrips(tripsRes.trips);
        } catch (err) {
            console.error("Error loading admin data:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    React.useEffect(() => {
        loadAdminData();
    }, [loadAdminData]);

    const handleDeleteUser = async (userId, name) => {
        if (!confirm(`Are you sure you want to delete user "${name}"?`)) return;
        await window.GlobeAPI.deleteAdminUser(userId);
        loadAdminData();
    };

    const handleToggleRole = async (userId, currentRole) => {
        const newRole = currentRole === 'admin' ? 'user' : 'admin';
        await window.GlobeAPI.updateUserRole(userId, newRole);
        loadAdminData();
    };

    const handleDeleteTrip = async (tripId, title) => {
        if (!confirm(`Are you sure you want to delete trip "${title}"?`)) return;
        await window.GlobeAPI.deleteTrip(tripId);
        loadAdminData();
    };

    if (loading) {
        return (
            <div class="py-16 text-center text-slate-400 space-y-3">
                <div class="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p class="text-sm font-medium">Loading Admin Control Panel...</p>
            </div>
        );
    }

    return (
        <div class="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
            
            {/* Header Banner */}
            <div class="glass-panel border border-amber-500/30 rounded-3xl p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <span class="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-xs font-bold uppercase tracking-wider block mb-1">
                        <i class="fa-solid fa-shield-halved mr-1"></i> System Administration Control Center
                    </span>
                    <h2 class="text-2xl sm:text-3xl font-black font-display text-white">
                        Admin Management Console
                    </h2>
                    <p class="text-xs text-slate-400 mt-1">
                        Monitor registered user accounts, track created trip logs, and manage system roles.
                    </p>
                </div>

                <div class="flex items-center gap-2">
                    <button
                        onClick={loadAdminData}
                        class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                        <i class="fa-solid fa-rotate"></i> Refresh Data
                    </button>
                </div>
            </div>

            {/* Metric Summary Cards */}
            {analytics && (
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    
                    <div class="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                        <span class="text-xs font-bold text-slate-400 uppercase tracking-wider block">Registered Users</span>
                        <div class="flex items-center justify-between">
                            <span class="text-3xl font-black font-display text-white">{analytics.total_users}</span>
                            <div class="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-lg">
                                <i class="fa-solid fa-users"></i>
                            </div>
                        </div>
                        <span class="text-[11px] text-slate-500">Active User Accounts</span>
                    </div>

                    <div class="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                        <span class="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Trips Planned</span>
                        <div class="flex items-center justify-between">
                            <span class="text-3xl font-black font-display text-emerald-400">{analytics.total_trips}</span>
                            <div class="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg">
                                <i class="fa-solid fa-route"></i>
                            </div>
                        </div>
                        <span class="text-[11px] text-slate-500">Planned Across Platform</span>
                    </div>

                    <div class="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                        <span class="text-xs font-bold text-slate-400 uppercase tracking-wider block">Cities Catalog</span>
                        <div class="flex items-center justify-between">
                            <span class="text-3xl font-black font-display text-amber-400">{analytics.total_cities}</span>
                            <div class="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-lg">
                                <i class="fa-solid fa-city"></i>
                            </div>
                        </div>
                        <span class="text-[11px] text-slate-500">State & International Destinations</span>
                    </div>

                    <div class="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2">
                        <span class="text-xs font-bold text-slate-400 uppercase tracking-wider block">Activity Database</span>
                        <div class="flex items-center justify-between">
                            <span class="text-3xl font-black font-display text-brand-400">{analytics.total_activities}</span>
                            <div class="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center text-lg">
                                <i class="fa-solid fa-list-check"></i>
                            </div>
                        </div>
                        <span class="text-[11px] text-slate-500">Seeded & Custom Places</span>
                    </div>

                </div>
            )}

            {/* Admin Tabs */}
            <div class="flex items-center gap-2 border-b border-slate-800 pb-3">
                <button
                    onClick={() => setActiveTab('users')}
                    class={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeTab === 'users'
                            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                >
                    <i class="fa-solid fa-users"></i>
                    Registered Users ({users.length})
                </button>

                <button
                    onClick={() => setActiveTab('trips')}
                    class={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeTab === 'trips'
                            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                >
                    <i class="fa-solid fa-suitcase"></i>
                    Planned Trips Log ({allTrips.length})
                </button>
            </div>

            {/* TAB 1: REGISTERED USERS MANAGEMENT TABLE */}
            {activeTab === 'users' && (
                <div class="glass-panel border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-6 space-y-4">
                    <div class="flex items-center justify-between">
                        <h3 class="text-lg font-bold text-white font-display">User Accounts & Roles Directory</h3>
                        <span class="text-xs text-slate-400">Total Registered Users: {users.length}</span>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs text-slate-300">
                            <thead class="bg-slate-950 text-slate-400 uppercase font-bold border-b border-slate-800">
                                <tr>
                                    <th class="p-3">User ID</th>
                                    <th class="p-3">User Name</th>
                                    <th class="p-3">Email Address</th>
                                    <th class="p-3">Role</th>
                                    <th class="p-3">Trips Created</th>
                                    <th class="p-3">Registration Date</th>
                                    <th class="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-800/60">
                                {users.map(u => (
                                    <tr key={u.id} class="hover:bg-slate-900/50 transition-colors">
                                        <td class="p-3 font-mono font-bold text-slate-400">#{u.id}</td>
                                        <td class="p-3">
                                            <div class="flex items-center gap-2.5">
                                                <img src={u.avatar_url} alt={u.name} class="w-7 h-7 rounded-full object-cover border border-amber-500" />
                                                <span class="font-bold text-white">{u.name}</span>
                                            </div>
                                        </td>
                                        <td class="p-3 font-mono text-slate-300">{u.email}</td>
                                        <td class="p-3">
                                            <span class={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                                                u.role === 'admin' 
                                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' 
                                                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                            }`}>
                                                {u.role}
                                            </span>
                                        </td>
                                        <td class="p-3 font-bold text-white">{u.trips_count} Trips</td>
                                        <td class="p-3 text-slate-400">{u.created_at ? u.created_at.split(' ')[0] : '2026-08-22'}</td>
                                        <td class="p-3 text-right space-x-2">
                                            <button
                                                onClick={() => handleToggleRole(u.id, u.role)}
                                                class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold"
                                            >
                                                Switch Role
                                            </button>
                                            {u.email !== 'admin@globetrotter.io' && (
                                                <button
                                                    onClick={() => handleDeleteUser(u.id, u.name)}
                                                    class="px-2.5 py-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800 rounded-lg text-[10px] font-bold"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 2: PLANNED TRIPS MASTER LOG */}
            {activeTab === 'trips' && (
                <div class="glass-panel border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-6 space-y-4">
                    <div class="flex items-center justify-between">
                        <h3 class="text-lg font-bold text-white font-display">All Platform Trips Master Log</h3>
                        <span class="text-xs text-slate-400">Total Planned Trips: {allTrips.length}</span>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs text-slate-300">
                            <thead class="bg-slate-950 text-slate-400 uppercase font-bold border-b border-slate-800">
                                <tr>
                                    <th class="p-3">Trip ID</th>
                                    <th class="p-3">Trip Title</th>
                                    <th class="p-3">Created By</th>
                                    <th class="p-3">Duration</th>
                                    <th class="p-3">Budget</th>
                                    <th class="p-3">Group Type</th>
                                    <th class="p-3">Date Created</th>
                                    <th class="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-800/60">
                                {allTrips.map(t => (
                                    <tr key={t.id} class="hover:bg-slate-900/50 transition-colors">
                                        <td class="p-3 font-mono font-bold text-slate-400">#{t.id}</td>
                                        <td class="p-3 font-bold text-white">{t.title}</td>
                                        <td class="p-3">
                                            <span class="text-slate-200 font-semibold">{t.user_name}</span>
                                            <span class="text-[10px] text-slate-500 block">{t.user_email}</span>
                                        </td>
                                        <td class="p-3 text-slate-300">{t.total_days} Days</td>
                                        <td class="p-3 font-bold text-emerald-400">₹{t.budget}</td>
                                        <td class="p-3">
                                            <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                                                {t.group_type}
                                            </span>
                                        </td>
                                        <td class="p-3 text-slate-400">{t.created_at ? t.created_at.split(' ')[0] : '2026-08-22'}</td>
                                        <td class="p-3 text-right">
                                            <button
                                                onClick={() => handleDeleteTrip(t.id, t.title)}
                                                class="px-2.5 py-1 bg-red-950/60 hover:bg-red-900 text-red-300 border border-red-800 rounded-lg text-[10px] font-bold"
                                            >
                                                Delete Trip
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

        </div>
    );
};
