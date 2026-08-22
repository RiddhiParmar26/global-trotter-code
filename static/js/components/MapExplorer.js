// MapExplorer Component with State Name Badges, Inter-State/City Route Tags & Multi-Currency Engine

window.MapExplorer = function MapExplorer({ totalDays, setTotalDays, totalBudget, setTotalBudget, onSelectCity, currency = 'USD', setCurrency }) {
    const [cities, setCities] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [travelScope, setTravelScope] = React.useState('domestic');
    const [selectedRegion, setSelectedRegion] = React.useState('All');
    const [searchQuery, setSearchQuery] = React.useState('');
    const mapRef = React.useRef(null);
    const leafletMap = React.useRef(null);
    const markersRef = React.useRef([]);

    const loadCities = React.useCallback(async () => {
        setLoading(true);
        try {
            const data = await window.GlobeAPI.getCities(totalDays, totalBudget, selectedRegion, searchQuery);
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
    }, [totalDays, totalBudget, selectedRegion, searchQuery, travelScope]);

    React.useEffect(() => {
        loadCities();
    }, [loadCities]);

    React.useEffect(() => {
        if (!mapRef.current) return;

        if (!leafletMap.current) {
            const map = L.map(mapRef.current, {
                center: [20.5937, 78.9629],
                zoom: 5,
                zoomControl: false
            });

            L.control.zoom({ position: 'bottomright' }).addTo(map);

            L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; OpenStreetMap &copy; CARTO',
                subdomains: 'abcd',
                maxZoom: 19
            }).addTo(map);

            leafletMap.current = map;
        }

        setTimeout(() => {
            if (leafletMap.current) leafletMap.current.invalidateSize();
        }, 200);

        return () => {
            if (leafletMap.current) {
                leafletMap.current.remove();
                leafletMap.current = null;
            }
        };
    }, []);

    React.useEffect(() => {
        if (!leafletMap.current) return;
        if (travelScope === 'domestic') {
            leafletMap.current.flyTo([20.5937, 78.9629], 5, { duration: 1.5 });
        } else {
            leafletMap.current.flyTo([25.0, 15.0], 3, { duration: 1.5 });
        }
        setTimeout(() => {
            if (leafletMap.current) leafletMap.current.invalidateSize();
        }, 400);
    }, [travelScope]);

    // Update Map Pins
    React.useEffect(() => {
        if (!leafletMap.current) return;
        const map = leafletMap.current;

        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];

        cities.forEach(city => {
            const formattedCost = window.formatCurrency(city.est_total_cost, currency);
            const iconHtml = city.is_viable
                ? `<div class="custom-pin-viable" title="${city.name} (${city.state_name || city.country}) - Viable (${formattedCost})">
                     <i class="fa-solid fa-location-dot"></i>
                   </div>`
                : `<div class="custom-pin-dimmed" title="${city.name} (${city.state_name || city.country}) - Over Budget (${formattedCost})">
                     <i class="fa-solid fa-lock"></i>
                   </div>`;

            const customIcon = L.divIcon({
                html: iconHtml,
                className: 'custom-div-icon',
                iconSize: [34, 34],
                iconAnchor: [17, 17]
            });

            const marker = L.marker([city.latitude, city.longitude], { icon: customIcon }).addTo(map);

            const popupContent = `
                <div class="p-2 min-w-[220px]">
                    <img src="${city.image_url}" alt="${city.name}" class="w-full h-28 object-cover rounded-lg mb-2" />
                    <div class="flex items-center justify-between">
                        <h4 class="font-bold text-base text-white font-display">${city.name}</h4>
                        <span class="text-xs font-semibold px-2 py-0.5 rounded ${city.is_viable ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400'}">
                            ${city.is_viable ? 'Within Budget' : 'Over Budget'}
                        </span>
                    </div>
                    
                    <p class="text-xs text-amber-400 font-bold mt-0.5">
                        📍 State: ${city.state_name || city.country}
                    </p>
                    <p class="text-[11px] text-slate-400">${city.country} • ${city.region} (${city.travel_scope === 'domestic' ? 'Inter-State' : 'International'})</p>
                    
                    <div class="mt-2 pt-2 border-t border-slate-700/80 flex items-center justify-between text-xs">
                        <span class="text-slate-400">Est. Total (${totalDays}d):</span>
                        <span class="font-bold ${city.is_viable ? 'text-emerald-400' : 'text-slate-300'}">${formattedCost}</span>
                    </div>

                    <button 
                        id="btn-plan-${city.id}" 
                        class="w-full mt-3 px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                            city.is_viable 
                                ? 'bg-brand-500 hover:bg-brand-600 text-slate-950 shadow-md shadow-brand-500/20' 
                                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                        }"
                    >
                        <i class="fa-solid fa-wand-magic-sparkles"></i>
                        AI Route Plan
                    </button>
                </div>
            `;

            marker.bindPopup(popupContent);
            marker.on('popupopen', () => {
                const btn = document.getElementById(`btn-plan-${city.id}`);
                if (btn) {
                    btn.onclick = () => {
                        onSelectCity(city);
                        map.closePopup();
                    };
                }
            });

            markersRef.current.push(marker);
        });
    }, [cities, totalDays, currency, onSelectCity]);

    const viableCount = cities.filter(c => c.is_viable).length;

    return (
        <div class="relative w-full h-[calc(100vh-65px)] flex flex-col overflow-hidden p-4">
            
            {/* Top Control Bar */}
            <div class="absolute top-6 left-6 right-6 z-20 max-w-5xl mx-auto glass-panel rounded-2xl p-4 shadow-2xl border border-emerald-500/30">
                
                {/* SCOPE & CURRENCY SWITCHER */}
                <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800 mb-3">
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-slate-300 uppercase tracking-wider mr-1">Scope:</span>
                        <button
                            onClick={() => setTravelScope('domestic')}
                            class={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                travelScope === 'domestic'
                                    ? 'bg-brand-500 text-slate-950 shadow-md shadow-brand-500/30'
                                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                            }`}
                        >
                            <i class="fa-solid fa-building-columns"></i> Domestic / Inter-State
                        </button>
                        <button
                            onClick={() => setTravelScope('international')}
                            class={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                                travelScope === 'international'
                                    ? 'bg-brand-500 text-slate-950 shadow-md shadow-brand-500/30'
                                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                            }`}
                        >
                            <i class="fa-solid fa-plane-departure"></i> International
                        </button>
                        <button
                            onClick={() => setTravelScope('All')}
                            class={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                travelScope === 'All'
                                    ? 'bg-brand-500 text-slate-950 shadow-md'
                                    : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                            }`}
                        >
                            All
                        </button>
                    </div>

                    {/* Currency Selector */}
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-slate-300">Currency:</span>
                        <select
                            value={currency}
                            onChange={(e) => setCurrency && setCurrency(e.target.value)}
                            class="bg-slate-950 text-brand-400 font-bold border border-slate-700 rounded-xl px-3 py-1 text-xs focus:outline-none focus:border-brand-500 cursor-pointer"
                        >
                            {Object.keys(window.CURRENCIES).map(code => (
                                <option key={code} value={code}>
                                    {window.CURRENCIES[code].label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div class="flex flex-col gap-1">
                        <label class="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                            <i class="fa-regular fa-calendar-days text-brand-400"></i> Total Days
                        </label>
                        <input 
                            type="number" 
                            min="1" 
                            max="30" 
                            value={totalDays}
                            onChange={(e) => setTotalDays(Math.max(1, parseInt(e.target.value) || 1))}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <div class="flex flex-col gap-1">
                        <label class="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                            <i class="fa-solid fa-wallet text-emerald-400"></i> Total Budget ({window.CURRENCIES[currency]?.symbol || '$'})
                        </label>
                        <input 
                            type="number" 
                            min="100" 
                            step="50"
                            value={totalBudget}
                            onChange={(e) => setTotalBudget(Math.max(100, parseFloat(e.target.value) || 100))}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <div class="flex flex-col gap-1">
                        <label class="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                            <i class="fa-solid fa-magnifying-glass text-amber-400"></i> Search City or State
                        </label>
                        <input 
                            type="text" 
                            placeholder="e.g. Mumbai, Maharashtra, Goa..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>
                </div>

                <div class="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                    <div class="flex items-center gap-4">
                        <span class="flex items-center gap-1.5 text-emerald-400 font-medium">
                            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></span>
                            {viableCount} Viable Cities
                        </span>
                        <span class="flex items-center gap-1.5 text-slate-400 font-medium">
                            <span class="w-2.5 h-2.5 rounded-full bg-slate-600"></span>
                            {cities.length - viableCount} Over Budget
                        </span>
                    </div>
                    <span class="text-slate-400 hidden sm:inline">
                        Click green pin marker to view State Details & AI Route
                    </span>
                </div>
            </div>

            {/* Interactive Leaflet Map Box Container */}
            <div class="w-full h-full relative rounded-2xl overflow-hidden border border-emerald-500/30 shadow-2xl">
                <div ref={mapRef} class="w-full h-full min-h-[500px]"></div>
            </div>

            {/* Bottom City Cards Carousel */}
            <div class="absolute bottom-6 left-6 right-6 z-20 pointer-events-auto">
                <div class="max-w-7xl mx-auto flex items-center gap-4 overflow-x-auto pb-2 scrollbar-thin">
                    {cities.map(city => (
                        <div 
                            key={city.id}
                            onClick={() => onSelectCity(city)}
                            class={`flex-shrink-0 w-64 glass-panel rounded-xl p-3 border transition-all cursor-pointer hover:-translate-y-1 ${
                                city.is_viable 
                                    ? 'border-emerald-500/40 hover:border-emerald-400 shadow-lg shadow-emerald-950/20' 
                                    : 'border-slate-800 opacity-60 hover:opacity-100'
                            }`}
                        >
                            <div class="relative h-28 rounded-lg overflow-hidden mb-2">
                                <img src={city.image_url} alt={city.name} class="w-full h-full object-cover" />
                                <span class={`absolute top-2 right-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow ${
                                    city.is_viable ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                                }`}>
                                    {window.formatCurrency(city.est_total_cost, currency)}
                                </span>
                                <span class="absolute bottom-2 left-2 bg-slate-950/80 text-amber-400 font-bold text-[10px] px-2 py-0.5 rounded border border-slate-700">
                                    📍 {city.state_name || city.country}
                                </span>
                            </div>
                            <div class="flex items-center justify-between">
                                <div>
                                    <h4 class="font-bold text-sm text-white font-display">{city.name}</h4>
                                    <p class="text-xs text-slate-400">{city.state_name} • {city.country}</p>
                                </div>
                                <div class="text-right">
                                    <span class="text-xs text-amber-400 flex items-center gap-1 font-bold">
                                        <i class="fa-solid fa-star text-[10px]"></i> {city.popularity}%
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

        </div>
    );
};
