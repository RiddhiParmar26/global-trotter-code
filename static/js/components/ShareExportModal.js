// Share & PDF Export Modal Component

window.ShareExportModal = function ShareExportModal({ trip, stops = [], activities = [], onClose, user, onTripCopied }) {
    const [copied, setCopied] = React.useState(false);
    const [copyingTrip, setCopyingTrip] = React.useState(false);

    if (!trip) return null;

    const shareUrl = `${window.location.origin}/#share=${trip.share_token || 'demo-share-token'}`;

    const handleCopyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
    };

    const handleCopyTripToAccount = async () => {
        setCopyingTrip(true);
        try {
            const res = await window.GlobeAPI.copyTrip(trip.id, user ? user.id : 1);
            if (res.success) {
                alert("Trip cloned successfully to your account!");
                if (onTripCopied) onTripCopied(res.new_trip_id);
                onClose();
            }
        } catch (err) {
            console.error("Copy trip error:", err);
        } finally {
            setCopyingTrip(false);
        }
    };

    const handlePrintPDF = () => {
        window.print();
    };

    return (
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
            <div class="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8">
                
                {/* Modal Header */}
                <div class="p-6 border-b border-slate-800 flex items-center justify-between no-print">
                    <div>
                        <span class="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                            <i class="fa-solid fa-share-nodes"></i> Share & Export Itinerary
                        </span>
                        <h2 class="text-xl font-bold font-display text-white">{trip.title}</h2>
                    </div>
                    <button 
                        onClick={onClose}
                        class="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
                    >
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>

                {/* Modal Content */}
                <div class="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
                    
                    {/* Share Link Generator Box */}
                    <div class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 no-print">
                        <label class="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                            Public Read-Only Share Link
                        </label>
                        <div class="flex items-center gap-2">
                            <input 
                                type="text" 
                                readOnly 
                                value={shareUrl}
                                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-brand-400 font-mono focus:outline-none"
                            />
                            <button
                                onClick={handleCopyLink}
                                class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 flex-shrink-0"
                            >
                                <i class={`fa-solid ${copied ? 'fa-check text-emerald-400' : 'fa-copy'}`}></i>
                                {copied ? 'Copied!' : 'Copy Link'}
                            </button>
                        </div>

                        <div class="flex items-center justify-between pt-2">
                            <span class="text-xs text-slate-400">Anyone with link can view read-only itinerary</span>
                            <button
                                onClick={handleCopyTripToAccount}
                                disabled={copyingTrip}
                                class="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                            >
                                <i class="fa-solid fa-clone"></i>
                                {copyingTrip ? 'Cloning...' : 'Copy Trip to My Account'}
                            </button>
                        </div>
                    </div>

                    {/* Printable PDF Itinerary Preview */}
                    <div class="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-6 text-left print-container">
                        
                        <div class="flex items-center justify-between border-b border-slate-800 pb-4">
                            <div>
                                <h1 class="text-2xl font-black font-display text-white">{trip.title}</h1>
                                <p class="text-xs text-slate-400">{trip.start_date} to {trip.end_date} • {trip.total_days} Days Trip</p>
                            </div>
                            <div class="text-right">
                                <span class="text-xs text-slate-400 block">Total Budget</span>
                                <span class="text-xl font-bold text-brand-400 font-display">${trip.budget}</span>
                            </div>
                        </div>

                        {/* Destinations Summary */}
                        <div class="space-y-2">
                            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Destinations & Cities</h3>
                            <div class="flex flex-wrap gap-2">
                                {stops.map(stop => (
                                    <span key={stop.id} class="bg-slate-800 text-slate-200 px-3 py-1 rounded-lg text-xs font-semibold border border-slate-700">
                                        📍 {stop.city_name} ({stop.nights} Nights)
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Activities List */}
                        <div class="space-y-3">
                            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider">Scheduled Activities & Attractions</h3>
                            <div class="space-y-2">
                                {activities.map((act, idx) => (
                                    <div key={act.id || idx} class="flex items-center justify-between bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-xs">
                                        <div class="flex items-center gap-3">
                                            <span class="w-6 h-6 rounded-full bg-slate-800 text-brand-400 font-bold flex items-center justify-center text-[10px]">
                                                {act.day_number}
                                            </span>
                                            <div>
                                                <h4 class="font-bold text-white">{act.title}</h4>
                                                <p class="text-[10px] text-slate-400">{act.city_name} • {act.category} • {act.scheduled_time}</p>
                                            </div>
                                        </div>
                                        <span class="font-bold text-emerald-400">${act.cost}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>

                </div>

                {/* Footer Print Actions */}
                <div class="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-end gap-3 no-print">
                    <button
                        onClick={onClose}
                        class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all"
                    >
                        Close
                    </button>
                    <button
                        onClick={handlePrintPDF}
                        class="px-5 py-2 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-brand-500/20 flex items-center gap-2"
                    >
                        <i class="fa-solid fa-print"></i>
                        Print / Save as PDF
                    </button>
                </div>

            </div>
        </div>
    );
};
