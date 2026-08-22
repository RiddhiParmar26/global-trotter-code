// Feature 1: Multi-Currency Expense Splitter & Relation Tracker Component

window.ExpenseSplitter = function ExpenseSplitter({ trip, currency = 'USD' }) {
    const [expensesData, setExpensesData] = React.useState(null);
    const [loading, setLoading] = React.useState(true);

    const [showAddCompanion, setShowAddCompanion] = React.useState(false);
    const [newCompName, setNewCompName] = React.useState('');
    const [newCompRelation, setNewCompRelation] = React.useState('Friend');
    
    const [showAddExpense, setShowAddExpense] = React.useState(false);
    const [expTitle, setExpTitle] = React.useState('');
    const [expAmount, setExpAmount] = React.useState('');
    const [expPayer, setExpPayer] = React.useState('');
    const [expCategory, setExpCategory] = React.useState('Food');
    const [selectedMembers, setSelectedMembers] = React.useState([]);

    const loadExpenses = React.useCallback(async () => {
        if (!trip) return;
        setLoading(true);
        try {
            const data = await window.GlobeAPI.getTripExpenses(trip.id);
            if (data.success) {
                setExpensesData(data);
                if (data.companions.length > 0 && !expPayer) {
                    setExpPayer(data.companions[0].name);
                    setSelectedMembers(data.companions.map(c => c.name));
                }
            }
        } catch (err) {
            console.error("Error loading expenses:", err);
        } finally {
            setLoading(false);
        }
    }, [trip, expPayer]);

    React.useEffect(() => {
        loadExpenses();
    }, [loadExpenses]);

    const handleAddCompanion = async (e) => {
        e.preventDefault();
        if (!newCompName) return;
        await window.GlobeAPI.addCompanion(trip.id, newCompName, '', newCompRelation);
        setNewCompName('');
        setShowAddCompanion(false);
        loadExpenses();
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();
        if (!expTitle || !expAmount || !expPayer || selectedMembers.length === 0) return;
        
        // Convert entered currency amount to USD base if needed
        const currObj = window.CURRENCIES[currency] || window.CURRENCIES.USD;
        const amountUSD = parseFloat(expAmount) / currObj.rate;

        await window.GlobeAPI.addExpense(trip.id, {
            payer_name: expPayer,
            title: expTitle,
            amount: amountUSD,
            category: expCategory,
            split_members: selectedMembers
        });
        setExpTitle('');
        setExpAmount('');
        setShowAddExpense(false);
        loadExpenses();
    };

    const toggleMemberSelection = (name) => {
        if (selectedMembers.includes(name)) {
            if (selectedMembers.length > 1) {
                setSelectedMembers(selectedMembers.filter(m => m !== name));
            }
        } else {
            setSelectedMembers([...selectedMembers, name]);
        }
    };

    if (!trip) return null;

    const currObj = window.CURRENCIES[currency] || window.CURRENCIES.USD;

    return (
        <div class="glass-panel rounded-2xl p-6 border border-emerald-500/30 space-y-6">
            
            {/* Header & Main Stats */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                    <span class="text-xs font-extrabold text-emerald-400 uppercase tracking-wider block mb-1">
                        <i class="fa-solid fa-users-viewfinder mr-1"></i> Multi-Currency Expense Splitter
                    </span>
                    <h3 class="text-xl font-bold font-display text-white">
                        Splitwise Tracker ({currObj.symbol} {currObj.label.split(' ')[0]})
                    </h3>
                </div>

                <div class="flex items-center gap-3">
                    <button
                        onClick={() => setShowAddCompanion(true)}
                        class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                        <i class="fa-solid fa-user-plus text-brand-400"></i> Add Member / Relation
                    </button>
                    <button
                        onClick={() => setShowAddExpense(true)}
                        class="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5"
                    >
                        <i class="fa-solid fa-plus font-black"></i> Log Expense ({currObj.symbol})
                    </button>
                </div>
            </div>

            {loading || !expensesData ? (
                <div class="py-8 text-center text-slate-400 text-sm">Loading expense balances...</div>
            ) : (
                <div class="space-y-6">
                    
                    {/* Top Row: Group Settlement Balances */}
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* Who Owes Whom Cards */}
                        <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                            <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <i class="fa-solid fa-scale-balanced text-brand-400"></i>
                                Settlement Summary ("Who Owes Whom")
                            </h4>

                            {expensesData.settlements.length === 0 ? (
                                <div class="p-4 text-center text-slate-500 text-xs italic">
                                    All companions are currently even! No pending debts.
                                </div>
                            ) : (
                                <div class="space-y-2">
                                    {expensesData.settlements.map((s, idx) => (
                                        <div key={idx} class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                                            <div class="flex items-center gap-2">
                                                <span class="font-bold text-red-400">{s.from}</span>
                                                <i class="fa-solid fa-arrow-right text-slate-600 text-[10px]"></i>
                                                <span class="font-bold text-emerald-400">{s.to}</span>
                                            </div>
                                            <span class="font-extrabold font-mono text-white text-sm">
                                                {window.formatCurrency(s.amount, currency)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Individual Net Balances + Member Relation Badge */}
                        <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                            <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                                <i class="fa-solid fa-wallet text-indigo-400"></i>
                                Group Companions & Net Balances
                            </h4>

                            <div class="space-y-2">
                                {expensesData.companions.map((c, idx) => {
                                    const net = expensesData.net_balances[c.name] || 0;
                                    return (
                                        <div key={idx} class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                                            <div>
                                                <span class="font-bold text-slate-200 mr-2">{c.name}</span>
                                                <span class="text-[10px] px-2 py-0.5 rounded bg-brand-500/20 text-brand-400 border border-brand-500/30">
                                                    {c.relation || 'Friend'}
                                                </span>
                                            </div>
                                            <span class={`font-extrabold font-mono px-2 py-0.5 rounded text-xs ${
                                                net > 0 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                                                net < 0 ? 'bg-red-950 text-red-400 border border-red-800' :
                                                'bg-slate-800 text-slate-400'
                                            }`}>
                                                {net > 0 ? `Gets back +${window.formatCurrency(net, currency)}` : net < 0 ? `Owes -${window.formatCurrency(Math.abs(net), currency)}` : `Settled ${currObj.symbol}0`}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                    </div>

                    {/* Shared Expenses Log History */}
                    <div class="space-y-3">
                        <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Logged Shared Expenses</h4>
                        {expensesData.expenses.length === 0 ? (
                            <div class="p-6 bg-slate-950 rounded-xl text-center text-slate-500 text-xs">
                                No shared expenses logged yet. Click "Log Expense" above to add on-the-go spending.
                            </div>
                        ) : (
                            <div class="space-y-2">
                                {expensesData.expenses.map((exp, idx) => (
                                    <div key={idx} class="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between text-xs hover:border-slate-700 transition-all">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-brand-400 font-bold">
                                                <i class="fa-solid fa-receipt"></i>
                                            </div>
                                            <div>
                                                <h5 class="font-bold text-white text-sm">{exp.title}</h5>
                                                <p class="text-slate-400 text-[11px]">
                                                    Paid by <strong class="text-slate-200">{exp.payer_name}</strong> • Split between {exp.splits.length} people
                                                </p>
                                            </div>
                                        </div>

                                        <div class="text-right">
                                            <span class="font-bold font-display text-emerald-400 text-base block">
                                                {window.formatCurrency(exp.amount, currency)}
                                            </span>
                                            <span class="text-[10px] text-slate-500 font-mono">
                                                {window.formatCurrency(exp.amount / exp.splits.length, currency)} / person
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            )}

            {/* Modal 1: Add Companion */}
            {showAddCompanion && (
                <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div class="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xl">
                        <h4 class="font-bold text-white text-base">Add Member & Relation</h4>
                        <div>
                            <label class="text-xs text-slate-300 block mb-1">Companion Name</label>
                            <input 
                                type="text" 
                                placeholder="Name (e.g. Rohan)" 
                                value={newCompName}
                                onChange={(e) => setNewCompName(e.target.value)}
                                class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div>
                            <label class="text-xs text-slate-300 block mb-1">Relation / Role</label>
                            <select
                                value={newCompRelation}
                                onChange={(e) => setNewCompRelation(e.target.value)}
                                class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:outline-none"
                            >
                                <option value="Friend">Friend</option>
                                <option value="Spouse">Spouse / Partner</option>
                                <option value="Sibling">Sibling</option>
                                <option value="Child">Child</option>
                                <option value="Parent">Parent</option>
                                <option value="Colleague">Colleague</option>
                            </select>
                        </div>

                        <div class="flex justify-end gap-2 pt-2">
                            <button onClick={() => setShowAddCompanion(false)} class="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold">Cancel</button>
                            <button onClick={handleAddCompanion} class="px-4 py-1.5 bg-brand-500 text-slate-950 font-bold rounded-xl text-xs">Add Member</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal 2: Log Expense in Selected Currency */}
            {showAddExpense && expensesData && (
                <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
                        <h4 class="font-bold text-white text-base">Log Expense in {currObj.label}</h4>

                        <div class="space-y-3 text-xs">
                            <div>
                                <label class="text-slate-300 font-semibold block mb-1">Expense Title</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. Restaurant Dinner / Cab Fare" 
                                    value={expTitle}
                                    onChange={(e) => setExpTitle(e.target.value)}
                                    class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                                />
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Amount ({currObj.symbol})</label>
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        placeholder={`100.00 ${currObj.symbol}`} 
                                        value={expAmount}
                                        onChange={(e) => setExpAmount(e.target.value)}
                                        class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none font-bold"
                                    />
                                </div>

                                <div>
                                    <label class="text-slate-300 font-semibold block mb-1">Who Paid?</label>
                                    <select
                                        value={expPayer}
                                        onChange={(e) => setExpPayer(e.target.value)}
                                        class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                                    >
                                        {expensesData.companions.map(c => (
                                            <option key={c.id} value={c.name}>{c.name} ({c.relation})</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label class="text-slate-300 font-semibold block mb-1">Split Between</label>
                                <div class="flex flex-wrap gap-2 pt-1">
                                    {expensesData.companions.map(c => {
                                        const selected = selectedMembers.includes(c.name);
                                        return (
                                            <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => toggleMemberSelection(c.name)}
                                                class={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${
                                                    selected 
                                                        ? 'bg-brand-500/20 text-brand-400 border-brand-500/40' 
                                                        : 'bg-slate-800 text-slate-500 border-slate-700'
                                                }`}
                                            >
                                                {selected ? '✓ ' : '+ '}{c.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <div class="flex justify-end gap-2 pt-3 border-t border-slate-800">
                            <button onClick={() => setShowAddExpense(false)} class="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-bold">Cancel</button>
                            <button onClick={handleAddExpense} class="px-5 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs">Save & Split ({currObj.symbol})</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};
