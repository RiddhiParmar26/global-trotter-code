// CostAnalytics Component (With Strict INR ₹ Currency Formatting & Group Budget Analytics)

window.CostAnalytics = function CostAnalytics({ trip, stops, activities, currency = 'INR' }) {
    if (!trip) return null;

    const memberCount = trip.member_count || 1;
    const rooms = Math.ceil(memberCount / 2.0);

    // Compute itemized group totals
    const totalActivityCost = activities.reduce((sum, a) => sum + ((a.cost || 0) * memberCount), 0);

    let estimatedStayCost = 0;
    let estimatedTransportCost = 0;
    let estimatedFoodCost = 0;

    stops.forEach(s => {
        const nights = s.nights || 2;
        estimatedStayCost += (s.stay_cost_per_night || 1000.0) * rooms * nights;
        estimatedFoodCost += (s.food_cost_per_day || 400.0) * memberCount * (nights + 1);
        estimatedTransportCost += (s.local_transport_per_day || 300.0) * (nights + 1);
    });

    const totalEstimatedSpend = totalActivityCost + estimatedStayCost + estimatedTransportCost + estimatedFoodCost;
    const remainingBudget = trip.budget - totalEstimatedSpend;
    const isOverBudget = remainingBudget < 0;

    const currSymbol = window.CURRENCIES[currency]?.symbol || '₹';

    return (
        <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-fade-in">
            
            {/* Header */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                    <span class="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-xs font-bold uppercase tracking-wider block mb-1">
                        Real-Time Budget & Expense Analytics
                    </span>
                    <h3 class="text-xl font-bold font-display text-white">
                        Group Cost Breakdown for {memberCount} Member{memberCount > 1 ? 's' : ''} ({trip.total_days} Days)
                    </h3>
                </div>

                <div class="text-right">
                    <span class="text-xs text-slate-400 block font-semibold">Total Group Budget</span>
                    <span class="text-2xl font-black font-mono text-emerald-400">
                        {window.formatCurrency(trip.budget, currency)}
                    </span>
                </div>
            </div>

            {/* Itemized Spend Cards */}
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                
                <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                    <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">🏨 Hotel Stay ({rooms} Room{rooms > 1 ? 's' : ''})</span>
                    <span class="text-lg font-black font-mono text-white">
                        {window.formatCurrency(estimatedStayCost, currency)}
                    </span>
                </div>

                <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                    <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">🍱 Meals ({memberCount} Members)</span>
                    <span class="text-lg font-black font-mono text-white">
                        {window.formatCurrency(estimatedFoodCost, currency)}
                    </span>
                </div>

                <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                    <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">🎟️ Activity Tickets</span>
                    <span class="text-lg font-black font-mono text-white">
                        {window.formatCurrency(totalActivityCost, currency)}
                    </span>
                </div>

                <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
                    <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">🚌 Local Transport</span>
                    <span class="text-lg font-black font-mono text-white">
                        {window.formatCurrency(estimatedTransportCost, currency)}
                    </span>
                </div>

            </div>

            {/* Summary Progress Bar & Financial Status */}
            <div class="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
                <div class="flex items-center justify-between text-xs font-bold">
                    <span class="text-slate-300">Total Estimated Trip Spend:</span>
                    <span class="text-emerald-400 font-mono font-extrabold text-sm">
                        {window.formatCurrency(totalEstimatedSpend, currency)}
                    </span>
                </div>

                {/* Progress Bar */}
                <div class="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div 
                        class={`h-full transition-all ${isOverBudget ? 'bg-red-500' : 'bg-gradient-to-r from-brand-500 to-emerald-400'}`}
                        style={{ width: `${Math.min(100, (totalEstimatedSpend / (trip.budget || 1)) * 100)}%` }}
                    ></div>
                </div>

                <div class="flex items-center justify-between text-xs">
                    <span class={isOverBudget ? 'text-red-400 font-bold' : 'text-slate-400'}>
                        {isOverBudget ? '⚠️ Over Budget Warning!' : '✓ Safe Financial Budget Margin'}
                    </span>
                    <span class={`font-mono font-bold ${isOverBudget ? 'text-red-400' : 'text-emerald-400'}`}>
                        Remaining Margin: {window.formatCurrency(remainingBudget, currency)}
                    </span>
                </div>
            </div>

        </div>
    );
};
