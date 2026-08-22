// Feature 5: EmergencyTipsHub Component

window.EmergencyTipsHub = function EmergencyTipsHub({ cityId, cityName }) {
    const [tipsData, setTipsData] = React.useState(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        if (!cityId) return;
        const fetchTips = async () => {
            setLoading(true);
            try {
                const res = await window.GlobeAPI.getEmergencyTips(cityId);
                if (res.success) {
                    setTipsData(res.tips);
                }
            } catch (err) {
                console.error("Emergency tips fetch error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchTips();
    }, [cityId]);

    if (loading || !tipsData) return null;

    return (
        <div class="glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
            
            {/* Header */}
            <div class="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                    <span class="text-xs font-extrabold text-red-400 uppercase tracking-wider block mb-1">
                        <i class="fa-solid fa-shield-halved mr-1"></i> Safety & Assistance Hub
                    </span>
                    <h3 class="text-xl font-bold font-display text-white">
                        {cityName || 'City'} Emergency & Local Tips
                    </h3>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Emergency Phone Hotline Cards */}
                <div class="bg-red-950/40 border border-red-900/60 rounded-2xl p-4 space-y-3">
                    <h4 class="text-xs font-bold text-red-300 uppercase tracking-wider flex items-center gap-1.5">
                        <i class="fa-solid fa-phone-volume text-red-400"></i> Emergency Hotlines
                    </h4>

                    <div class="space-y-2 text-xs">
                        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
                            <span class="text-slate-300 font-semibold">Police</span>
                            <a href={`tel:${tipsData.police}`} class="font-extrabold font-mono text-red-400 hover:underline">
                                📞 {tipsData.police}
                            </a>
                        </div>

                        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
                            <span class="text-slate-300 font-semibold">Ambulance</span>
                            <a href={`tel:${tipsData.ambulance}`} class="font-extrabold font-mono text-red-400 hover:underline">
                                🚑 {tipsData.ambulance}
                            </a>
                        </div>

                        <div class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
                            <span class="text-slate-300 font-semibold">Tourist Helpline</span>
                            <a href={`tel:${tipsData.tourist_helpline}`} class="font-extrabold font-mono text-emerald-400 hover:underline">
                                ℹ️ {tipsData.tourist_helpline}
                            </a>
                        </div>
                    </div>
                </div>

                {/* Local Survival Phrases */}
                <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 class="text-xs font-bold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
                        <i class="fa-solid fa-language text-brand-400"></i> Survival Phrases ({tipsData.language})
                    </h4>

                    <div class="space-y-2 text-xs max-h-48 overflow-y-auto">
                        {tipsData.phrases.map((p, idx) => (
                            <div key={idx} class="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                                <div class="flex justify-between font-bold text-white mb-0.5">
                                    <span>"{p.phrase}"</span>
                                    <span class="text-slate-400 font-normal text-[11px]">{p.translation}</span>
                                </div>
                                <span class="text-[10px] text-brand-400 italic">Pronunciation: {p.audio_hint}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Cultural Dos & Don'ts */}
                <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <h4 class="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                        <i class="fa-solid fa-handshake text-amber-400"></i> Cultural Etiquette Tips
                    </h4>

                    <div class="space-y-2 text-xs max-h-48 overflow-y-auto">
                        {tipsData.cultural_tips.map((c, idx) => (
                            <div key={idx} class="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-0.5">
                                <span class="font-bold text-amber-400 text-[11px] uppercase tracking-wider block">
                                    {c.category}
                                </span>
                                <p class="text-slate-300 text-[11px] leading-relaxed">{c.tip}</p>
                            </div>
                        ))}
                    </div>
                </div>

            </div>

        </div>
    );
};
