// CityActivities Component (With Manual Custom Activity Builder)

window.CityActivities = function CityActivities({ city, trip, onRefreshTrip }) {
    const [activities, setActivities] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [categoryFilter, setCategoryFilter] = React.useState('All');
    const [showCustomModal, setShowCustomModal] = React.useState(false);

    const [title, setTitle] = React.useState('');
    const [category, setCategory] = React.useState('Sightseeing');
    const [cost, setCost] = React.useState('15');
    const [dayNumber, setDayNumber] = React.useState(1);

    const loadActivities = React.useCallback(async () => {
        if (!city) return;
        setLoading(true);
        try {
            const data = await window.GlobeAPI.getActivities(city.id, categoryFilter);
            if (data.success) {
                setActivities(data.activities);
            }
        } catch (err) {
            console.error("Error loading activities:", err);
        } finally {
            setLoading(false);
        }
    }, [city, categoryFilter]);

    React.useEffect(() => {
        loadActivities();
    }, [loadActivities]);

    const handleAddCustomActivity = async (e) => {
        e.preventDefault();
        if (!title || !trip) return;
        await window.GlobeAPI.addCustomActivity(
            trip.id,
            null,
            title,
            category,
            parseFloat(cost) || 0,
            dayNumber,
            '01:00 PM'
        );
        setTitle('');
        setShowCustomModal(false);
        if (onRefreshTrip) onRefreshTrip();
    };

    if (!city) return null;

    return (
        <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 shadow-2xl space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                    <h3 class="text-xl font-bold font-display text-white">Activities & Places in {city.name}</h3>
                    <p class="text-xs text-slate-400">Explore suggested activities or manually add your own custom place.</p>
                </div>

                <div class="flex items-center gap-3">
                    <button
                        onClick={() => setShowCustomModal(true)}
                        class="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs shadow-md"
                    >
                        ➕ Add Custom Activity
                    </button>
                </div>
            </div>

            {loading ? (
                <div class="py-8 text-center text-slate-400 text-xs">Loading activities...</div>
            ) : (
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {activities.map(act => (
                        <div key={act.id} class="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex justify-between items-center text-xs">
                            <div>
                                <h4 class="font-bold text-white text-sm">{act.title}</h4>
                                <p class="text-slate-400 text-[11px] mt-0.5">{act.category} • Rating: ⭐ {act.rating}</p>
                            </div>
                            <span class="font-bold text-emerald-400 font-mono text-sm">${act.cost}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Custom Modal */}
            {showCustomModal && (
                <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
                        <h4 class="font-bold text-white text-base">➕ Add Custom Activity</h4>
                        <form onSubmit={handleAddCustomActivity} class="space-y-3 text-xs">
                            <div>
                                <label class="text-slate-300 font-semibold block mb-1">Title</label>
                                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Category</label>
                                    <select value={category} onChange={(e) => setCategory(e.target.value)} class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white">
                                        <option value="Sightseeing">Sightseeing</option>
                                        <option value="Food">Food</option>
                                        <option value="Adventure">Adventure</option>
                                        <option value="Transport">Transport</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Cost ($)</label>
                                    <input type="number" value={cost} onChange={(e) => setCost(e.target.value)} class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" />
                                </div>
                            </div>

                            <div class="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowCustomModal(false)} class="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-xl">Cancel</button>
                                <button type="submit" class="px-4 py-1.5 bg-brand-500 text-slate-950 font-bold rounded-xl">Add</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};
