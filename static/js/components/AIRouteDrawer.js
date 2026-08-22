// AI Route Drawer Component (With Dynamic N-Member Group Costs & Distance Breakdown)

window.AIRouteDrawer = function AIRouteDrawer({ city, totalDays, totalBudget, currency = 'INR', originCity = 'Ahmedabad', members = 3, onClose, onSelectRoute }) {
    const [routes, setRoutes] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [routeScope, setRouteScope] = React.useState('intercity');

    const loadRoutes = React.useCallback(async () => {
        if (!city) return;
        setLoading(true);
        try {
            const data = await window.GlobeAPI.suggestAIRoutes(city.id, totalDays, totalBudget, 'Friends', routeScope, originCity, members);
            if (data.success) {
                setRoutes(data.routes);
            }
        } catch (err) {
            console.error("Failed to load AI routes:", err);
        } finally {
            setLoading(false);
        }
    }, [city, totalDays, totalBudget, routeScope, originCity, members]);

    React.useEffect(() => {
        loadRoutes();
    }, [loadRoutes]);

    if (!city) return null;

    return (
        <div class="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-md animate-fade-in">
            <div class="w-full max-w-xl h-full bg-[#08131a] border-l border-emerald-500/30 p-6 sm:p-8 space-y-6 overflow-y-auto flex flex-col justify-between shadow-2xl">
                
                <div class="space-y-6">
                    {/* Header */}
                    <div class="flex items-center justify-between border-b border-slate-800 pb-4">
                        <div>
                            <span class="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-full text-[11px] font-bold uppercase tracking-wider block mb-1">
                                Starting From 📍 {originCity} • {members} Members
                            </span>
                            <h3 class="text-2xl font-black font-display text-white">
                                AI Travel Routes for {city.name}
                            </h3>
                            <p class="text-xs text-slate-400 mt-0.5">
                                {totalDays} Days • Total Group Budget: {window.formatCurrency(totalBudget, currency)}
                            </p>
                        </div>
                        <button onClick={onClose} class="w-8 h-8 rounded-full bg-slate-900 text-slate-400 hover:text-white flex items-center justify-center border border-slate-800">
                            ✕
                        </button>
                    </div>

                    {/* Scope Selector */}
                    <div class="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs">
                        <button
                            onClick={() => setRouteScope('intercity')}
                            class={`py-2 rounded-xl font-bold transition-all ${
                                routeScope === 'intercity'
                                    ? 'bg-brand-500 text-slate-950 shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Inter-City (Within State)
                        </button>
                        <button
                            onClick={() => setRouteScope('interstate')}
                            class={`py-2 rounded-xl font-bold transition-all ${
                                routeScope === 'interstate'
                                    ? 'bg-brand-500 text-slate-950 shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            Inter-State Route
                        </button>
                    </div>

                    {/* Routes List */}
                    {loading ? (
                        <div class="py-16 text-center text-slate-400 space-y-3">
                            <div class="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                            <p class="text-xs">Generating distance-based transit itineraries for {members} members from {originCity}...</p>
                        </div>
                    ) : (
                        <div class="space-y-4">
                            {routes.map(r => (
                                <div key={r.id} class="bg-slate-950 p-5 rounded-3xl border border-slate-800 space-y-4 hover:border-slate-700 transition-all shadow-xl">
                                    <div class="flex items-center justify-between">
                                        <span class={`px-3 py-1 rounded-full text-xs font-bold border ${r.badge_color}`}>
                                            {r.tag}
                                        </span>
                                        <span class={`text-xs font-bold ${r.within_budget ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {r.within_budget ? '✓ Within Budget' : 'Over Budget'}
                                        </span>
                                    </div>

                                    <div>
                                        <h4 class="font-bold text-white text-base">{r.name}</h4>
                                        <p class="text-xs text-slate-400 mt-1">{r.description}</p>
                                    </div>

                                    {/* Itemized Cost Breakdown */}
                                    <div class="bg-slate-900 p-3 rounded-2xl border border-slate-800 space-y-1 text-xs text-slate-300">
                                        <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Cost Breakdown for {members} Members from {originCity}</span>
                                        <div class="grid grid-cols-2 gap-1 text-[11px]">
                                            <span>🚆 Transit: <strong>{window.formatCurrency(r.transit_cost, currency)}</strong></span>
                                            <span>🏨 Hotel: <strong>{window.formatCurrency(r.stay_total, currency)}</strong></span>
                                            <span>🍱 Meals: <strong>{window.formatCurrency(r.food_total, currency)}</strong></span>
                                            <span>🚌 Local: <strong>{window.formatCurrency(r.local_total, currency)}</strong></span>
                                        </div>
                                    </div>

                                    {/* Action Button */}
                                    <div class="pt-2 border-t border-slate-800 flex items-center justify-between">
                                        <div>
                                            <span class="text-[10px] text-slate-400 block">Total Est. Cost ({members} Members)</span>
                                            <span class="text-lg font-black font-display text-emerald-400">
                                                {window.formatCurrency(r.total_estimated_cost, currency)}
                                            </span>
                                        </div>

                                        <button
                                            onClick={() => onSelectRoute(r)}
                                            class="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-brand-500/20"
                                        >
                                            Select & Build Itinerary ➔
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div class="pt-4 border-t border-slate-800">
                    <button onClick={onClose} class="w-full py-3 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold rounded-xl">
                        Cancel
                    </button>
                </div>

            </div>
        </div>
    );
};
