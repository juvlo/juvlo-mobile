import React, { useState, useEffect } from 'react';
import { 
  Home, Search, Plus, Users, Trophy, User, 
  MapPin, Clock, Calendar, X, Play, MoreHorizontal, 
  Medal, ShieldAlert, ArrowLeft, SlidersHorizontal, Check, Zap,
  Moon, Sun, Map as MapIcon, List
} from 'lucide-react';

// --- MOCK DATA ---
const MOCK_GAMES = [
  { id: 1, title: 'Catan: Seafarers', host: 'Alex M.', distance: '0.8 mi', time: 'Tonight, 7:00 PM', filledSpots: 3, maxSpots: 4, type: 'Strategy', price: 0, priceDest: null, visibility: 'PUBLIC', location: 'The Boardroom Cafe', image: 'https://images.unsplash.com/photo-1611891487122-207579d67d98?auto=format&fit=crop&q=80&w=400', mapX: '35%', mapY: '45%' },
  { id: 2, title: 'Texas Hold\'em', host: 'Sarah T.', distance: '1.2 mi', time: 'Tomorrow, 8:30 PM', filledSpots: 5, maxSpots: 8, type: 'Card Game', price: 10, priceDest: 'TO_HOST', visibility: 'PUBLIC', location: 'Sarah\'s Place', image: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?auto=format&fit=crop&q=80&w=400', mapX: '65%', mapY: '25%' },
  { id: 3, title: 'Scythe', host: 'Marcus J.', distance: '3.5 mi', time: 'Saturday, 1:00 PM', filledSpots: 4, maxSpots: 5, type: 'Heavy Strategy', price: 5, priceDest: 'TO_VENUE', visibility: 'FRIENDS_ONLY', location: 'Dice & Drinks', image: 'https://images.unsplash.com/photo-1633394685186-b4d081f21cc4?auto=format&fit=crop&q=80&w=400', mapX: '50%', mapY: '75%' },
];

const MOCK_RANKS = [
  { id: 1, name: 'Sarah Thompson', points: 2450, rank: 1, avatar: 'https://i.pravatar.cc/150?u=2' },
  { id: 2, name: 'You', points: 2120, rank: 2, avatar: 'https://i.pravatar.cc/150?u=99' },
  { id: 3, name: 'Marcus J.', points: 1980, rank: 3, avatar: 'https://i.pravatar.cc/150?u=4' },
];

const MOCK_FRIENDS = [
  { id: 1, name: 'Alex Miller', status: 'Online', handle: '@alexplays', avatar: 'https://i.pravatar.cc/150?u=1' },
  { id: 2, name: 'Sarah Thompson', status: 'In a game', handle: '@sarahboard', avatar: 'https://i.pravatar.cc/150?u=2' },
  { id: 3, name: 'David Chen', status: 'Offline', handle: '@dchen', avatar: 'https://i.pravatar.cc/150?u=3' },
];

// --- STYLES ---
const customStyles = `
  .hide-scrollbar::-webkit-scrollbar { display: none; }
  .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
  
  /* Adaptive Glass Navigation */
  .glass-nav { background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
  .dark .glass-nav { background: rgba(15, 23, 42, 0.85); }
  
  /* Floating Pill Nav */
  .floating-nav { 
    background: rgba(255, 255, 255, 0.8); 
    backdrop-filter: blur(32px); -webkit-backdrop-filter: blur(32px); 
    border: 1px solid rgba(255, 255, 255, 0.9); 
    box-shadow: 0 20px 40px rgba(0,0,0,0.1); 
  }
  .dark .floating-nav { 
    background: rgba(15, 15, 20, 0.7); 
    border: 1px solid rgba(255, 255, 255, 0.1); 
    box-shadow: 0 20px 40px rgba(0,0,0,0.5); 
  }
  
  /* Animations */
  .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  .animate-slide-up-sheet { animation: slideUpSheet 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
  
  @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
  @keyframes slideUpSheet { from { transform: translateY(100%); } to { transform: translateY(0); } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
`;

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentTab, setCurrentTab] = useState('home');
  const [activeSession, setActiveSession] = useState(null); 
  const [fullScreenView, setFullScreenView] = useState(null);
  
  // Theme State (Default to user's system preference, or light)
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Check system preference on load
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDarkMode(true);
    }
  }, []);

  // Theme Toggle Button (For testing purposes in the preview)
  const ThemeToggle = () => (
    <button
      onClick={() => setIsDarkMode(!isDarkMode)}
      className="absolute top-6 right-6 z-50 p-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-full shadow-lg text-gray-800 dark:text-white active:scale-95 transition-all hover:bg-gray-50 dark:hover:bg-slate-700"
      title="Toggle Light/Dark Mode"
    >
      {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );

  const wrapperClass = isDarkMode ? 'dark' : '';

  if (!isAuthenticated) {
    return (
      <div className={wrapperClass}>
        <LoginScreen onLogin={() => setIsAuthenticated(true)} ThemeToggle={ThemeToggle} />
      </div>
    );
  }

  // Router for full screen overlays
  if (fullScreenView) {
    return (
      <div className={`flex justify-center bg-gray-100 dark:bg-black min-h-screen font-sans transition-colors duration-300 ${wrapperClass}`}>
        <style>{customStyles}</style>
        <div className="w-full max-w-[430px] bg-white dark:bg-slate-950 h-screen overflow-hidden relative shadow-2xl flex flex-col animate-slide-up transition-colors duration-300">
          <ThemeToggle />
          {fullScreenView === 'gameDetail' && (
             <GameDetailScreen session={activeSession} onBack={() => setFullScreenView(null)} onLogResult={() => setFullScreenView('logResult')} />
          )}
          {fullScreenView === 'logResult' && (
             <LogResultScreen session={activeSession} onBack={() => setFullScreenView('gameDetail')} onConfirm={() => setFullScreenView('gameOver')} />
          )}
          {fullScreenView === 'gameOver' && (
             <GameOverScreen onComplete={() => { setFullScreenView(null); setActiveSession(null); setCurrentTab('profile'); }} />
          )}
        </div>
      </div>
    );
  }

  // Main App Layout
  return (
    <div className={`flex justify-center bg-gray-100 dark:bg-black min-h-screen font-sans transition-colors duration-300 ${wrapperClass}`}>
      <style>{customStyles}</style>
      <div className="w-full max-w-[430px] bg-gray-50 dark:bg-slate-950 h-screen overflow-hidden relative shadow-[0_0_40px_rgba(0,0,0,0.1)] dark:shadow-[0_0_40px_rgba(0,0,0,0.5)] flex flex-col transition-colors duration-300">
        
        <ThemeToggle />

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto hide-scrollbar pb-32 text-gray-900 dark:text-slate-50">
          {currentTab === 'home' && <HomeTab />}
          {currentTab === 'games' && <GamesTab onOpenSession={(s) => { setActiveSession(s); setFullScreenView('gameDetail'); }} />}
          {currentTab === 'friends' && <FriendsTab />}
          {currentTab === 'ranks' && <RanksTab />}
          {currentTab === 'profile' && <ProfileTab onLogout={() => setIsAuthenticated(false)} />}
        </div>

        {/* Floating Bottom Navigation */}
        <div className="absolute bottom-6 left-6 right-6 z-40">
          <div className="floating-nav rounded-full px-6 py-4 flex justify-between items-center transition-all duration-300">
            <NavItem icon={<Home size={22} />} label="Home" isActive={currentTab === 'home'} onClick={() => setCurrentTab('home')} />
            <NavItem icon={<Play size={22} />} label="Games" isActive={currentTab === 'games'} onClick={() => setCurrentTab('games')} />
            <NavItem icon={<Users size={22} />} label="Friends" isActive={currentTab === 'friends'} onClick={() => setCurrentTab('friends')} />
            <NavItem icon={<Trophy size={22} />} label="Ranks" isActive={currentTab === 'ranks'} onClick={() => setCurrentTab('ranks')} />
            <NavItem icon={<User size={22} />} label="Profile" isActive={currentTab === 'profile'} onClick={() => setCurrentTab('profile')} />
          </div>
        </div>
      </div>
    </div>
  );
}

// --- SCREENS & TABS ---

function LoginScreen({ onLogin, ThemeToggle }) {
  return (
    <div className="flex justify-center bg-gray-100 dark:bg-black min-h-screen font-sans transition-colors duration-300">
      <style>{customStyles}</style>
      <div className="w-full max-w-[430px] bg-white dark:bg-slate-950 h-screen overflow-hidden relative shadow-2xl flex flex-col justify-center px-8 transition-colors duration-300">
        
        <ThemeToggle />

        {/* Ambient background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-orange-500/10 dark:bg-orange-500/20 blur-[100px] rounded-full pointer-events-none"></div>

        <div className="flex flex-col items-center mb-10 animate-fade-in relative z-10">
          {/* Logo */}
          <div className="relative w-28 h-28 mb-6 flex items-center justify-center">
             <div className="absolute inset-0 border-4 border-gray-100 dark:border-slate-800 rounded-3xl transform rotate-45 transition-colors duration-300"></div>
             <div className="w-16 h-16 bg-orange-500 rounded-2xl shadow-[0_4px_20px_rgba(249,115,22,0.3)] dark:shadow-[0_0_30px_rgba(249,115,22,0.4)] flex items-center justify-center transform -rotate-12">
                <div className="grid grid-cols-2 gap-2">
                   <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                   <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                   <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                   <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                </div>
             </div>
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2 transition-colors duration-300">juvlo</h1>
          <p className="text-orange-500 font-bold tracking-[0.2em] text-xs">FIND. JOIN. PLAY.</p>
        </div>

        <div className="space-y-4 w-full animate-slide-up relative z-10" style={{ animationDelay: '0.1s' }}>
          
          {/* Standard Login */}
          <div className="space-y-3 mb-6">
            <input 
              type="email" 
              placeholder="Email address" 
              className="w-full px-5 py-4 rounded-2xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors duration-300"
            />
            <input 
              type="password" 
              placeholder="Password" 
              className="w-full px-5 py-4 rounded-2xl bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors duration-300"
            />
            <button 
              onClick={onLogin}
              className="w-full bg-orange-500 text-white font-bold text-lg py-4 rounded-2xl shadow-[0_4px_20px_rgba(249,115,22,0.3)] active:scale-95 transition-transform"
            >
              Sign In
            </button>
          </div>

          <div className="flex items-center gap-4 py-2">
             <div className="flex-1 h-px bg-gray-200 dark:bg-slate-800 transition-colors duration-300"></div>
             <span className="text-gray-400 dark:text-slate-500 text-sm font-medium transition-colors duration-300">OR</span>
             <div className="flex-1 h-px bg-gray-200 dark:bg-slate-800 transition-colors duration-300"></div>
          </div>

          {/* OAuth Buttons */}
          <button onClick={onLogin} className="w-full bg-black text-white dark:bg-white dark:text-black font-bold text-base py-3.5 rounded-2xl flex items-center justify-center gap-3 active:scale-95 transition-all duration-300 shadow-sm hover:opacity-90">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.62-1.496 3.6-2.998 1.14-1.675 1.606-3.296 1.624-3.376-.039-.013-3.156-1.213-3.181-4.825-.026-3.041 2.484-4.52 2.597-4.59-1.425-2.083-3.626-2.368-4.41-2.42-1.924-.22-3.79 1.146-4.515 1.146zM15.116 4.341c.828-1.002 1.385-2.396 1.233-3.784-1.183.047-2.639.785-3.493 1.812-.767.906-1.405 2.333-1.225 3.693 1.317.102 2.656-.723 3.485-1.721z" />
            </svg>
            Continue with Apple
          </button>
          <button onClick={onLogin} className="w-full bg-white border border-gray-200 text-gray-900 dark:bg-slate-900 dark:border-slate-800 dark:text-white font-bold text-base py-3.5 rounded-2xl flex items-center justify-center gap-3 active:scale-95 transition-all duration-300 shadow-sm hover:bg-gray-50 dark:hover:bg-slate-800">
            <svg viewBox="0 0 24 24" className="w-5 h-5">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}

function HomeTab() {
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'map'
  const [selectedGameOnMap, setSelectedGameOnMap] = useState(null);

  // Simulate network request
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="pt-14 pb-6 px-6 animate-fade-in relative">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-gray-500 dark:text-slate-400 text-sm font-medium mb-1 transition-colors">Location</h2>
          <div className="flex items-center gap-1 text-gray-900 dark:text-white transition-colors">
            <MapPin size={16} className="text-orange-500" />
            <h1 className="text-xl font-bold">San Francisco, CA</h1>
          </div>
        </div>
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 mt-2 transition-colors">
          <img src="https://i.pravatar.cc/150?u=99" alt="Avatar" className="w-full h-full object-cover" />
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-3.5 text-gray-400 dark:text-slate-400 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Find games nearby..." 
            className="w-full bg-white dark:bg-slate-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 py-3.5 pl-12 pr-4 rounded-2xl border border-gray-200 dark:border-slate-800 focus:outline-none focus:border-orange-500 shadow-sm transition-colors duration-300"
          />
        </div>
        <button 
          onClick={() => setShowFilters(true)}
          className="w-14 h-14 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 flex items-center justify-center text-gray-600 dark:text-white active:bg-gray-50 dark:active:bg-slate-800 shadow-sm transition-colors duration-300"
        >
          <SlidersHorizontal size={20} />
        </button>
      </div>

      {/* View Toggle */}
      <div className="flex bg-gray-200 dark:bg-slate-900 p-1.5 rounded-2xl mb-8 transition-colors duration-300 shadow-inner">
        <button 
          onClick={() => setViewMode('list')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${viewMode === 'list' ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-300'}`}
        >
          <List size={18} /> List
        </button>
        <button 
          onClick={() => setViewMode('map')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${viewMode === 'map' ? 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-300'}`}
        >
          <MapIcon size={18} /> Map
        </button>
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">
          {viewMode === 'list' ? 'Upcoming Sessions' : 'Nearby Games'}
        </h3>
        {viewMode === 'map' && <span className="text-xs font-bold text-orange-500 bg-orange-100 dark:bg-orange-500/20 px-2 py-1 rounded-full">{MOCK_GAMES.length} Found</span>}
      </div>

      {viewMode === 'list' ? (
        <div className="space-y-5">
          {isLoading ? (
            <>
              <GameCardSkeleton />
              <GameCardSkeleton />
              <GameCardSkeleton />
            </>
          ) : (
            MOCK_GAMES.map(game => <GameCard key={game.id} game={game} />)
          )}
        </div>
      ) : (
        <div className="w-full h-[450px] relative bg-gray-100 dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-inner transition-colors duration-300">
          {isLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-gray-200 dark:bg-slate-800 animate-pulse transition-colors duration-300">
              <MapIcon size={48} className="text-gray-300 dark:text-slate-700" />
            </div>
          ) : (
            <>
              {/* Map Background Simulation */}
              <div className="absolute inset-0 opacity-20 dark:opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)', backgroundSize: '24px 24px', color: 'gray' }}></div>
              <div className="absolute top-10 left-10 w-32 h-32 bg-green-400 dark:bg-green-600 rounded-full blur-[40px] opacity-30"></div>
              <div className="absolute bottom-20 right-10 w-48 h-48 bg-blue-400 dark:bg-blue-600 rounded-full blur-[50px] opacity-20"></div>
              <div className="absolute top-1/2 left-1/4 w-full h-2 bg-gray-300 dark:bg-slate-700 transform -rotate-12 opacity-50"></div>
              <div className="absolute top-1/4 left-1/2 w-2 h-full bg-gray-300 dark:bg-slate-700 transform rotate-12 opacity-50"></div>

              {/* Clickable background to deselect pin */}
              <div className="absolute inset-0 z-0" onClick={() => setSelectedGameOnMap(null)}></div>

              {/* Map Pins */}
              {MOCK_GAMES.map(game => (
                <div 
                  key={game.id}
                  className={`absolute transform -translate-x-1/2 -translate-y-full transition-all duration-300 ${selectedGameOnMap?.id === game.id ? 'scale-110 z-20' : 'scale-100 z-10 hover:scale-105'}`}
                  style={{ left: game.mapX, top: game.mapY }}
                  onClick={() => setSelectedGameOnMap(game)}
                >
                  <div className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold shadow-md cursor-pointer flex items-center gap-1 border-2 transition-colors duration-300 ${selectedGameOnMap?.id === game.id ? 'bg-orange-500 text-white border-white dark:border-slate-800' : 'bg-white dark:bg-slate-800 text-gray-900 dark:text-white border-gray-200 dark:border-slate-700'}`}>
                     {game.price === 0 ? 'Free' : `$${game.price}`}
                  </div>
                  <div className={`w-3 h-3 absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 rotate-45 border-b-2 border-r-2 transition-colors duration-300 ${selectedGameOnMap?.id === game.id ? 'bg-orange-500 border-white dark:border-slate-800' : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700'}`}></div>
                </div>
              ))}

              {/* Mini Game Card Overlay */}
              {selectedGameOnMap && (
                <div className="absolute bottom-4 left-4 right-4 z-30 animate-slide-up-sheet">
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-3 shadow-2xl border border-gray-200 dark:border-slate-700 flex items-center gap-3 transition-colors duration-300">
                    <img src={selectedGameOnMap.image} alt={selectedGameOnMap.title} className="w-16 h-16 rounded-xl object-cover border border-gray-100 dark:border-slate-700" />
                    <div className="flex-1">
                      <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate transition-colors">{selectedGameOnMap.title}</h4>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 truncate transition-colors">{selectedGameOnMap.location}</p>
                      <div className="flex items-center gap-2 mt-1.5 text-xs font-bold">
                        <span className="text-orange-500">{selectedGameOnMap.time}</span>
                        <span className="text-gray-300 dark:text-slate-600">•</span>
                        <span className="text-gray-600 dark:text-slate-300 flex items-center gap-1"><Users size={10}/> {selectedGameOnMap.filledSpots}/{selectedGameOnMap.maxSpots}</span>
                      </div>
                    </div>
                    <button className="w-10 h-10 rounded-full bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center flex-shrink-0 transition-colors hover:bg-orange-100 dark:hover:bg-orange-500/20 active:scale-95">
                      <ArrowLeft size={18} className="transform rotate-180" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {showFilters && <FilterSheet onClose={() => setShowFilters(false)} />}
    </div>
  );
}

function FilterSheet({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm transition-colors duration-300" onClick={onClose}></div>
      
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl w-full max-w-[430px] mx-auto relative z-10 animate-slide-up-sheet border-t border-gray-200 dark:border-slate-800 pb-10 transition-colors duration-300">
        <div className="flex justify-center pt-3 pb-4">
          <div className="w-12 h-1.5 bg-gray-300 dark:bg-slate-700 rounded-full transition-colors duration-300"></div>
        </div>
        
        <div className="px-6 pb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white transition-colors duration-300">Filters</h2>
            <button onClick={onClose} className="text-gray-500 dark:text-slate-400 p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors"><X size={24} /></button>
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-gray-500 dark:text-slate-400 mb-3 uppercase tracking-wider transition-colors">Entry Fee</h3>
              <div className="flex gap-2">
                <FilterPill label="Any" active />
                <FilterPill label="Free" />
                <FilterPill label="$1 - $10" />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-500 dark:text-slate-400 mb-3 uppercase tracking-wider transition-colors">Game Type</h3>
              <div className="flex flex-wrap gap-2">
                <FilterPill label="All Types" active />
                <FilterPill label="Strategy" />
                <FilterPill label="Party" />
                <FilterPill label="Card Game" />
                <FilterPill label="Co-op" />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-500 dark:text-slate-400 mb-3 uppercase tracking-wider transition-colors">Availability</h3>
              <div className="flex gap-2">
                <FilterPill label="Open Spots" active />
                <FilterPill label="Show Full" />
              </div>
            </div>
          </div>

          <button onClick={onClose} className="w-full bg-orange-500 text-white font-bold text-lg py-4 rounded-2xl mt-8 shadow-[0_4px_15px_rgba(249,115,22,0.3)] active:scale-95 transition-transform">
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterPill({ label, active }) {
  return (
    <button className={`px-4 py-2 rounded-xl text-sm font-bold border transition-colors duration-300 ${active ? 'bg-orange-500 border-orange-500 text-white shadow-sm' : 'bg-gray-50 dark:bg-slate-950 border-gray-200 dark:border-slate-800 text-gray-600 dark:text-slate-400 hover:border-gray-300 dark:hover:border-slate-600'}`}>
      {label}
    </button>
  );
}

function GamesTab({ onOpenSession }) {
  const activeSession = { id: 101, title: 'Catan: Seafarers', status: 'In Progress', host: 'Alex M.', turn: 'Your Turn', location: 'The Boardroom Cafe' };

  return (
    <div className="pt-14 pb-6 px-6 animate-fade-in">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 transition-colors">My Games</h1>

      <button className="w-full bg-gray-50 dark:bg-slate-900 text-gray-600 dark:text-slate-300 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-3xl py-8 flex flex-col items-center justify-center mb-8 active:bg-gray-100 dark:active:bg-slate-800 transition-colors duration-300">
        <div className="w-12 h-12 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 shadow-sm rounded-full flex items-center justify-center mb-3 text-orange-500 transition-colors">
          <Plus size={24} />
        </div>
        <span className="font-bold text-lg text-gray-900 dark:text-white transition-colors">Host a Game Night</span>
        <span className="text-sm text-gray-500 dark:text-slate-400 mt-1 transition-colors">Set max players & entry fees</span>
      </button>

      <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white transition-colors">Live Session</h3>
      <div 
        onClick={() => onOpenSession(activeSession)}
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-gray-200 dark:border-slate-800 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-all duration-300 shadow-sm dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)]"
      >
        <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"></div>
        <div className="flex justify-between items-start mb-4 pl-2">
          <div>
            <span className="inline-block px-3 py-1 bg-orange-50 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-500/30 text-xs font-bold rounded-full mb-3 flex items-center gap-1 w-max transition-colors">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 dark:bg-orange-400 animate-pulse"></span> IN PROGRESS
            </span>
            <h4 className="font-bold text-xl text-gray-900 dark:text-white transition-colors">{activeSession.title}</h4>
            <p className="text-gray-500 dark:text-slate-400 text-sm mt-1 transition-colors">{activeSession.location}</p>
          </div>
          <div className="bg-gray-50 dark:bg-slate-950 p-3 rounded-2xl border border-gray-100 dark:border-slate-800 transition-colors">
             <Play className="text-orange-500" size={20} fill="currentColor" />
          </div>
        </div>
        <div className="pl-2 flex items-center justify-between border-t border-gray-100 dark:border-slate-800 pt-4 mt-2 transition-colors">
          <div className="flex -space-x-3">
            <img src="https://i.pravatar.cc/150?u=1" className="w-9 h-9 rounded-full border-2 border-white dark:border-slate-900 transition-colors" alt="Player" />
            <img src="https://i.pravatar.cc/150?u=2" className="w-9 h-9 rounded-full border-2 border-white dark:border-slate-900 transition-colors" alt="Player" />
            <img src="https://i.pravatar.cc/150?u=99" className="w-9 h-9 rounded-full border-2 border-orange-500 transition-colors" alt="You" />
          </div>
          <span className="text-sm font-bold text-orange-500">Wait for your turn...</span>
        </div>
      </div>
    </div>
  );
}

function FriendsTab() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="pt-14 pb-6 px-6 animate-fade-in">
       <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6 transition-colors">Social</h1>

       <div className="relative mb-6">
        <Search className="absolute left-4 top-3.5 text-gray-400 dark:text-slate-400 transition-colors" size={20} />
        <input 
          type="text" 
          placeholder="Search players..." 
          className="w-full bg-white dark:bg-slate-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 py-3.5 pl-12 pr-4 rounded-2xl border border-gray-200 dark:border-slate-800 focus:outline-none focus:border-orange-500 shadow-sm transition-colors duration-300"
        />
      </div>

       <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white transition-colors">Your Friends</h3>
       
       <div className="space-y-3">
         {isLoading ? (
           <>
             <FriendSkeleton />
             <FriendSkeleton />
             <FriendSkeleton />
           </>
         ) : (
           MOCK_FRIENDS.map(friend => (
             <div key={friend.id} className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 transition-colors duration-300">
               <div className="flex items-center gap-4">
                 <div className="relative">
                   <img src={friend.avatar} alt={friend.name} className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-slate-700" />
                   {friend.status === 'Online' && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full"></div>}
                   {friend.status === 'In a game' && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-orange-500 border-2 border-white dark:border-slate-900 rounded-full"></div>}
                 </div>
                 <div>
                   <h4 className="font-bold text-gray-900 dark:text-white">{friend.name}</h4>
                   <p className="text-xs text-gray-500 dark:text-slate-400">{friend.handle} • {friend.status}</p>
                 </div>
               </div>
               <button className="text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white transition-colors">
                 <MoreHorizontal size={20} />
               </button>
             </div>
           ))
         )}
       </div>
    </div>
  );
}

function RanksTab() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="pt-14 pb-6 px-6 animate-fade-in">
      <div className="flex justify-between items-end mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white transition-colors">Leaderboard</h1>
        <span className="text-xs font-bold text-gray-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 shadow-sm transition-colors">Global</span>
      </div>

      {isLoading ? (
        <div className="animate-pulse">
           {/* Podium Skeletons */}
           <div className="flex items-end justify-center gap-4 mb-10 mt-8">
             <div className="flex flex-col items-center">
               <div className="w-14 h-14 rounded-full bg-gray-200 dark:bg-slate-800 mb-3"></div>
               <div className="w-20 h-32 bg-gray-200 dark:bg-slate-800 rounded-t-xl"></div>
             </div>
             <div className="flex flex-col items-center">
               <div className="w-14 h-14 rounded-full bg-gray-300 dark:bg-slate-700 mb-3"></div>
               <div className="w-20 h-44 bg-gray-300 dark:bg-slate-700 rounded-t-xl"></div>
             </div>
             <div className="flex flex-col items-center">
               <div className="w-14 h-14 rounded-full bg-gray-200 dark:bg-slate-800 mb-3"></div>
               <div className="w-20 h-24 bg-gray-200 dark:bg-slate-800 rounded-t-xl"></div>
             </div>
           </div>
           {/* List Row Skeletons */}
           <div className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden">
             {[1,2,3].map(i => (
               <div key={i} className="flex items-center p-4 border-b border-gray-50 dark:border-slate-800/50 last:border-0">
                 <div className="w-6 h-6 bg-gray-200 dark:bg-slate-800 rounded-md mr-4"></div>
                 <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-slate-800 mr-4"></div>
                 <div className="flex-1 h-5 bg-gray-200 dark:bg-slate-800 rounded-md mr-12"></div>
                 <div className="w-16 h-5 bg-gray-200 dark:bg-slate-800 rounded-md"></div>
               </div>
             ))}
           </div>
        </div>
      ) : (
        <>
          <div className="flex items-end justify-center gap-4 mb-10 mt-8">
            <PodiumSpot rank={2} player={MOCK_RANKS[1]} height="h-32" color="bg-gray-200 dark:bg-slate-800" />
            <PodiumSpot rank={1} player={MOCK_RANKS[0]} height="h-44" color="bg-orange-500 text-white" isWinner />
            <PodiumSpot rank={3} player={MOCK_RANKS[2]} height="h-24" color="bg-gray-200 dark:bg-slate-800" />
          </div>

          {/* Extended Leaderboard Items */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors">
            {MOCK_RANKS.map((player, index) => (
              <div key={player.id} className="flex items-center p-4 border-b border-gray-50 dark:border-slate-800/50 last:border-0 transition-colors">
                <span className="w-6 text-center font-bold text-gray-400 dark:text-slate-500 mr-4">{player.rank}</span>
                <img src={player.avatar} alt={player.name} className="w-10 h-10 rounded-full mr-4 border border-gray-100 dark:border-slate-700" />
                <span className="flex-1 font-bold text-gray-900 dark:text-white">{player.name}</span>
                <span className="font-bold text-orange-500">{player.points} pts</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ProfileTab({ onLogout }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="pt-14 pb-6 px-6 animate-fade-in">
      <div className="flex justify-between items-center mb-6 mt-4">
         <h1 className="text-3xl font-bold text-gray-900 dark:text-white transition-colors">Profile</h1>
         <button onClick={onLogout} className="text-sm font-bold text-gray-500 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white transition-colors">Log Out</button>
      </div>

      {isLoading ? (
        <div className="animate-pulse">
           {/* Profile Header Skeleton */}
           <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-100 dark:border-slate-800 flex flex-col items-center mb-8">
             <div className="w-24 h-24 rounded-full bg-gray-200 dark:bg-slate-800 mb-4"></div>
             <div className="w-32 h-6 bg-gray-200 dark:bg-slate-800 rounded-md mb-3"></div>
             <div className="w-24 h-4 bg-gray-200 dark:bg-slate-800 rounded-md mb-4"></div>
             <div className="w-36 h-8 bg-gray-200 dark:bg-slate-800 rounded-full"></div>
           </div>
           <div className="w-32 h-6 bg-gray-200 dark:bg-slate-800 rounded-md mb-4"></div>
           <div className="grid grid-cols-2 gap-3 mb-3">
             <div className="h-24 bg-gray-200 dark:bg-slate-800 rounded-2xl"></div>
             <div className="h-24 bg-gray-200 dark:bg-slate-800 rounded-2xl"></div>
           </div>
           <div className="grid grid-cols-3 gap-3 mb-8">
             <div className="h-20 bg-gray-200 dark:bg-slate-800 rounded-2xl"></div>
             <div className="h-20 bg-gray-200 dark:bg-slate-800 rounded-2xl"></div>
             <div className="h-20 bg-gray-200 dark:bg-slate-800 rounded-2xl"></div>
           </div>
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-gray-100 dark:border-slate-800 flex flex-col items-center mb-8 relative overflow-hidden shadow-sm transition-colors duration-300">
            <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-gray-50 dark:border-slate-800 mb-4 relative z-10 shadow-sm transition-colors">
              <img src="https://i.pravatar.cc/150?u=99" alt="Profile" className="w-full h-full object-cover" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white relative z-10 transition-colors">Player One</h2>
            <p className="text-gray-500 dark:text-slate-400 text-sm mb-4 relative z-10 transition-colors">@playerone</p>
            <div className="flex items-center gap-2 bg-gray-50 dark:bg-slate-950 border border-gray-100 dark:border-slate-800 text-orange-500 px-4 py-1.5 rounded-full text-sm font-bold relative z-10 transition-colors">
              <Trophy size={16} /> Global Rank: #2
            </div>
          </div>

          <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white transition-colors">Player Stats</h3>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <StatBox label="Games Played" value="42" />
            <StatBox label="Wins" value="18" highlight />
          </div>
          <div className="grid grid-cols-3 gap-3 mb-8">
            <StatBox label="Win Rate" value="42%" small />
            <StatBox label="Best Streak" value="5" small icon={<Zap size={14} className="text-orange-500 mb-1"/>} />
            <StatBox label="Cur. Streak" value="2" small />
          </div>
        </>
      )}
    </div>
  );
}

// --- FULL SCREEN MODALS (IN-GAME FLOW) ---

function GameDetailScreen({ session, onBack, onLogResult }) {
  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-slate-950 transition-colors duration-300 z-50">
      <div className="relative h-64 bg-black">
        <img src="https://images.unsplash.com/photo-1611891487122-207579d67d98?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover opacity-60 dark:opacity-50 dark:mix-blend-luminosity transition-opacity" alt="Game cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/90 dark:from-slate-950 via-gray-900/40 dark:via-slate-950/40 to-transparent"></div>
        <button onClick={onBack} className="absolute top-12 left-6 w-10 h-10 bg-black/40 backdrop-blur-md rounded-full flex items-center justify-center text-white border border-white/10 hover:bg-black/60 transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="absolute bottom-6 left-6 right-6 text-white">
          <span className="inline-flex px-3 py-1 bg-orange-500 text-white text-xs font-bold rounded-full mb-3 items-center gap-1 shadow-sm">
             <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span> IN PROGRESS
          </span>
          <h1 className="text-3xl font-extrabold shadow-sm">Catan: Seafarers</h1>
          <p className="text-gray-200 dark:text-slate-300 mt-1 flex items-center gap-2 text-sm"><MapPin size={14}/> The Boardroom Cafe</p>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto hide-scrollbar">
         <div className="flex justify-between items-end mb-4">
           <h3 className="font-bold text-lg text-gray-900 dark:text-white transition-colors">Session Roster</h3>
           <span className="text-sm font-bold text-gray-500 dark:text-slate-500 transition-colors">4/4 Joined</span>
         </div>
         
         <div className="space-y-3 mb-8">
            {[1,2,3,99].map((id, i) => (
              <div key={id} className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm transition-colors duration-300">
                <div className="flex items-center gap-3">
                  <img src={`https://i.pravatar.cc/150?u=${id}`} alt="Player" className="w-10 h-10 rounded-full border border-gray-100 dark:border-slate-700" />
                  <span className="font-bold text-gray-900 dark:text-white transition-colors">{id === 99 ? 'You' : `Player ${i+1}`}</span>
                </div>
                <div className="flex items-center gap-2">
                   <span className="px-2 py-1 bg-gray-50 dark:bg-slate-950 rounded text-xs font-bold text-gray-500 dark:text-slate-400 border border-gray-100 dark:border-slate-800 transition-colors">PAID</span>
                   {id === 1 && <span className="text-xs font-bold text-orange-600 dark:text-orange-500 bg-orange-100 dark:bg-orange-500/10 px-2 py-1 rounded transition-colors">HOST</span>}
                </div>
              </div>
            ))}
         </div>
      </div>

      <div className="p-6 bg-white dark:bg-slate-950 border-t border-gray-100 dark:border-slate-900 transition-colors duration-300">
         <button onClick={onLogResult} className="w-full bg-orange-500 text-white font-bold text-lg py-4 rounded-2xl shadow-[0_4px_15px_rgba(249,115,22,0.3)] dark:shadow-[0_0_20px_rgba(249,115,22,0.4)] active:scale-95 transition-transform">
           End Game & Log Winner
         </button>
      </div>
    </div>
  );
}

function LogResultScreen({ session, onBack, onConfirm }) {
  const [selectedWinner, setSelectedWinner] = useState(null);

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-950 transition-colors duration-300 z-50">
      <div className="pt-14 pb-4 px-6 flex items-center border-b border-gray-100 dark:border-slate-900 transition-colors">
         <button onClick={onBack} className="text-gray-400 dark:text-slate-400 mr-4 hover:text-gray-900 dark:hover:text-white transition-colors"><ArrowLeft size={24} /></button>
         <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">Log Result</h2>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
         <h3 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white transition-colors">Who won the game?</h3>
         <p className="text-gray-500 dark:text-slate-400 mb-8 text-sm transition-colors">Select the primary winner. All players must confirm this result for stats to update.</p>

         <div className="space-y-3">
            {[
              { id: 99, name: 'You' },
              { id: 1, name: 'Alex Miller (Host)' },
              { id: 2, name: 'Sarah Thompson' },
              { id: 3, name: 'Marcus J.' }
            ].map((player) => (
              <button 
                key={player.id}
                onClick={() => setSelectedWinner(player.id)}
                className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all duration-300 ${selectedWinner === player.id ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/10' : 'border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-gray-300 dark:hover:border-slate-700'}`}
              >
                <div className="flex items-center gap-4">
                  <img src={`https://i.pravatar.cc/150?u=${player.id}`} className="w-12 h-12 rounded-full border border-gray-200 dark:border-slate-700" alt="avatar" />
                  <span className="font-bold text-lg text-gray-900 dark:text-white transition-colors">{player.name}</span>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${selectedWinner === player.id ? 'border-orange-500 bg-orange-500' : 'border-gray-300 dark:border-slate-700'}`}>
                   {selectedWinner === player.id && <Check size={14} className="text-white" strokeWidth={3} />}
                </div>
              </button>
            ))}
         </div>
      </div>

      <div className="p-6 bg-white dark:bg-slate-950 border-t border-gray-100 dark:border-slate-900 transition-colors duration-300">
         <button 
           onClick={onConfirm}
           disabled={!selectedWinner}
           className={`w-full font-bold text-lg py-4 rounded-2xl transition-all duration-300 ${selectedWinner ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-xl active:scale-95' : 'bg-gray-100 dark:bg-slate-900 text-gray-400 dark:text-slate-600 cursor-not-allowed'}`}
         >
           Submit for Confirmation
         </button>
      </div>
    </div>
  );
}

function GameOverScreen({ onComplete }) {
  return (
    <div className="h-full flex flex-col items-center justify-center bg-gray-900 dark:bg-black text-white p-8 animate-fade-in text-center relative overflow-hidden transition-colors duration-300 z-50">
      <div className="absolute top-20 left-10 w-32 h-32 bg-orange-500 rounded-full blur-[80px] dark:blur-[100px] opacity-40 dark:opacity-30 transition-all"></div>
      
      <div className="w-24 h-24 bg-white/10 dark:bg-slate-900 border border-white/20 dark:border-slate-800 rounded-full flex items-center justify-center mb-8 shadow-xl animate-slide-up backdrop-blur-md">
         <Check size={40} className="text-orange-500" />
      </div>
      
      <h1 className="text-3xl font-extrabold mb-3 animate-slide-up" style={{animationDelay: '0.1s'}}>Result Submitted</h1>
      <p className="text-gray-300 dark:text-slate-400 text-base mb-12 animate-slide-up px-4" style={{animationDelay: '0.2s'}}>
        Waiting for all players to confirm. Once confirmed, profile stats and leaderboards will update.
      </p>

      <button 
        onClick={onComplete}
        className="w-full bg-white/10 dark:bg-slate-900 border border-white/20 dark:border-slate-800 text-white font-bold text-lg py-4 rounded-2xl shadow-lg active:scale-95 transition-all animate-slide-up z-10 backdrop-blur-md hover:bg-white/20 dark:hover:bg-slate-800" 
        style={{animationDelay: '0.4s'}}
      >
        Back to Dashboard
      </button>
    </div>
  );
}

// --- SHARED COMPONENTS ---

function NavItem({ icon, label, isActive, onClick }) {
  return (
    <button 
      onClick={onClick} 
      className={`flex flex-col items-center gap-1 transition-all duration-300 relative ${isActive ? 'text-orange-500 drop-shadow-sm dark:drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]' : 'text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-400'}`}
    >
      {React.cloneElement(icon, { strokeWidth: isActive ? 2 : 1.5 })}
      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-orange-500 mt-1 absolute -bottom-3 shadow-sm dark:shadow-[0_0_5px_rgba(249,115,22,0.8)]"></div>}
    </button>
  );
}

function GameCard({ game }) {
  const isFree = game.price === 0;
  
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-gray-100 dark:border-slate-800 shadow-sm dark:shadow-md transition-colors duration-300">
      <div className="relative h-44 rounded-2xl overflow-hidden mb-4 bg-gray-100 dark:bg-slate-800">
        <img src={game.image} alt={game.title} className="w-full h-full object-cover mix-blend-normal dark:mix-blend-luminosity dark:opacity-80 transition-all" />
        
        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex gap-2">
           <div className="bg-white/90 dark:bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-gray-900 dark:text-white border border-gray-200 dark:border-white/10 shadow-sm transition-colors">
             {game.type}
           </div>
           {game.visibility !== 'PUBLIC' && (
             <div className="bg-blue-500/90 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-white flex items-center gap-1 shadow-sm">
               <ShieldAlert size={12}/> {game.visibility === 'FRIENDS_ONLY' ? 'Friends' : 'Invite'}
             </div>
           )}
        </div>
        
        {/* Price Badge */}
        <div className={`absolute top-3 right-3 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 backdrop-blur-md border shadow-sm transition-colors ${isFree ? 'bg-green-100/90 dark:bg-green-500/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-500/30' : 'bg-orange-500/90 text-white border-orange-400'}`}>
          {isFree ? 'Free Entry' : `$${game.price} Entry`}
        </div>

        {/* Bottom Bar overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-gray-900/90 dark:from-black/90 to-transparent flex justify-between items-end">
           <div className="flex items-center gap-2">
             <img src={`https://i.pravatar.cc/150?u=${game.id + 10}`} className="w-6 h-6 rounded-full border border-white/50 dark:border-white/20" alt="Host"/>
             <span className="text-xs font-bold text-white dark:text-slate-300">By {game.host}</span>
           </div>
           <div className="bg-white/20 dark:bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg text-xs font-bold text-white flex items-center gap-1 border border-white/30 dark:border-white/10">
             <Users size={12} className="text-orange-400 dark:text-orange-500"/> {game.filledSpots}/{game.maxSpots}
           </div>
        </div>
      </div>
      
      <div className="flex justify-between items-start pl-1">
        <div>
          <h4 className="font-bold text-xl text-gray-900 dark:text-white mb-1 transition-colors">{game.title}</h4>
          <div className="flex items-center text-gray-500 dark:text-slate-400 text-sm gap-3 transition-colors">
            <span className="flex items-center gap-1.5"><Calendar size={14}/> {game.time}</span>
            <span className="flex items-center gap-1.5"><MapPin size={14}/> {game.distance}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PodiumSpot({ rank, player, height, color, isWinner }) {
  return (
    <div className="flex flex-col items-center">
      {isWinner && <Trophy className="text-orange-500 mb-2 drop-shadow-[0_0_10px_rgba(249,115,22,0.5)]" size={28} />}
      <img src={player.avatar} alt="Avatar" className={`w-14 h-14 rounded-full border-4 ${isWinner ? 'border-orange-500' : 'border-white dark:border-slate-700'} shadow-sm mb-3 z-10 transition-colors`} />
      <div className={`w-20 ${height} ${color} rounded-t-xl flex flex-col items-center justify-start pt-4 border-t border-white/50 dark:border-white/10 transition-colors`}>
        <span className={`font-extrabold text-2xl ${isWinner ? 'text-white' : 'text-gray-500 dark:text-slate-500'}`}>{rank}</span>
      </div>
      <span className="font-bold text-sm mt-3 text-gray-900 dark:text-white truncate w-20 text-center transition-colors">{player.name.split(' ')[0]}</span>
      <span className="text-xs text-orange-500 dark:text-slate-400 font-bold transition-colors">{player.points} pts</span>
    </div>
  );
}

function StatBox({ label, value, highlight, small, icon }) {
  return (
    <div className={`p-4 rounded-2xl flex flex-col items-center justify-center text-center transition-colors duration-300 ${highlight ? 'bg-orange-500 text-white shadow-md' : 'bg-gray-50 dark:bg-slate-900 border border-gray-100 dark:border-slate-800 text-gray-900 dark:text-white'}`}>
      {icon}
      <span className={`${small ? 'text-xl' : 'text-3xl'} font-extrabold mb-1`}>{value}</span>
      <span className={`text-[10px] uppercase tracking-wider font-bold ${highlight ? 'text-orange-100' : 'text-gray-500 dark:text-slate-500'}`}>{label}</span>
    </div>
  );
}

// --- SKELETON COMPONENTS ---

function GameCardSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-gray-100 dark:border-slate-800 shadow-sm animate-pulse transition-colors duration-300">
      <div className="h-44 rounded-2xl bg-gray-200 dark:bg-slate-800 mb-4 w-full transition-colors"></div>
      <div className="h-6 bg-gray-200 dark:bg-slate-800 rounded-md w-3/4 mb-3 transition-colors"></div>
      <div className="flex gap-4">
        <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded-md w-1/3 transition-colors"></div>
        <div className="h-4 bg-gray-200 dark:bg-slate-800 rounded-md w-1/4 transition-colors"></div>
      </div>
    </div>
  );
}

function FriendSkeleton() {
  return (
    <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 animate-pulse transition-colors duration-300">
      <div className="flex items-center gap-4 w-full">
        <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-slate-800 transition-colors"></div>
        <div className="flex-1">
          <div className="h-5 bg-gray-200 dark:bg-slate-800 rounded-md w-1/2 mb-2 transition-colors"></div>
          <div className="h-3 bg-gray-200 dark:bg-slate-800 rounded-md w-1/3 transition-colors"></div>
        </div>
      </div>
      <div className="w-6 h-6 bg-gray-200 dark:bg-slate-800 rounded-md transition-colors"></div>
    </div>
  );
}