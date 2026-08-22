// Authentication Modal Component with Admin Portal Login Button

window.AuthModal = function AuthModal({ onClose, onLoginSuccess }) {
    const [isLogin, setIsLogin] = React.useState(true);
    const [name, setName] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                const res = await window.GlobeAPI.login(email, password);
                if (res.success) {
                    onLoginSuccess(res.user);
                    onClose();
                } else {
                    setError(res.error || 'Login failed.');
                }
            } else {
                const res = await window.GlobeAPI.register(name, email, password);
                if (res.success) {
                    onLoginSuccess(res.user);
                    onClose();
                } else {
                    setError(res.error || 'Registration failed.');
                }
            }
        } catch (err) {
            console.error("Auth modal error:", err);
            setError("Network connection error.");
        } finally {
            setLoading(false);
        }
    };

    const handleQuickAdmin = async () => {
        setLoading(true);
        const res = await window.GlobeAPI.login('admin@globetrotter.io', 'admin123');
        if (res.success) {
            onLoginSuccess(res.user);
            onClose();
        }
        setLoading(false);
    };

    return (
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-2xl relative">
                <button 
                    onClick={onClose}
                    class="absolute top-5 right-5 text-slate-400 hover:text-white text-lg"
                >
                    ✕
                </button>

                <div class="border-b border-slate-800 pb-4">
                    <h3 class="text-xl font-bold font-display text-white">
                        {isLogin ? 'Sign In' : 'Create Account'}
                    </h3>
                    <p class="text-xs text-slate-400 mt-1">Access your saved trips, itinerary builder, and expenses.</p>
                </div>

                {error && (
                    <div class="p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-300 text-xs">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} class="space-y-4 text-xs">
                    {!isLogin && (
                        <div>
                            <label class="text-slate-300 font-semibold block mb-1">Full Name</label>
                            <input 
                                type="text" 
                                required
                                placeholder="Alex Morgan" 
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                            />
                        </div>
                    )}

                    <div>
                        <label class="text-slate-300 font-semibold block mb-1">Email Address</label>
                        <input 
                            type="email" 
                            required
                            placeholder="alex@globetrotter.io" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <div>
                        <label class="text-slate-300 font-semibold block mb-1">Password</label>
                        <input 
                            type="password" 
                            required
                            placeholder="••••••••" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-brand-500"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        class="w-full py-3 bg-brand-500 hover:bg-brand-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-brand-500/20"
                    >
                        {loading ? 'Authenticating...' : (isLogin ? 'Sign In' : 'Sign Up')}
                    </button>
                </form>

                <div class="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                    <button onClick={handleQuickAdmin} class="text-amber-400 font-bold hover:underline">
                        🔐 Quick Admin Portal Login
                    </button>

                    <button onClick={() => setIsLogin(!isLogin)} class="text-brand-400 font-bold hover:underline">
                        {isLogin ? 'Need an account? Register' : 'Have an account? Login'}
                    </button>
                </div>
            </div>
        </div>
    );
};
