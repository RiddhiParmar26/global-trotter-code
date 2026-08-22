// ItineraryBuilder Component (With Precise Activity Binding & Multi-Member Group Ticket Pricing)

window.ItineraryBuilder = function ItineraryBuilder({ trip, stops, activities, currency = 'INR', onRefreshTrip, onOpenShareExport }) {
    const [selectedDay, setSelectedDay] = React.useState(1);
    const [draggedIndex, setDraggedIndex] = React.useState(null);
    
    // Custom Activity Modal State
    const [showCustomModal, setShowCustomModal] = React.useState(false);
    const [customTitle, setCustomTitle] = React.useState('');
    const [customCategory, setCustomCategory] = React.useState('Sightseeing');
    const [customCost, setCustomCost] = React.useState('500');
    const [customTime, setCustomTime] = React.useState('11:00 AM');
    const [customStopId, setCustomStopId] = React.useState(stops.length > 0 ? stops[0].id : '');

    // Suggestions Modal State
    const [showSuggestionsModal, setShowSuggestionsModal] = React.useState(false);
    const [citySuggestions, setCitySuggestions] = React.useState([]);
    const [loadingSuggestions, setLoadingSuggestions] = React.useState(false);
    const [suggestionCityFilter, setSuggestionCityFilter] = React.useState('All');

    const memberCount = trip ? (trip.member_count || 1) : 1;

    // Compute active city stop governing selectedDay
    const activeStopForDay = React.useMemo(() => {
        if (!stops || stops.length === 0) return null;
        let dayCounter = 1;
        for (let i = 0; i < stops.length; i++) {
            const stop = stops[i];
            const stopDays = (i === stops.length - 1) 
                ? Math.max(1, (trip ? trip.total_days : 5) - dayCounter + 1)
                : Math.max(1, stop.nights || 1);
            if (selectedDay >= dayCounter && selectedDay < dayCounter + stopDays) {
                return stop;
            }
            dayCounter += stopDays;
        }
        return stops[0];
    }, [stops, selectedDay, trip]);

    React.useEffect(() => {
        if (activeStopForDay) {
            setCustomStopId(activeStopForDay.id);
        }
    }, [activeStopForDay]);

    // Handle Manual Custom Activity Addition
    const handleAddCustomActivity = async (e) => {
        e.preventDefault();
        if (!customTitle || !trip) return;
        
        try {
            const res = await window.GlobeAPI.addCustomActivity(
                trip.id,
                customStopId || (activeStopForDay ? activeStopForDay.id : stops[0].id),
                customTitle,
                customCategory,
                parseFloat(customCost) || 0,
                selectedDay,
                customTime
            );
            if (res.success) {
                setCustomTitle('');
                setShowCustomModal(false);
                onRefreshTrip();
            }
        } catch (err) {
            console.error("Failed to add custom activity:", err);
        }
    };

    // Load suggestions for ALL cities in the trip
    const handleOpenSuggestions = async () => {
        if (!stops || stops.length === 0) return;
        setShowSuggestionsModal(true);
        setLoadingSuggestions(true);
        setSuggestionCityFilter('All');
        try {
            let combined = [];
            for (const stop of stops) {
                const res = await window.GlobeAPI.getActivities(stop.destination_id);
                if (res.success && res.activities.length > 0) {
                    const tagged = res.activities.map(a => ({ 
                        ...a, 
                        stop_id: stop.id, 
                        city_name: stop.city_name,
                        destination_id: stop.destination_id
                    }));
                    combined = [...combined, ...tagged];
                }
            }
            setCitySuggestions(combined);
        } catch (err) {
            console.error("Failed to load multi-city activity suggestions:", err);
        } finally {
            setLoadingSuggestions(false);
        }
    };

    const handleAddSuggestedActivity = async (act) => {
        if (!trip || !stops || stops.length === 0) return;
        const targetStopId = act.stop_id || (activeStopForDay ? activeStopForDay.id : stops[0].id);
        await window.GlobeAPI.addActivityToTrip(trip.id, targetStopId, act.id, selectedDay, '02:30 PM');
        setShowSuggestionsModal(false);
        onRefreshTrip();
    };

    const handleRemoveActivity = async (actId) => {
        if (!trip) return;
        await window.GlobeAPI.removeActivityFromTrip(trip.id, actId);
        onRefreshTrip();
    };

    // MOVE UP / DOWN REORDERING HANDLERS
    const handleMoveActivity = (index, direction) => {
        const dayActs = activities.filter(a => a.day_number === selectedDay);
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= dayActs.length) return;

        const updated = [...dayActs];
        const temp = updated[index];
        updated[index] = updated[targetIndex];
        updated[targetIndex] = temp;

        onRefreshTrip();
    };

    // DRAG AND DROP HANDLERS
    const handleDragStart = (index) => {
        setDraggedIndex(index);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const handleDrop = (dropIndex) => {
        if (draggedIndex === null || draggedIndex === dropIndex) return;
        handleMoveActivity(draggedIndex, dropIndex > draggedIndex ? 'down' : 'up');
        setDraggedIndex(null);
    };

    if (!trip) {
        return (
            <div class="py-16 text-center text-slate-400 space-y-4">
                <i class="fa-solid fa-route text-4xl text-slate-600"></i>
                <h3 class="text-lg font-bold text-white">No Active Trip Loaded</h3>
                <p class="text-xs text-slate-500 max-w-sm mx-auto">Select or create a trip from the State Explorer or My Trips dashboard to build your day-by-day itinerary.</p>
            </div>
        );
    }

    const dayActivities = activities.filter(a => a.day_number === selectedDay);
    const dayTotalCost = dayActivities.reduce((sum, a) => sum + ((a.cost || 0) * memberCount), 0);

    // Filter suggestions by city filter tab
    const filteredSuggestions = citySuggestions.filter(act => {
        if (suggestionCityFilter === 'All') return true;
        return act.city_name === suggestionCityFilter;
    });

    return (
        <div class="space-y-6">
            
            {/* Header Banner */}
            <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <span class="px-3 py-1 bg-brand-500/20 text-brand-400 border border-brand-500/30 rounded-full text-xs font-bold uppercase tracking-wider block mb-1">
                        <i class="fa-solid fa-route mr-1"></i> Interactive Itinerary Builder
                    </span>
                    <h2 class="text-2xl sm:text-3xl font-black font-display text-white">{trip.title}</h2>
                    <p class="text-xs text-slate-400 mt-1">
                        {trip.total_days} Days • {memberCount} Members • Budget: {window.formatCurrency(trip.budget, currency)} • Group: {trip.group_type}
                    </p>
                </div>

                <div class="flex items-center gap-3">
                    <button
                        onClick={handleOpenSuggestions}
                        class="px-4 py-2.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                        <i class="fa-solid fa-lightbulb"></i> Activity Suggestions ({stops.length} Cities)
                    </button>

                    <button
                        onClick={() => setShowCustomModal(true)}
                        class="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-brand-500/20 flex items-center gap-1.5"
                    >
                        <i class="fa-solid fa-plus font-black"></i> ➕ Add Custom Activity
                    </button>

                    <button
                        onClick={onOpenShareExport}
                        class="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                        <i class="fa-solid fa-share-nodes text-indigo-400"></i> Share / Export
                    </button>
                </div>
            </div>

            {/* Smart Feature 1: Multi-User Expense Splitter Module */}
            <window.ExpenseSplitter trip={trip} currency={currency} />

            {/* Smart Feature 2 & 5: Weather Alert & Emergency Tips Hub */}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeStopForDay && (
                    <window.WeatherAlertBadge cityId={activeStopForDay.destination_id} />
                )}
                {activeStopForDay && (
                    <window.EmergencyTipsHub cityId={activeStopForDay.destination_id} />
                )}
            </div>

            {/* Smart Feature 3 & 4: Packing List & AI Route Optimizer */}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <window.SmartPackingList trip={trip} />
                <window.RouteOptimizer trip={trip} activeDay={selectedDay} onRouteOptimized={onRefreshTrip} />
            </div>

            {/* Day Selector Tabs & Drag-and-Drop Timeline */}
            <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 shadow-2xl space-y-6">
                
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                        <div class="flex items-center gap-2 mb-1">
                            <h3 class="text-lg font-bold font-display text-white flex items-center gap-2">
                                <i class="fa-regular fa-calendar-check text-brand-400"></i>
                                Day {selectedDay} Timeline
                            </h3>
                            {activeStopForDay && (
                                <span class="px-3 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-xs font-bold flex items-center gap-1">
                                    📍 {activeStopForDay.city_name} Stop
                                </span>
                            )}
                        </div>
                        <p class="text-xs text-slate-400">Click ⬆ / ⬇ or drag cards to reorder schedule.</p>
                    </div>

                    {/* Day Selector Tabs */}
                    <div class="flex items-center gap-1 overflow-x-auto pb-1 max-w-md scrollbar-thin">
                        {Array.from({ length: trip.total_days }, (_, i) => i + 1).map(dayNum => (
                            <button
                                key={dayNum}
                                onClick={() => setSelectedDay(dayNum)}
                                class={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex-shrink-0 ${
                                    selectedDay === dayNum
                                        ? 'bg-brand-500 text-slate-950 border-brand-500 shadow'
                                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                                }`}
                            >
                                Day {dayNum}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Day Summary Stats Bar with Dedicated "➕ Add Activity to Day X" Button */}
                <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                        <span class="text-slate-300 font-semibold block">
                            Day {selectedDay} Schedule ({dayActivities.length} Activities in {activeStopForDay ? activeStopForDay.city_name : 'Destination'})
                        </span>
                        <span class="font-extrabold font-mono text-emerald-400 text-sm">
                            Day Ticket Total ({memberCount} Members): {window.formatCurrency(dayTotalCost, currency)}
                        </span>
                    </div>

                    <div class="flex items-center gap-2">
                        <button 
                            onClick={handleOpenSuggestions}
                            class="px-3.5 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5"
                        >
                            <i class="fa-solid fa-lightbulb"></i> All Cities Suggestions
                        </button>

                        <button 
                            onClick={() => setShowCustomModal(true)}
                            class="px-3.5 py-2 bg-brand-500 hover:bg-brand-600 text-slate-950 rounded-xl text-xs font-bold shadow flex items-center gap-1.5"
                        >
                            <i class="fa-solid fa-plus font-black"></i> ➕ Add Activity to Day {selectedDay}
                        </button>
                    </div>
                </div>

                {/* Day Activities Timeline List with Move UP/DOWN & Drag/Drop */}
                {dayActivities.length === 0 ? (
                    <div class="py-12 text-center text-slate-500 space-y-3">
                        <i class="fa-solid fa-location-arrow text-3xl text-slate-700"></i>
                        <p class="text-xs">No activities scheduled for Day {selectedDay} in {activeStopForDay ? activeStopForDay.city_name : 'destination'} yet.</p>
                        <div class="flex justify-center gap-3 pt-1">
                            <button 
                                onClick={handleOpenSuggestions}
                                class="px-3.5 py-2 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold"
                            >
                                Browse All Cities Suggestions
                            </button>
                            <button 
                                onClick={() => setShowCustomModal(true)}
                                class="px-3.5 py-2 bg-brand-500 text-slate-950 rounded-xl text-xs font-bold"
                            >
                                ➕ Add Activity to Day {selectedDay}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div class="space-y-3">
                        {dayActivities.map((act, idx) => (
                            <div 
                                key={act.id || idx}
                                draggable
                                onDragStart={() => handleDragStart(idx)}
                                onDragOver={handleDragOver}
                                onDrop={() => handleDrop(idx)}
                                class="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between gap-4 hover:border-slate-700 transition-all cursor-move group"
                            >
                                <div class="flex items-center gap-3">
                                    
                                    {/* UP / DOWN MOVE BUTTONS */}
                                    <div class="flex flex-col gap-0.5">
                                        <button 
                                            disabled={idx === 0}
                                            onClick={() => handleMoveActivity(idx, 'up')}
                                            class="w-6 h-5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 text-[10px] flex items-center justify-center"
                                        >
                                            ▲
                                        </button>
                                        <button 
                                            disabled={idx === dayActivities.length - 1}
                                            onClick={() => handleMoveActivity(idx, 'down')}
                                            class="w-6 h-5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 text-[10px] flex items-center justify-center"
                                        >
                                            ▼
                                        </button>
                                    </div>

                                    <span class="px-2.5 py-1 bg-slate-900 border border-slate-800 text-brand-400 font-mono font-bold text-xs rounded-xl">
                                        {act.scheduled_time || '10:00 AM'}
                                    </span>

                                    <div>
                                        <h4 class="font-bold text-white text-sm flex items-center gap-2">
                                            {act.title}
                                            <span class="text-[10px] px-2 py-0.5 rounded bg-brand-500/20 text-brand-400 border border-brand-500/30">
                                                {act.category}
                                            </span>
                                        </h4>
                                        <p class="text-xs text-slate-400 mt-0.5">
                                            📍 {act.city_name} • Duration: {act.duration_hours || 2}h
                                        </p>
                                    </div>
                                </div>

                                <div class="flex items-center gap-3">
                                    <span class="font-bold font-mono text-emerald-400 text-sm">
                                        {window.formatCurrency((act.cost || 0) * memberCount, currency)}
                                    </span>
                                    <button
                                        onClick={() => handleRemoveActivity(act.id)}
                                        class="w-7 h-7 rounded-lg bg-slate-900 hover:bg-red-950 text-slate-500 hover:text-red-400 border border-slate-800 flex items-center justify-center text-xs transition-colors"
                                        title="Remove Activity"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

            </div>

            {/* MODAL 1: MANUAL CUSTOM ACTIVITY BUILDER */}
            {showCustomModal && (
                <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
                        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                            <h4 class="font-bold text-white text-base">➕ Add Custom Activity to Day {selectedDay}</h4>
                            <button onClick={() => setShowCustomModal(false)} class="text-slate-400 hover:text-white">✕</button>
                        </div>

                        <form onSubmit={handleAddCustomActivity} class="space-y-3 text-xs">
                            <div>
                                <label class="text-slate-300 font-semibold block mb-1">Place / Activity Title</label>
                                <input 
                                    type="text" 
                                    required
                                    placeholder="e.g. Laxmi Vilas Palace Tour" 
                                    value={customTitle}
                                    onChange={(e) => setCustomTitle(e.target.value)}
                                    class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                                />
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Category</label>
                                    <select
                                        value={customCategory}
                                        onChange={(e) => setCustomCategory(e.target.value)}
                                        class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                                    >
                                        <option value="Sightseeing">Sightseeing</option>
                                        <option value="Food">Food & Dining</option>
                                        <option value="Adventure">Adventure</option>
                                        <option value="Transport">Transport</option>
                                        <option value="Stay">Stay & Hotel</option>
                                    </select>
                                </div>

                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Cost ({window.CURRENCIES[currency]?.symbol || '₹'})</label>
                                    <input 
                                        type="number" 
                                        step="1"
                                        placeholder="500" 
                                        value={customCost}
                                        onChange={(e) => setCustomCost(e.target.value)}
                                        class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Scheduled Time</label>
                                    <input 
                                        type="text" 
                                        placeholder="11:00 AM" 
                                        value={customTime}
                                        onChange={(e) => setCustomTime(e.target.value)}
                                        class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Assign to Day</label>
                                    <select
                                        value={selectedDay}
                                        onChange={(e) => setSelectedDay(parseInt(e.target.value))}
                                        class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                                    >
                                        {Array.from({ length: trip.total_days }, (_, i) => i + 1).map(d => (
                                            <option key={d} value={d}>Day {d}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div class="flex justify-end gap-2 pt-3 border-t border-slate-800">
                                <button type="button" onClick={() => setShowCustomModal(false)} class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold">Cancel</button>
                                <button type="submit" class="px-5 py-2 bg-brand-500 text-slate-950 font-bold rounded-xl text-xs">Save & Add to Day {selectedDay}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL 2: BROWSE MULTI-CITY COMBINED ACTIVITY SUGGESTIONS */}
            {showSuggestionsModal && (
                <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div class="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col">
                        
                        {/* Header */}
                        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div>
                                <h4 class="font-bold text-white text-base flex items-center gap-2">
                                    <i class="fa-solid fa-lightbulb text-amber-400"></i>
                                    Multi-City Activity Suggestions for Day {selectedDay}
                                </h4>
                                <p class="text-xs text-slate-400">Browsing places across all cities included in your trip</p>
                            </div>
                            <button onClick={() => setShowSuggestionsModal(false)} class="text-slate-400 hover:text-white">✕</button>
                        </div>

                        {/* City Filter Tabs inside Suggestions Modal */}
                        <div class="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800">
                            <button
                                onClick={() => setSuggestionCityFilter('All')}
                                class={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                    suggestionCityFilter === 'All'
                                        ? 'bg-brand-500 text-slate-950 border-brand-500 shadow'
                                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                                }`}
                            >
                                🌟 All Trip Cities ({citySuggestions.length})
                            </button>
                            {stops.map(st => (
                                <button
                                    key={st.id}
                                    onClick={() => setSuggestionCityFilter(st.city_name)}
                                    class={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                                        suggestionCityFilter === st.city_name
                                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow'
                                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                                    }`}
                                >
                                    📍 {st.city_name}
                                </button>
                            ))}
                        </div>

                        {/* Suggestions List */}
                        <div class="flex-1 overflow-y-auto space-y-3 pr-1">
                            {loadingSuggestions ? (
                                <div class="py-8 text-center text-slate-400 text-xs">Loading recommended activities for all trip cities...</div>
                            ) : filteredSuggestions.length === 0 ? (
                                <div class="py-8 text-center text-slate-500 text-xs">No activity suggestions found for this city filter. Use "Add Custom Activity" to add custom places!</div>
                            ) : (
                                filteredSuggestions.map(act => (
                                    <div key={act.id} class="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 hover:border-slate-700 transition-all">
                                        <div>
                                            <div class="flex items-center gap-2">
                                                <h5 class="font-bold text-white text-sm">{act.title}</h5>
                                                <span class="text-[10px] bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded font-bold">
                                                    📍 {act.city_name}
                                                </span>
                                            </div>
                                            <p class="text-xs text-slate-400 mt-1">{act.category} • Rating: ⭐ {act.rating} • {act.description}</p>
                                        </div>

                                        <div class="flex items-center gap-3">
                                            <span class="font-bold text-emerald-400 text-xs font-mono">
                                                {window.formatCurrency((act.cost || 0) * memberCount, currency)}
                                            </span>
                                            <button
                                                onClick={() => handleAddSuggestedActivity(act)}
                                                class="px-3.5 py-1.5 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs shadow-md flex-shrink-0"
                                            >
                                                + Add to Day {selectedDay}
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};
