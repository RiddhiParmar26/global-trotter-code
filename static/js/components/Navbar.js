// Navbar Component (With Admin Panel Button for Logged-In Admin Users)

window.Navbar = function Navbar({ activeTab, setActiveTab, user, onOpenAuth, activeTrip, currency = 'INR', setCurrency }) {
    const isAdmin = user && user.role === 'admin';

    return (
        <header class="sticky top-0 z-40 bg-[#08121a]/90 backdrop-blur-md border-b border-slate-800">
            <div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
                
                {/* Brand */}
                <div 
                    onClick={() => setActiveTab(isAdmin ? 'admin' : 'trip_setup')}
                    class="flex items-center gap-3 cursor-pointer group"
                >
                    <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-brand-500/20 group-hover:scale-105 transition-transform">
                        <i class="fa-solid fa-compass text-slate-950 text-xl"></i>
                    </div>
                    <div>
                        <div class="flex items-center gap-2">
                            <h1 class="text-xl font-black font-display tracking-tight text-white">GlobeTrotter</h1>
                            <span class="px-2 py-0.5 bg-brand-500/20 text-brand-400 border border-brand-500/30 rounded-md text-[10px] font-bold">
                                AI 2.0
                            </span>
                        </div>
                        <p class="text-[10px] text-slate-400 font-semibold hidden sm:block">Multi-City Travel Planner</p>
                    </div>
                </div>

                {/* Main Navigation Tabs */}
                <nav class="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold">
                    
                    {!isAdmin && (
                        <button
                            onClick={() => setActiveTab('map')}
                            class={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                                activeTab === 'map' ? 'bg-brand-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <i class="fa-solid fa-map-location-dot"></i> State Explorer
                        </button>
                    )}

                    {!isAdmin && (
                        <button
                            onClick={() => setActiveTab('trips')}
                            class={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                                activeTab === 'trips' ? 'bg-brand-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <i class="fa-solid fa-suitcase"></i> My Trips
                        </button>
                    )}

                    {!isAdmin && activeTrip && (
                        <button
                            onClick={() => setActiveTab('builder')}
                            class={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                                activeTab === 'builder' ? 'bg-brand-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <i class="fa-solid fa-route"></i> Itinerary Builder
                        </button>
                    )}

                    {/* DEDICATED ADMIN PANEL TAB FOR ADMIN USERS */}
                    {isAdmin && (
                        <button
                            onClick={() => setActiveTab('admin')}
                            class={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                                activeTab === 'admin' ? 'bg-amber-500 text-slate-950 shadow font-black' : 'text-amber-400 hover:text-amber-300'
                            }`}
                        >
                            <i class="fa-solid fa-shield-halved"></i> Admin Control Panel
                        </button>
                    )}

                </nav>

                {/* Right Controls */}
                <div class="flex items-center gap-3">
                    
                    {/* Currency Selector */}
                    <div class="hidden sm:flex items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                        <select
                            value={currency}
                            onChange={(e) => setCurrency && setCurrency(e.target.value)}
                            class="bg-transparent text-brand-400 font-bold text-xs focus:outline-none cursor-pointer"
                        >
                            {Object.keys(window.CURRENCIES).map(code => (
                                <option key={code} value={code}>
                                    {window.CURRENCIES[code].label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* User Profile / Logout */}
                    {user ? (
                        <div 
                            onClick={() => setActiveTab('profile')}
                            class="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl px-3 py-1.5 cursor-pointer transition-all"
                        >
                            <img src={user.avatar_url} alt={user.name} class="w-7 h-7 rounded-full object-cover border border-brand-400" />
                            <span class="text-xs font-bold text-white hidden md:inline">{user.name}</span>
                            {isAdmin && <span class="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded font-black">ADMIN</span>}
                        </div>
                    ) : (
                        <button
                            onClick={onOpenAuth}
                            class="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                        >
                            Sign In
                        </button>
                    )}

                </div>

            </div>
        </header>
    );
};
