// Globe Trotter Main React Application Entry (With Dynamic N-Member Cost Engine & Origin Distance Calculator)

const App = () => {
    const [user, setUser] = React.useState(() => {
        try {
            const saved = localStorage.getItem('globetrotter_user');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            return null;
        }
    });

    const [appState, setAppState] = React.useState(() => {
        try {
            const saved = localStorage.getItem('globetrotter_user');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.role === 'admin') return 'admin';
            }
        } catch (e) {}
        return 'trip_setup';
    });

    const [currency, setCurrency] = React.useState('INR'); // Default strictly to INR (₹)
    const [originCity, setOriginCity] = React.useState('Ahmedabad'); // Starting / Home City
    const [memberCount, setMemberCount] = React.useState(3); // Dynamic Group Member Count (1, 2, 4, 5, 8, 10+)

    const [tripSetupParams, setTripSetupParams] = React.useState(null);
    const [totalDays, setTotalDays] = React.useState(5);
    const [totalBudget, setTotalBudget] = React.useState(15000);
    const [selectedCityForAI, setSelectedCityForAI] = React.useState(null);

    // Active Trip State
    const [activeTrip, setActiveTrip] = React.useState(null);
    const [activeTripStops, setActiveTripStops] = React.useState([]);
    const [activeTripActivities, setActiveTripActivities] = React.useState([]);

    // Modals
    const [showAuthModal, setShowAuthModal] = React.useState(false);
    const [showShareModal, setShowShareModal] = React.useState(false);

    // Persist logged user to localStorage
    const handleSetUser = (userObj) => {
        setUser(userObj);
        if (userObj) {
            localStorage.setItem('globetrotter_user', JSON.stringify(userObj));
            if (userObj.role === 'admin') {
                setAppState('admin');
            } else if (appState === 'admin') {
                setAppState('trip_setup');
            }
        } else {
            localStorage.removeItem('globetrotter_user');
            setAppState('trip_setup');
        }
    };

    // Check shared URL token on load
    React.useEffect(() => {
        const hash = window.location.hash;
        if (hash.includes('share=')) {
            const token = hash.split('share=')[1];
            window.GlobeAPI.getSharedTrip(token).then(res => {
                if (res.success) {
                    setActiveTrip(res.trip);
                    setActiveTripStops(res.stops);
                    setActiveTripActivities(res.activities);
                    setAppState('builder');
                }
            }).catch(console.error);
        }
    }, []);

    const loadTripDetails = async (tripId) => {
        try {
            const res = await window.GlobeAPI.getTripDetails(tripId);
            if (res.success) {
                setActiveTrip(res.trip);
                setActiveTripStops(res.stops);
                setActiveTripActivities(res.activities);
            }
        } catch (err) {
            console.error("Error loading trip details:", err);
        }
    };

    const handleGenerateMap = (params) => {
        setTripSetupParams(params);
        setTotalDays(params.totalDays);
        setTotalBudget(params.totalBudget);
        if (params.originCity) setOriginCity(params.originCity);
        if (params.members) setMemberCount(params.members);
        setAppState('map');
    };

    const handleSelectAIRoute = async (route) => {
        try {
            const stopsData = route.stops.map(s => ({
                destination_id: s.city.id,
                nights: s.nights
            }));

            const res = await window.GlobeAPI.createTrip({
                user_id: user ? user.id : 1,
                title: tripSetupParams ? tripSetupParams.title : route.name,
                description: route.description,
                group_type: tripSetupParams ? tripSetupParams.groupType : 'Friends',
                member_count: memberCount,
                total_days: totalDays,
                budget: totalBudget,
                origin_city: originCity,
                cover_image: route.stops[0].city.image_url,
                stops: stopsData
            });

            if (res.success) {
                if (tripSetupParams && tripSetupParams.companions) {
                    for (const c of tripSetupParams.companions) {
                        if (c.relation !== 'Self') {
                            await window.GlobeAPI.addCompanion(res.trip_id, c.name, '', c.relation);
                        }
                    }
                }

                setSelectedCityForAI(null);
                await loadTripDetails(res.trip_id);
                setAppState('builder');
            }
        } catch (err) {
            console.error("Failed to create trip from AI route:", err);
        }
    };

    if (!user) {
        return (
            <window.LandingAuthPage 
                onLoginSuccess={(loggedUser) => handleSetUser(loggedUser)}
            />
        );
    }

    return (
        <div class="min-h-screen flex flex-col bg-[#08121a] text-slate-100">
            
            {/* Top Navigation */}
            <window.Navbar 
                activeTab={appState}
                setActiveTab={setAppState}
                user={user}
                onOpenAuth={() => setShowAuthModal(true)}
                activeTrip={activeTrip}
                currency={currency}
                setCurrency={setCurrency}
            />

            {/* Main View Container */}
            <main class="flex-1">
                
                {/* STEP 2: MANDATORY INITIAL TRIP SETUP FORM */}
                {appState === 'trip_setup' && user.role !== 'admin' && (
                    <window.CreateTripModal 
                        user={user}
                        onGenerateMap={handleGenerateMap}
                        currency={currency}
                        setCurrency={setCurrency}
                        originCity={originCity}
                        setOriginCity={setOriginCity}
                    />
                )}

                {/* STEP 3: STATE & CITY DISCOVERY EXPLORER */}
                {appState === 'map' && (
                    <window.StateExplorer 
                        totalDays={totalDays}
                        setTotalDays={setTotalDays}
                        totalBudget={totalBudget}
                        setTotalBudget={setTotalBudget}
                        originCity={originCity}
                        setOriginCity={setOriginCity}
                        memberCount={memberCount}
                        setMemberCount={setMemberCount}
                        onSelectCity={(city) => setSelectedCityForAI(city)}
                        currency={currency}
                        setCurrency={setCurrency}
                    />
                )}

                {/* My Trips Dashboard */}
                {appState === 'trips' && (
                    <window.MyTripsDashboard 
                        user={user}
                        onSelectTrip={(id) => {
                            loadTripDetails(id);
                            setAppState('builder');
                        }}
                        onNewTrip={() => setAppState('trip_setup')}
                    />
                )}

                {/* Interactive Itinerary Builder & Cost Analytics */}
                {appState === 'builder' && (
                    <div class="max-w-7xl mx-auto px-4 py-8 space-y-8">
                        <window.ItineraryBuilder 
                            trip={activeTrip}
                            stops={activeTripStops}
                            activities={activeTripActivities}
                            currency={currency}
                            onRefreshTrip={() => activeTrip && loadTripDetails(activeTrip.id)}
                            onOpenShareExport={() => setShowShareModal(true)}
                        />

                        <window.CostAnalytics 
                            trip={activeTrip}
                            stops={activeTripStops}
                            activities={activeTripActivities}
                            currency={currency}
                        />
                    </div>
                )}

                {/* User Profile & Preferences */}
                {appState === 'profile' && (
                    <window.ProfileSettings 
                        user={user}
                        onUpdateUser={(updated) => handleSetUser(updated)}
                        onLogout={() => handleSetUser(null)}
                    />
                )}

                {/* DEDICATED ADMIN CONTROL PANEL */}
                {appState === 'admin' && (
                    <window.AdminDashboard />
                )}

            </main>

            {/* AI Route Selection Drawer Modal */}
            {selectedCityForAI && (
                <window.AIRouteDrawer 
                    city={selectedCityForAI}
                    totalDays={totalDays}
                    totalBudget={totalBudget}
                    currency={currency}
                    originCity={originCity}
                    members={memberCount}
                    onClose={() => setSelectedCityForAI(null)}
                    onSelectRoute={handleSelectAIRoute}
                />
            )}

            {/* Auth Modal */}
            {showAuthModal && (
                <window.AuthModal 
                    onClose={() => setShowAuthModal(false)}
                    onLoginSuccess={(loggedUser) => handleSetUser(loggedUser)}
                />
            )}

            {/* Share & Export PDF Modal */}
            {showShareModal && activeTrip && (
                <window.ShareExportModal 
                    trip={activeTrip}
                    stops={activeTripStops}
                    activities={activeTripActivities}
                    user={user}
                    onClose={() => setShowShareModal(false)}
                    onTripCopied={(newId) => {
                        loadTripDetails(newId);
                        setAppState('builder');
                    }}
                />
            )}

        </div>
    );
};

// Render Application
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
