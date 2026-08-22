// ProfileSettings Component (User Profile & Settings - Odoo Spec #12)

window.ProfileSettings = function ProfileSettings({ user, onUpdateUser, onLogout }) {
    const [name, setName] = React.useState(user ? user.name : '');
    const [avatarUrl, setAvatarUrl] = React.useState(user ? user.avatar_url : '');
    const [language, setLanguage] = React.useState(user ? user.language || 'English' : 'English');
    const [saving, setSaving] = React.useState(false);
    const [message, setMessage] = React.useState(null);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);
        try {
            const res = await window.GlobeAPI.updateProfile({
                user_id: user ? user.id : 1,
                name: name,
                avatar_url: avatarUrl,
                language: language
            });
            if (res.success) {
                setMessage("Profile updated successfully!");
                if (onUpdateUser) onUpdateUser(res.user);
            }
        } catch (err) {
            console.error("Profile update error:", err);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div class="max-w-3xl mx-auto px-4 py-8 space-y-6">
            
            <div class="glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
                
                <div class="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div>
                        <h1 class="text-2xl font-bold font-display text-white flex items-center gap-2">
                            <i class="fa-solid fa-user-gear text-brand-400"></i>
                            User Profile & Preferences
                        </h1>
                        <p class="text-xs text-slate-400">Manage account details and travel preferences</p>
                    </div>

                    <button
                        onClick={onLogout}
                        class="px-4 py-2 bg-red-950/60 hover:bg-red-900 text-red-300 rounded-xl text-xs font-bold transition-all border border-red-800/40 flex items-center gap-2"
                    >
                        <i class="fa-solid fa-right-from-bracket"></i>
                        Sign Out
                    </button>
                </div>

                {message && (
                    <div class="p-3 bg-emerald-950/60 border border-emerald-800 text-emerald-300 rounded-xl text-xs">
                        {message}
                    </div>
                )}

                <form onSubmit={handleSave} class="space-y-4">
                    
                    <div class="flex items-center gap-4 py-2">
                        <img 
                            src={avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} 
                            alt={name} 
                            class="w-16 h-16 rounded-full object-cover border-2 border-brand-500 shadow-md"
                        />
                        <div class="flex-1">
                            <label class="text-xs font-semibold text-slate-300 block mb-1">Avatar Image URL</label>
                            <input 
                                type="text"
                                value={avatarUrl}
                                onChange={(e) => setAvatarUrl(e.target.value)}
                                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label class="text-xs font-semibold text-slate-300 block mb-1">Full Name</label>
                        <input 
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <div>
                        <label class="text-xs font-semibold text-slate-300 block mb-1">Language Preference</label>
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value)}
                            class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-brand-500"
                        >
                            <option value="English">English</option>
                            <option value="French">French (Français)</option>
                            <option value="Spanish">Spanish (Español)</option>
                            <option value="Japanese">Japanese (日本語)</option>
                            <option value="German">German (Deutsch)</option>
                        </select>
                    </div>

                    <div class="pt-4 border-t border-slate-800 flex justify-end">
                        <button
                            type="submit"
                            disabled={saving}
                            class="px-6 py-2.5 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-md shadow-brand-500/20"
                        >
                            {saving ? 'Saving Changes...' : 'Save Settings'}
                        </button>
                    </div>

                </form>

            </div>

        </div>
    );
};
