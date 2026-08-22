// Feature 2: WeatherAlertBadge Component

window.WeatherAlertBadge = function WeatherAlertBadge({ cityId, cityTitle, month = 9 }) {
    const [weatherData, setWeatherData] = React.useState(null);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        if (!cityId) return;
        const fetchWeather = async () => {
            setLoading(true);
            try {
                const res = await window.GlobeAPI.getWeatherAlert(cityId, month);
                if (res.success) {
                    setWeatherData(res.weather);
                }
            } catch (err) {
                console.error("Weather fetch error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchWeather();
    }, [cityId, month]);

    if (loading || !weatherData) return null;

    const alertStyles = {
        warning: 'bg-indigo-950/80 border-indigo-700/80 text-indigo-200',
        caution: 'bg-amber-950/80 border-amber-700/80 text-amber-200',
        info: 'bg-sky-950/80 border-sky-700/80 text-sky-200',
        ideal: 'bg-emerald-950/80 border-emerald-700/80 text-emerald-200'
    };

    return (
        <div class="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
            
            {/* Top Badge Info */}
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xl">
                        <i class={`fa-solid ${weatherData.icon}`}></i>
                    </div>
                    <div>
                        <h4 class="font-bold text-white text-sm font-display flex items-center gap-2">
                            {cityTitle || 'Destination'} Climate Forecast
                            <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                                {weatherData.temp}
                            </span>
                        </h4>
                        <p class="text-xs text-slate-400">{weatherData.condition}</p>
                    </div>
                </div>

                <span class="text-xs font-extrabold text-brand-400 bg-brand-500/10 px-2.5 py-1 rounded-lg border border-brand-500/20">
                    <i class="fa-solid fa-cloud-sun mr-1"></i> Seasonal Alert
                </span>
            </div>

            {/* AI Seasonal Alert Banner */}
            <div class={`p-4 rounded-xl border flex items-start gap-3 text-xs ${alertStyles[weatherData.alert_level] || alertStyles.ideal}`}>
                <i class="fa-solid fa-triangle-exclamation text-lg mt-0.5 flex-shrink-0"></i>
                <div class="space-y-1">
                    <strong class="font-bold block text-sm">{weatherData.banner_title}</strong>
                    <p class="leading-relaxed">{weatherData.banner_text}</p>

                    {/* Alternative Months Recommendation */}
                    {weatherData.alt_months && weatherData.alt_months.length > 0 && (
                        <div class="pt-2 flex items-center gap-2">
                            <span class="font-bold text-[11px] text-slate-300">Recommended Alternate Months:</span>
                            <div class="flex gap-1.5">
                                {weatherData.alt_months.map(m => (
                                    <span key={m} class="px-2 py-0.5 bg-slate-900 text-brand-400 font-bold rounded text-[10px] border border-slate-700">
                                        {m}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

        </div>
    );
};
