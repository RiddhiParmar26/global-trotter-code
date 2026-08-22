// Landing Page & Mandatory Auth Login / Register / Admin Portal Modal Component

window.LandingAuthPage = function LandingAuthPage({ onLoginSuccess }) {
    const [authMode, setAuthMode] = React.useState('login'); // 'login' | 'register' | 'admin'
    const [name, setName] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);

    // Switch Auth Mode
    const handleSwitchMode = (mode) => {
        setAuthMode(mode);
        setError('');
        if (mode === 'admin') {
            setEmail('admin@globetrotter.io');
            setPassword('admin123');
        } else if (mode === 'login' && email === 'admin@globetrotter.io') {
            setEmail('');
            setPassword('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (authMode === 'register') {
                if (!name) {
                    setError('Please enter your full name.');
                    setLoading(false);
                    return;
                }
                const res = await window.GlobeAPI.register(name, email, password);
                if (res.success) {
                    onLoginSuccess(res.user);
                } else {
                    setError(res.error || 'Registration failed.');
                }
            } else {
                // User Login or Admin Login
                const res = await window.GlobeAPI.login(email, password);
                if (res.success) {
                    onLoginSuccess(res.user);
                } else {
                    setError(res.error || 'Invalid credentials. Please check your email and password.');
                }
            }
        } catch (err) {
            setError(err.message || 'Server connection error.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div class="min-h-screen bg-[#08121a] text-slate-100 flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
            
            {/* Background Glows */}
            <div class="absolute -top-32 -left-32 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

            {/* Header Brand */}
            <header class="max-w-7xl mx-auto w-full flex items-center justify-between py-4 relative z-10">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-brand-500/20">
                        <i class="fa-solid fa-compass text-slate-950 text-xl"></i>
                    </div>
                    <div>
                        <h1 class="text-xl font-black font-display tracking-tight text-white">Globe Trotter</h1>
                        <p class="text-[10px] text-brand-400 font-bold uppercase tracking-wider">Multi-City AI Travel Planner</p>
                    </div>
                </div>

                <div class="text-xs text-slate-400 font-semibold hidden sm:block">
                    🔐 Account Authentication & Admin Portal
                </div>
            </header>

            {/* Main Auth Form Container */}
            <main class="max-w-md mx-auto w-full relative z-10 my-8">
                <div class="glass-panel border border-emerald-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
                    
                    {/* MODE SELECTION TABS (USER LOGIN | REGISTER | ADMIN PORTAL) */}
                    <div class="grid grid-cols-3 gap-1 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 text-xs">
                        <button
                            type="button"
                            onClick={() => handleSwitchMode('login')}
                            class={`py-2 rounded-xl font-bold transition-all ${
                                authMode === 'login'
                                    ? 'bg-brand-500 text-slate-950 shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            👤 Sign In
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSwitchMode('register')}
                            class={`py-2 rounded-xl font-bold transition-all ${
                                authMode === 'register'
                                    ? 'bg-brand-500 text-slate-950 shadow'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            ✍️ Register
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSwitchMode('admin')}
                            class={`py-2 rounded-xl font-bold transition-all ${
                                authMode === 'admin'
                                    ? 'bg-amber-500 text-slate-950 shadow font-black'
                                    : 'text-amber-400 hover:text-amber-300'
                            }`}
                        >
                            🛡️ Admin
                        </button>
                    </div>

                    <div class="text-center space-y-2">
                        <span class={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider inline-block ${
                            authMode === 'admin' 
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' 
                                : 'bg-brand-500/20 text-brand-400 border border-brand-500/40'
                        }`}>
                            {authMode === 'admin' ? '🛡️ Administrator Control Panel' : (authMode === 'login' ? 'Welcome Back' : 'Create Free Account')}
                        </span>
                        <h2 class="text-2xl font-black font-display text-white">
                            {authMode === 'admin' ? 'Admin Portal Access' : (authMode === 'login' ? 'Sign In to Globe Trotter' : 'Join Globe Trotter Today')}
                        </h2>
                        <p class="text-xs text-slate-400">
                            {authMode === 'admin' 
                                ? 'Enter administrator security credentials to view registered users and platform logs.' 
                                : (authMode === 'login' ? 'Enter your email and password to access your trip itineraries.' : 'Create your traveler profile to start building travel plans.')}
                        </p>
                    </div>

                    {error && (
                        <div class="bg-red-500/10 border border-red-500/40 text-red-300 p-3 rounded-2xl text-xs font-semibold text-center">
                            ⚠️ {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} class="space-y-4 text-xs">
                        
                        {authMode === 'register' && (
                            <div>
                                <label class="text-slate-300 font-bold block mb-1">Full Name</label>
                                <input 
                                    type="text"
                                    required
                                    placeholder="e.g. Alex Morgan"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-semibold focus:outline-none focus:border-brand-500"
                                />
                            </div>
                        )}

                        <div>
                            <label class="text-slate-300 font-bold block mb-1">
                                {authMode === 'admin' ? 'Administrator Email' : 'Email Address'}
                            </label>
                            <input 
                                type="email"
                                required
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-semibold focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <div>
                            <label class="text-slate-300 font-bold block mb-1">Password</label>
                            <input 
                                type="password"
                                required
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                class="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-semibold focus:outline-none focus:border-brand-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            class={`w-full py-3.5 font-black text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 ${
                                authMode === 'admin'
                                    ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20'
                                    : 'bg-brand-500 hover:bg-brand-600 text-slate-950 shadow-brand-500/20'
                            }`}
                        >
                            {loading ? (
                                <span>Authenticating...</span>
                            ) : (
                                <span>{authMode === 'admin' ? '🛡️ Access Admin Portal ➔' : (authMode === 'login' ? 'Sign In ➔' : 'Create Free Account ➔')}</span>
                            )}
                        </button>
                    </form>

                    {/* Admin Pre-Fill Hint Button */}
                    {authMode === 'admin' && (
                        <div class="bg-amber-500/10 p-3 rounded-2xl border border-amber-500/30 text-[11px] text-amber-300 text-center space-y-1">
                            <span class="font-bold block">Administrator Test Credentials:</span>
                            <p class="font-mono text-white">admin@globetrotter.io / admin123</p>
                        </div>
                    )}

                </div>
            </main>

            {/* Footer */}
            <footer class="max-w-7xl mx-auto w-full text-center text-xs text-slate-500 py-4 relative z-10">
                © 2026 Globe Trotter Inc. All Rights Reserved.
            </footer>
        </div>
    );
};
