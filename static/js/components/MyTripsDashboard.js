// MyTripsDashboard Component (With Live Ongoing vs Completed Status Badges & Trip Filters)

window.MyTripsDashboard = function MyTripsDashboard({ user, onSelectTrip, onNewTrip }) {
    const [trips, setTrips] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [statusFilter, setStatusFilter] = React.useState('All');

    const loadTrips = React.useCallback(async () => {
        setLoading(true);
        try {
            const data = await window.GlobeAPI.getUserTrips(user ? user.id : 1);
            if (data.success) {
                setTrips(data.trips);
            }
        } catch (err) {
            console.error("Failed to load user trips:", err);
        } finally {
            setLoading(false);
        }
    }, [user]);

    React.useEffect(() => {
        loadTrips();
    }, [loadTrips]);

    const handleDeleteTrip = async (e, tripId) => {
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this trip itinerary?")) {
            await window.GlobeAPI.deleteTrip(tripId);
            loadTrips();
        }
    };

    // Calculate Trip Status (Ongoing, Upcoming, Completed) based on dates
    const getTripStatus = (startDateStr, endDateStr) => {
        if (!startDateStr) return { status: 'Upcoming', badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40', icon: 'fa-solid fa-clock' };
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const start = new Date(startDateStr);
        start.setHours(0, 0, 0, 0);

        const end = endDateStr ? new Date(endDateStr) : new Date(start.getTime() + 4 * 86400000);
        end.setHours(23, 59, 59, 999);

        if (today >= start && today <= end) {
            return { status: 'Ongoing', label: '🟢 Ongoing / Active', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: 'fa-solid fa-circle-dot text-emerald-400 animate-pulse' };
        } else if (today < start) {
            return { status: 'Upcoming', label: '🔵 Upcoming', badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40', icon: 'fa-solid fa-calendar-days' };
        } else {
            return { status: 'Completed', label: '⚪ Completed', badge: 'bg-slate-800 text-slate-400 border-slate-700', icon: 'fa-solid fa-circle-check text-slate-400' };
        }
    };

    const tripsWithStatus = trips.map(t => ({
        ...t,
        statusInfo: getTripStatus(t.start_date, t.end_date)
    }));

    const filteredTrips = tripsWithStatus.filter(t => {
        if (statusFilter === 'All') return true;
        return t.statusInfo.status === statusFilter;
    });

    const ongoingCount = tripsWithStatus.filter(t => t.statusInfo.status === 'Ongoing').length;
    const upcomingCount = tripsWithStatus.filter(t => t.statusInfo.status === 'Upcoming').length;
    const completedCount = tripsWithStatus.filter(t => t.statusInfo.status === 'Completed').length;

    return (
        <div class="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
            
            {/* Header */}
            <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <span class="px-3 py-1 bg-brand-500/20 text-brand-400 border border-brand-500/30 rounded-full text-xs font-bold uppercase tracking-wider block mb-1">
                        Personal Account Dashboard
                    </span>
                    <h2 class="text-2xl sm:text-3xl font-black font-display text-white">
                        My Saved Trip Itineraries
                    </h2>
                    <p class="text-xs text-slate-400 mt-1">
                        Welcome back, <strong class="text-white">{user ? user.name : 'Traveler'}</strong>! Manage your ongoing, upcoming, and completed travel plans.
                    </p>
                </div>

                <button
                    onClick={onNewTrip}
                    class="px-5 py-3 bg-brand-500 hover:bg-brand-600 text-slate-950 font-black rounded-2xl text-xs shadow-lg shadow-brand-500/20 flex items-center gap-2"
                >
                    <i class="fa-solid fa-plus font-black"></i> Plan New Trip
                </button>
            </div>

            {/* Status Counter & Filter Tabs */}
            <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                
                {/* Stats */}
                <div class="flex items-center gap-4 text-xs font-bold">
                    <span class="text-slate-300">Total: <strong class="text-white">{trips.length}</strong></span>
                    <span class="text-emerald-400">🟢 Ongoing: {ongoingCount}</span>
                    <span class="text-indigo-400">🔵 Upcoming: {upcomingCount}</span>
                    <span class="text-slate-400">⚪ Completed: {completedCount}</span>
                </div>

                {/* Status Filter Tabs */}
                <div class="flex items-center gap-1 overflow-x-auto pb-1">
                    {[
                        { id: 'All', label: `All Trips (${trips.length})` },
                        { id: 'Ongoing', label: `🟢 Ongoing (${ongoingCount})` },
                        { id: 'Upcoming', label: `🔵 Upcoming (${upcomingCount})` },
                        { id: 'Completed', label: `⚪ Completed (${completedCount})` }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setStatusFilter(tab.id)}
                            class={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex-shrink-0 ${
                                statusFilter === tab.id
                                    ? 'bg-brand-500 text-slate-950 border-brand-500 shadow'
                                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

            </div>

            {/* Trips Grid */}
            {loading ? (
                <div class="py-16 text-center text-slate-400 space-y-3">
                    <div class="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p class="text-xs">Fetching your saved trip itineraries...</p>
                </div>
            ) : filteredTrips.length === 0 ? (
                <div class="py-16 text-center text-slate-500 space-y-4 glass-panel border border-slate-800 rounded-3xl p-8">
                    <i class="fa-solid fa-suitcase-rolling text-4xl text-slate-700"></i>
                    <h3 class="text-base font-bold text-white">No Trips Found in "{statusFilter}" Status</h3>
                    <p class="text-xs text-slate-400 max-w-sm mx-auto">Click below to start building your custom multi-city itinerary!</p>
                    <button onClick={onNewTrip} class="px-5 py-2.5 bg-brand-500 text-slate-950 font-bold rounded-xl text-xs">
                        + Plan New Trip
                    </button>
                </div>
            ) : (
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredTrips.map(t => (
                        <div
                            key={t.id}
                            onClick={() => onSelectTrip(t.id)}
                            class="glass-panel rounded-3xl p-5 border border-slate-800 hover:border-slate-700 transition-all cursor-pointer space-y-4 shadow-xl hover:-translate-y-1 group"
                        >
                            {/* Image Header with Live Status Badge */}
                            <div class="relative h-40 rounded-2xl overflow-hidden shadow-md">
                                <img src={t.cover_image} alt={t.title} class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                
                                {/* LIVE STATUS BADGE */}
                                <span class={`absolute top-3 right-3 text-xs font-extrabold px-3 py-1 rounded-full border shadow flex items-center gap-1.5 ${t.statusInfo.badge}`}>
                                    <i class={t.statusInfo.icon}></i>
                                    {t.statusInfo.label}
                                </span>

                                {/* Group Badge */}
                                <span class="absolute bottom-3 left-3 bg-slate-950/90 text-amber-300 font-bold text-xs px-3 py-1 rounded-xl border border-slate-700">
                                    👥 {t.group_type} ({t.member_count || 1} Member{t.member_count > 1 ? 's' : ''})
                                </span>
                            </div>

                            {/* Details */}
                            <div>
                                <h3 class="text-lg font-bold text-white line-clamp-1 group-hover:text-brand-400 transition-colors">
                                    {t.title}
                                </h3>
                                <p class="text-xs text-slate-400 mt-1 flex items-center gap-2">
                                    <span>🗓️ {t.total_days} Days ({t.start_date || 'Oct 01'} ➔ {t.end_date || 'Oct 05'})</span>
                                </p>
                            </div>

                            {/* Stats */}
                            <div class="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center justify-between text-xs font-mono">
                                <div>
                                    <span class="text-slate-400 text-[10px] block font-sans">Origin</span>
                                    <strong class="text-amber-400 font-sans">📍 {t.origin_city || 'Ahmedabad'}</strong>
                                </div>
                                <div class="text-right">
                                    <span class="text-slate-400 text-[10px] block font-sans">Budget</span>
                                    <strong class="text-emerald-400">₹{t.budget}</strong>
                                </div>
                            </div>

                            {/* Actions */}
                            <div class="pt-2 border-t border-slate-800 flex items-center justify-between">
                                <span class="text-xs text-brand-400 font-bold flex items-center gap-1">
                                    View & Edit Itinerary ➔
                                </span>
                                <button
                                    onClick={(e) => handleDeleteTrip(e, t.id)}
                                    class="w-7 h-7 rounded-lg bg-slate-900 hover:bg-red-950 text-slate-500 hover:text-red-400 border border-slate-800 flex items-center justify-center text-xs"
                                    title="Delete Trip"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

        </div>
    );
};
