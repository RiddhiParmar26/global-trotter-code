// Feature 3: SmartPackingList Component

window.SmartPackingList = function SmartPackingList({ trip }) {
    const [items, setItems] = React.useState([]);
    const [loading, setLoading] = React.useState(true);
    const [activeCategory, setActiveCategory] = React.useState('All');
    const [newItemName, setNewItemName] = React.useState('');
    const [newItemCategory, setNewItemCategory] = React.useState('Clothing');

    const loadPackingList = React.useCallback(async () => {
        if (!trip) return;
        setLoading(true);
        try {
            const data = await window.GlobeAPI.getPackingList(trip.id);
            if (data.success) {
                setItems(data.items);
            }
        } catch (err) {
            console.error("Packing list load error:", err);
        } finally {
            setLoading(false);
        }
    }, [trip]);

    React.useEffect(() => {
        loadPackingList();
    }, [loadPackingList]);

    const handleToggleItem = async (itemId, currentPacked) => {
        // Optimistic state update
        setItems(items.map(it => it.id === itemId ? { ...it, is_packed: !currentPacked } : it));
        await window.GlobeAPI.updatePackingItem(trip.id, {
            action: 'toggle',
            item_id: itemId,
            is_packed: !currentPacked
        });
    };

    const handleAddCustomItem = async (e) => {
        e.preventDefault();
        if (!newItemName) return;
        await window.GlobeAPI.updatePackingItem(trip.id, {
            action: 'add',
            category: newItemCategory,
            item_name: newItemName
        });
        setNewItemName('');
        loadPackingList();
    };

    if (!trip) return null;

    const packedCount = items.filter(i => i.is_packed).length;
    const packedPercent = items.length > 0 ? Math.round((packedCount / items.length) * 100) : 0;

    const categories = ['All', 'Clothing', 'Gear', 'Documents', 'Medications', 'Toiletries'];

    const filteredItems = activeCategory === 'All' ? items : items.filter(i => i.category === activeCategory);

    return (
        <div class="glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
            
            {/* Header */}
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                    <span class="text-xs font-extrabold text-amber-400 uppercase tracking-wider block mb-1">
                        <i class="fa-solid fa-suitcase-rolling mr-1"></i> AI Smart Preparation
                    </span>
                    <h3 class="text-xl font-bold font-display text-white">Smart Packing Checklist</h3>
                </div>

                <div class="text-right">
                    <span class="text-xs text-slate-400 block">Packed Status</span>
                    <span class="text-lg font-bold text-brand-400 font-display">{packedCount} of {items.length} Items ({packedPercent}%)</span>
                </div>
            </div>

            {/* Progress Bar */}
            <div class="space-y-1">
                <div class="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700">
                    <div 
                        class="h-full bg-brand-500 rounded-full transition-all duration-300 shadow-sm shadow-brand-500/50"
                        style={{ width: `${packedPercent}%` }}
                    ></div>
                </div>
            </div>

            {/* Add Custom Item Input */}
            <form onSubmit={handleAddCustomItem} class="flex flex-col sm:flex-row gap-2">
                <input 
                    type="text" 
                    placeholder="Add custom packing item (e.g. Camera lens)..." 
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-brand-500"
                />
                <select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                >
                    <option value="Clothing">Clothing</option>
                    <option value="Gear">Gear</option>
                    <option value="Documents">Documents</option>
                    <option value="Medications">Medications</option>
                    <option value="Toiletries">Toiletries</option>
                </select>
                <button
                    type="submit"
                    class="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs transition-all"
                >
                    + Add Item
                </button>
            </form>

            {/* Category Filter Pills */}
            <div class="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setActiveCategory(cat)}
                        class={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                            activeCategory === cat 
                                ? 'bg-brand-500 text-slate-950 shadow-md shadow-brand-500/20' 
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Items Checkbox Grid */}
            {loading ? (
                <div class="py-8 text-center text-slate-400 text-sm">Loading smart packing checklist...</div>
            ) : (
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredItems.map(item => (
                        <div 
                            key={item.id}
                            onClick={() => handleToggleItem(item.id, item.is_packed)}
                            class={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                                item.is_packed 
                                    ? 'bg-slate-950/60 border-slate-800 opacity-60 line-through text-slate-400' 
                                    : 'bg-slate-900/90 border-slate-800 text-white hover:border-slate-700'
                            }`}
                        >
                            <div class="flex items-center gap-3">
                                <div class={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold transition-all ${
                                    item.is_packed ? 'bg-emerald-500 text-slate-950' : 'border border-slate-600 bg-slate-800'
                                }`}>
                                    {item.is_packed && '✓'}
                                </div>
                                <span class="text-xs font-medium">{item.item_name}</span>
                            </div>

                            <span class="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                                {item.category}
                            </span>
                        </div>
                    ))}
                </div>
            )}

        </div>
    );
};
