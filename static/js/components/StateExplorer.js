// State & City Discovery Cards Explorer (With Live Origin & Dynamic N-Member Cost Engine)

window.StateExplorer = function StateExplorer({ totalDays, setTotalDays, totalBudget, setTotalBudget, originCity = 'Ahmedabad', setOriginCity, onSelectCity, currency = 'INR', setCurrency, memberCount = 3, setMemberCount }) {
    const [cities, setCities] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [travelScope, setTravelScope] = React.useState('domestic');
    const [selectedState, setSelectedState] = React.useState('All');
    const [searchQuery, setSearchQuery] = React.useState('');

    const originOptions = ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Mumbai', 'Pune', 'Delhi', 'Jaipur', 'Bangalore'];

    const loadCities = React.useCallback(async () => {
        setLoading(true);
        try {
            const data = await window.GlobeAPI.getCities(totalDays, totalBudget, selectedState, searchQuery, travelScope, originCity, memberCount);
            if (data.success) {
                let filtered = data.cities;
                if (travelScope !== 'All') {
                    filtered = filtered.filter(c => c.travel_scope === travelScope);
                }
                setCities(filtered);
            }
        } catch (err) {
            console.error("Error loading destinations:", err);
        } finally {
            setLoading(false);
        }
    }, [totalDays, totalBudget, selectedState, searchQuery, travelScope, originCity, memberCount]);

    React.useEffect(() => {
        loadCities();
    }, [loadCities]);

    const stateList = React.useMemo(() => {
        const set = new Set();
        cities.forEach(c => {
            if (c.state_name) set.add(c.state_name);
        });
        return ['All', ...Array.from(set)];
    }, [cities]);

    const viableCount = cities.filter(c => c.is_viable).length;
    const currObj = window.CURRENCIES[currency] || window.CURRENCIES.INR;

    return (
        <div class="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
            
            {/* Header & Controls Panel */}
            <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 shadow-2xl space-y-6">
                
                {/* Top Row: Travel Scope + Currency */}
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                        <span class="px-3 py-1 bg-brand-500/20 text-brand-400 border border-brand-500/40 rounded-full text-xs font-bold uppercase tracking-wider block mb-1">
                            Interactive State & City Explorer
                        </span>
                        <h2 class="text-2xl font-black font-display text-white">
                            Discover Destinations by State, Origin & Group Size
                        </h2>
                    </div>

                    <div class="flex flex-wrap items-center gap-3">
                        <div class="bg-slate-950 p-1 rounded-xl border border-slate-800 flex items-center gap-1">
                            <button
                                onClick={() => setTravelScope('domestic')}
                                class={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                    travelScope === 'domestic'
                                        ? 'bg-brand-500 text-slate-950 shadow'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <i class="fa-solid fa-building-columns"></i> Domestic / Inter-State
                            </button>
                            <button
                                onClick={() => setTravelScope('international')}
                                class={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                    travelScope === 'international'
                                        ? 'bg-brand-500 text-slate-950 shadow'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <i class="fa-solid fa-plane-departure"></i> International
                            </button>
                            <button
                                onClick={() => setTravelScope('All')}
                                class={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                    travelScope === 'All' ? 'bg-brand-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                All
                            </button>
                        </div>

                        {/* Currency Selector */}
                        <div class="bg-slate-950 p-1.5 rounded-xl border border-slate-800 flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-300">Currency:</span>
                            <select
                                value={currency}
                                onChange={(e) => setCurrency && setCurrency(e.target.value)}
                                class="bg-slate-900 text-brand-400 font-bold border border-slate-700 rounded-lg px-3 py-1 text-xs focus:outline-none cursor-pointer"
                            >
                                {Object.keys(window.CURRENCIES).map(code => (
                                    <option key={code} value={code}>
                                        {window.CURRENCIES[code].label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Inputs Grid: Origin City, Member Count, Days, Budget & Search */}
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 items-center">
                    
                    {/* Origin City (Recalculates Transit Live!) */}
                    <div>
                        <label class="text-xs font-bold text-amber-400 flex items-center gap-1.5 mb-1">
                            <i class="fa-solid fa-location-crosshairs"></i> Starting From:
                        </label>
                        <select
                            value={originCity}
                            onChange={(e) => setOriginCity && setOriginCity(e.target.value)}
                            class="w-full bg-slate-950 border border-amber-500/40 rounded-xl px-3 py-2 text-white font-bold text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
                        >
                            {originOptions.map(city => (
                                <option key={city} value={city}>📍 {city}</option>
                            ))}
                        </select>
                    </div>

                    {/* Member Count (Type ANY Number: 1, 2, 4, 5, 8, 10+) */}
                    <div>
                        <label class="text-xs font-bold text-brand-400 flex items-center gap-1.5 mb-1">
                            <i class="fa-solid fa-users"></i> Group Members
                        </label>
                        <input 
                            type="number" 
                            min="1" 
                            max="30"
                            value={memberCount}
                            onChange={(e) => setMemberCount && setMemberCount(Math.max(1, parseInt(e.target.value) || 1))}
                            onFocus={(e) => e.target.select()}
                            class="w-full bg-slate-950 border border-brand-500/40 rounded-xl px-3 py-2 text-white font-bold text-xs focus:outline-none focus:border-brand-400"
                        />
                    </div>

                    <div>
                        <label class="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-1">
                            <i class="fa-regular fa-calendar-days text-brand-400"></i> Total Days
                        </label>
                        <input 
                            type="number" 
                            min="1" 
                            max="30" 
                            value={totalDays}
                            onChange={(e) => setTotalDays(Math.max(1, parseInt(e.target.value) || 1))}
                            onFocus={(e) => e.target.select()}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold text-xs focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <div>
                        <label class="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-1">
                            <i class="fa-solid fa-wallet text-emerald-400"></i> Total Budget ({currObj.symbol})
                        </label>
                        <input 
                            type="number" 
                            min="1" 
                            value={totalBudget}
                            onChange={(e) => setTotalBudget(Math.max(1, parseFloat(e.target.value) || 1))}
                            onFocus={(e) => e.target.select()}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold text-xs focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <div>
                        <label class="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-1">
                            <i class="fa-solid fa-magnifying-glass text-amber-400"></i> Search
                        </label>
                        <input 
                            type="text" 
                            placeholder="Search..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onFocus={(e) => e.target.select()}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-500"
                        />
                    </div>
                </div>

                {/* State Tabs Filter */}
                <div class="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin pt-2">
                    <span class="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1 flex-shrink-0">Filter State:</span>
                    {stateList.map(st => (
                        <button
                            key={st}
                            onClick={() => setSelectedState(st)}
                            class={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex-shrink-0 ${
                                selectedState === st
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow'
                                    : 'bg-slate-950/80 text-slate-400 border-slate-800 hover:border-slate-700'
                            }`}
                        >
                            📍 {st}
                        </button>
                    ))}
                </div>

                {/* Status Counter */}
                <div class="flex items-center justify-between text-xs pt-2 border-t border-slate-800 text-slate-400">
                    <div>
                        Showing <strong class="text-white">{cities.length}</strong> Destinations from <strong class="text-amber-400">{originCity}</strong> for <strong class="text-brand-400">{memberCount} Members</strong> • 
                        <span class="text-emerald-400 font-bold ml-1">{viableCount} Viable Within {currObj.symbol}{totalBudget}</span>
                    </div>
                    <span>Costs scale dynamically for {memberCount} members</span>
                </div>
            </div>

            {/* City Cards Grid with Itemized Group Expenses */}
            {loading ? (
                <div class="py-16 text-center text-slate-400 space-y-3">
                    <div class="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p class="text-sm font-medium">Calculating group transit & hotel costs for {memberCount} members from {originCity}...</p>
                </div>
            ) : (
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {cities.map(city => (
                        <div 
                            key={city.id}
                            class={`glass-panel rounded-3xl p-5 border transition-all hover:-translate-y-1.5 flex flex-col justify-between space-y-4 shadow-xl ${
                                city.is_viable 
                                    ? 'border-emerald-500/40 hover:border-emerald-400 shadow-emerald-950/20' 
                                    : 'border-slate-800 opacity-60 hover:opacity-100'
                            }`}
                        >
                            <div class="space-y-3">
                                {/* Image & Tags */}
                                <div class="relative h-44 rounded-2xl overflow-hidden shadow-md">
                                    <img src={city.image_url} alt={city.name} class="w-full h-full object-cover" />
                                    
                                    {/* Viable Badge */}
                                    <span class={`absolute top-3 right-3 text-xs font-extrabold px-3 py-1 rounded-full shadow ${
                                        city.is_viable ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                                    }`}>
                                        {city.is_viable ? '✓ Within Budget' : 'Over Budget'}
                                    </span>

                                    {/* State Badge */}
                                    <span class="absolute bottom-3 left-3 bg-slate-950/90 text-amber-400 font-extrabold text-xs px-3 py-1 rounded-xl border border-slate-700 flex items-center gap-1">
                                        <i class="fa-solid fa-location-dot"></i> {city.state_name || city.country}
                                    </span>
                                </div>

                                {/* Title & Country */}
                                <div>
                                    <div class="flex items-center justify-between">
                                        <h3 class="text-xl font-bold font-display text-white">{city.name}</h3>
                                        <span class="text-xs font-bold text-amber-400 flex items-center gap-1">
                                            <i class="fa-solid fa-star text-[10px]"></i> {city.popularity}%
                                        </span>
                                    </div>
                                    <p class="text-xs text-slate-400 mt-0.5">{city.state_name} • {city.country}</p>
                                </div>

                                {/* ITEMIZED EXPENSE BREAKDOWN BADGES */}
                                <div class="bg-slate-950/90 p-3 rounded-2xl border border-slate-800 space-y-1.5 text-[11px]">
                                    <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                        Itemized Cost for {memberCount} Members ({totalDays} Days)
                                    </span>
                                    <div class="grid grid-cols-2 gap-1.5 text-slate-300">
                                        <span class="flex items-center gap-1">
                                            🚆 Transit ({memberCount}p): <strong>{window.formatCurrency(city.transit_cost, currency)}</strong>
                                        </span>
                                        <span class="flex items-center gap-1">
                                            🏨 Hotel ({city.rooms || 1}r): <strong>{window.formatCurrency(city.stay_total, currency)}</strong>
                                        </span>
                                        <span class="flex items-center gap-1">
                                            🍱 Meals ({memberCount}p): <strong>{window.formatCurrency(city.food_total, currency)}</strong>
                                        </span>
                                        <span class="flex items-center gap-1">
                                            🚌 Local Tour: <strong>{window.formatCurrency(city.transport_total, currency)}</strong>
                                        </span>
                                    </div>
                                </div>

                                <p class="text-xs text-slate-300 line-clamp-2 leading-relaxed">{city.description}</p>
                            </div>

                            {/* Bottom Cost & Action */}
                            <div class="pt-3 border-t border-slate-800 flex items-center justify-between">
                                <div>
                                    <span class="text-[10px] text-slate-400 block">Total Est. Cost ({memberCount} Members)</span>
                                    <span class={`text-lg font-black font-display ${city.is_viable ? 'text-emerald-400' : 'text-slate-300'}`}>
                                        {window.formatCurrency(city.est_total_cost, currency)}
                                    </span>
                                </div>

                                <button
                                    onClick={() => onSelectCity(city)}
                                    class={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 ${
                                        city.is_viable
                                            ? 'bg-brand-500 hover:bg-brand-600 text-slate-950 shadow-brand-500/20'
                                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    }`}
                                >
                                    <i class="fa-solid fa-wand-magic-sparkles"></i>
                                    AI Route Plan
                                </button>
                            </div>

                        </div>
                    ))}
                </div>
            )}

        </div>
    );
};
