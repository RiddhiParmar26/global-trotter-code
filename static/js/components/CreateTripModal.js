// Mandatory Initial Trip Setup Modal (With Solo 1-Member Auto Lock & Auto End-Date Calculator)

window.CreateTripModal = function CreateTripModal({ user, onGenerateMap, currency = 'INR', setCurrency, originCity = 'Ahmedabad', setOriginCity }) {
    const [title, setTitle] = React.useState('My Dream Vacation');
    const [groupType, setGroupType] = React.useState('Solo');
    const [members, setMembers] = React.useState(1);
    const [totalDays, setTotalDays] = React.useState(5);
    const [budget, setBudget] = React.useState(15000);
    const [startDate, setStartDate] = React.useState('2026-10-01');
    const [travelScope, setTravelScope] = React.useState('domestic');

    // Auto-calculate End Date from Start Date & Total Days
    const calculatedEndDate = React.useMemo(() => {
        if (!startDate) return '';
        try {
            const d = new Date(startDate);
            d.setDate(d.getDate() + (parseInt(totalDays) || 1) - 1);
            return d.toISOString().split('T')[0];
        } catch (e) {
            return '';
        }
    }, [startDate, totalDays]);

    // Handle Group Type Selection (Solo = 1 Member Auto-Lock)
    const handleGroupTypeChange = (type) => {
        setGroupType(type);
        if (type === 'Solo') {
            setMembers(1);
        } else if (type === 'Couple') {
            setMembers(2);
        } else if (members < 3) {
            setMembers(3);
        }
    };

    const handleBudgetChange = (val) => {
        const parsed = parseFloat(val);
        setBudget(isNaN(parsed) ? '' : Math.max(1, parsed));
    };

    const handleDaysChange = (val) => {
        const parsed = parseInt(val);
        setTotalDays(isNaN(parsed) ? '' : Math.max(1, Math.min(30, parsed)));
    };

    const handleMembersChange = (val) => {
        if (groupType === 'Solo') {
            setMembers(1);
            return;
        }
        if (groupType === 'Couple') {
            setMembers(2);
            return;
        }
        const parsed = parseInt(val);
        setMembers(isNaN(parsed) ? '' : Math.max(1, Math.min(50, parsed)));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const finalDays = Math.max(1, parseInt(totalDays) || 5);
        const finalBudget = Math.max(100, parseFloat(budget) || 15000);
        const finalMembers = groupType === 'Solo' ? 1 : (groupType === 'Couple' ? 2 : Math.max(1, parseInt(members) || 1));

        onGenerateMap({
            title: title || 'Custom Trip',
            groupType,
            members: finalMembers,
            totalDays: finalDays,
            totalBudget: finalBudget,
            startDate,
            endDate: calculatedEndDate,
            originCity,
            travelScope
        });
    };

    const originCities = ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Mumbai', 'Pune', 'Delhi', 'Jaipur', 'Bangalore'];

    return (
        <div class="max-w-4xl mx-auto px-4 py-8 animate-fade-in">
            <div class="glass-panel rounded-3xl p-6 sm:p-10 border border-emerald-500/30 shadow-2xl space-y-8">
                
                {/* Header */}
                <div class="text-center space-y-2 border-b border-slate-800 pb-6">
                    <span class="px-4 py-1.5 bg-brand-500/20 text-brand-400 border border-brand-500/40 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
                        Step 1: Setup Trip Parameters
                    </span>
                    <h2 class="text-3xl sm:text-4xl font-black font-display text-white">
                        Create Your Personalized Trip Plan
                    </h2>
                    <p class="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
                        Welcome <strong class="text-amber-400">{user ? user.name : 'Traveler'}</strong>! Enter your trip details below to calculate distance transit and group expenses.
                    </p>
                </div>

                <form onSubmit={handleSubmit} class="space-y-6 text-xs sm:text-sm">
                    
                    {/* Title & Origin City */}
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-slate-300 font-bold mb-2">Trip Title / Purpose</label>
                            <input 
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                onFocus={(e) => e.target.select()}
                                class="w-full bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3 text-white font-semibold focus:outline-none focus:border-brand-500"
                                placeholder="e.g. Gujarat Heritage Exploration"
                            />
                        </div>

                        <div>
                            <label class="block text-amber-400 font-bold mb-2 flex items-center gap-1.5">
                                <i class="fa-solid fa-location-crosshairs"></i> Starting Location (Origin City)
                            </label>
                            <select
                                value={originCity}
                                onChange={(e) => setOriginCity && setOriginCity(e.target.value)}
                                class="w-full bg-slate-950 border border-amber-500/40 rounded-2xl px-4 py-3 text-white font-bold focus:outline-none focus:border-amber-400 cursor-pointer"
                            >
                                {originCities.map(city => (
                                    <option key={city} value={city}>📍 {city}</option>
                                ))}
                            </select>
                            <p class="text-[11px] text-slate-400 mt-1">Distance & transit ticket costs will calculate from this city.</p>
                        </div>
                    </div>

                    {/* Group Type Selector (Solo Locks Members to 1) */}
                    <div>
                        <label class="block text-slate-300 font-bold mb-2">Who is traveling with you?</label>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {[
                                { id: 'Solo', label: '🧍 Solo (1 Member)', desc: 'Just Me (1 Member)' },
                                { id: 'Couple', label: '👩‍❤️‍👨 Couple (2 Members)', desc: '2 Members' },
                                { id: 'Friends', label: '👥 Friends Group', desc: 'Custom Members' },
                                { id: 'Family', label: '👨‍👩‍👧‍👦 Family Trip', desc: 'Custom Members' }
                            ].map(gt => (
                                <button
                                    type="button"
                                    key={gt.id}
                                    onClick={() => handleGroupTypeChange(gt.id)}
                                    class={`p-3.5 rounded-2xl border text-left transition-all ${
                                        groupType === gt.id
                                            ? 'bg-brand-500/20 text-brand-300 border-brand-500/50 shadow'
                                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                                    }`}
                                >
                                    <span class="font-bold text-xs block">{gt.label}</span>
                                    <span class="text-[10px] text-slate-400 mt-0.5 block">{gt.desc}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Members Input (Locked for Solo/Couple) */}
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        
                        <div>
                            <label class="block text-slate-300 font-bold mb-2 flex items-center justify-between">
                                <span>Group Members</span>
                                {groupType === 'Solo' && <span class="text-[10px] text-brand-400">(Locked to 1 for Solo)</span>}
                                {groupType === 'Couple' && <span class="text-[10px] text-brand-400">(Locked to 2 for Couple)</span>}
                            </label>
                            <input 
                                type="number"
                                min="1"
                                max="50"
                                disabled={groupType === 'Solo' || groupType === 'Couple'}
                                value={members}
                                onChange={(e) => handleMembersChange(e.target.value)}
                                onFocus={(e) => e.target.select()}
                                class={`w-full bg-slate-950 border rounded-2xl px-4 py-3 text-white font-bold focus:outline-none ${
                                    (groupType === 'Solo' || groupType === 'Couple')
                                        ? 'border-slate-800 opacity-60 cursor-not-allowed text-brand-400'
                                        : 'border-slate-700 focus:border-brand-500'
                                }`}
                            />
                        </div>

                        <div>
                            <label class="block text-slate-300 font-bold mb-2">Total Duration (Days)</label>
                            <input 
                                type="number"
                                min="1"
                                max="30"
                                required
                                value={totalDays}
                                onChange={(e) => handleDaysChange(e.target.value)}
                                onFocus={(e) => e.target.select()}
                                class="w-full bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3 text-white font-bold focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div>
                            <label class="block text-slate-300 font-bold mb-2">
                                Total Budget ({window.CURRENCIES[currency]?.symbol || '₹'})
                            </label>
                            <input 
                                type="number"
                                min="1"
                                required
                                value={budget}
                                onChange={(e) => handleBudgetChange(e.target.value)}
                                onFocus={(e) => e.target.select()}
                                class="w-full bg-slate-950 border border-slate-700 rounded-2xl px-4 py-3 text-white font-bold focus:outline-none focus:border-brand-500"
                            />
                        </div>

                    </div>

                    {/* Dates Selection (Auto End-Date Calculation) */}
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                        <div>
                            <label class="block text-slate-300 font-bold mb-2 flex items-center gap-1.5">
                                <i class="fa-regular fa-calendar text-brand-400"></i> Start Date
                            </label>
                            <input 
                                type="date"
                                required
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
                            />
                        </div>

                        <div>
                            <label class="block text-emerald-400 font-bold mb-2 flex items-center gap-1.5">
                                <i class="fa-solid fa-flag-checkered"></i> Auto-Calculated End Date ({totalDays} Days)
                            </label>
                            <input 
                                type="text"
                                readOnly
                                value={calculatedEndDate ? `${calculatedEndDate} (${totalDays} Days)` : ''}
                                class="w-full bg-slate-900 border border-emerald-500/40 rounded-xl px-4 py-2.5 text-emerald-400 font-bold focus:outline-none cursor-not-allowed"
                            />
                        </div>
                    </div>

                    {/* Submit Action */}
                    <div class="pt-4 flex justify-end">
                        <button
                            type="submit"
                            class="w-full sm:w-auto px-8 py-4 bg-brand-500 hover:bg-brand-600 text-slate-950 font-black text-sm rounded-2xl shadow-lg shadow-brand-500/20 transition-all flex items-center justify-center gap-2"
                        >
                            Explore Destinations for {groupType === 'Solo' ? '1 Member' : `${members} Members`} ➔
                        </button>
                    </div>

                </form>

            </div>
        </div>
    );
};
