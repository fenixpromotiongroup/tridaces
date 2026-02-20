import React, { useState, useEffect } from 'react';
import { Settings, SkipForward, Music, Sliders, Volume2, Headphones, Lock, Zap, EyeOff, Sparkles, Flame, ZapOff } from 'lucide-react';
import { socket } from './socket';

const ADMIN_PASSWORD = "admin";

const AdminDashboard = () => {
    const [token, setToken] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    
    const [allTracks, setAllTracks] = useState([]);
    const [selectedTracks, setSelectedTracks] = useState([]);
    const [gameState, setGameState] = useState(null);

    const HOST = window.location.hostname;

    useEffect(() => {
        if (!isAuthenticated) return;
        
        fetch(`http://${HOST}:5000/admin/all_tracks?token=${token}`)
            .then(res => res.json())
            .then(data => { if(!data.error) setAllTracks(data); });
            
        socket.on('sync_state', (data) => setGameState(data));
        socket.on('track_changed', (data) => setGameState(data));
        socket.on('effects_changed', (eff) => {
            setGameState(prev => ({ ...prev, effects: eff }));
        });

        return () => {
            socket.off('sync_state'); 
            socket.off('track_changed'); 
            socket.off('effects_changed');
        };
    }, [isAuthenticated, HOST, token]);

    const handleAuth = (e) => {
        e.preventDefault();
        if (token === ADMIN_PASSWORD) setIsAuthenticated(true);
        else alert("Noto'g'ri parol");
    };

    const apiCall = async (endpoint, payload = {}) => {
        const res = await fetch(`http://${HOST}:5000/admin/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Admin-Key': token },
            body: JSON.stringify(payload)
        });
        return res.json();
    };

    const updateEffects = (effectsObj) => {
        apiCall('effects', { effects: effectsObj });
    };

    const updateSystem = (key, val) => {
        apiCall('system_state', { [key]: val });
    };

    const injectVote = (filename, amount) => {
        apiCall('inject_vote', { filename, amount });
    };

    const triggerVFX = (type) => apiCall('trigger_vfx', { type });

    if (!isAuthenticated) {
        return (
            <div className="flex h-screen bg-[#030303] items-center justify-center text-white">
                <form onSubmit={handleAuth} className="bg-white/5 p-8 rounded-3xl border border-white/10 flex flex-col gap-4 w-96">
                    <Lock className="w-12 h-12 mx-auto text-emerald-400 mb-4" />
                    <h2 className="text-2xl font-bold text-center">DJ Control Panel</h2>
                    <input 
                        type="password" value={token} onChange={(e) => setToken(e.target.value)}
                        className="bg-black/50 border border-white/20 p-3 rounded-xl outline-none text-center focus:border-emerald-400"
                        placeholder="Пароль"
                    />
                    <button className="bg-emerald-500 text-black font-bold py-3 rounded-xl hover:bg-emerald-400">Войти</button>
                </form>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#030303] text-white p-6 lg:p-10 font-sans pb-20">
            <header className="flex items-center justify-between mb-8 border-b border-white/10 pb-6">
                <div className="flex items-center gap-4">
                    <Settings className="w-8 h-8 text-emerald-400 animate-spin-slow" />
                    <h1 className="text-3xl font-black uppercase tracking-widest">DJ BOOTH</h1>
                </div>
                {gameState?.current_track && (
                    <div className="text-right text-white/50 text-sm bg-white/5 px-4 py-2 rounded-xl">
                        Сейчас играет: <strong className="text-white">{gameState.current_track.name}</strong>
                    </div>
                )}
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. VOLUME, THEMES & CROWD CONTROL */}
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-6">
                    <div>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Volume2/> Master Volume</h2>
                        <input 
                            type="range" min="0" max="1" step="0.05" 
                            value={gameState?.volume ?? 1} 
                            onChange={(e) => updateSystem('volume', parseFloat(e.target.value))}
                            className="w-full accent-emerald-500"
                        />
                        <div className="text-right text-xs mt-2 font-mono">{Math.round((gameState?.volume ?? 1)*100)}%</div>
                    </div>

                    <div>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Sparkles/> Screen Theme</h2>
                        <div className="grid grid-cols-2 gap-2">
                            {['auto', 'cyberpunk', 'neon', 'bloody', 'calm'].map(t => (
                                <button key={t} onClick={() => updateSystem('theme', t)}
                                    className={`py-2 rounded-lg text-xs font-bold uppercase border ${gameState?.theme === t ? 'bg-emerald-500 border-emerald-400 text-black' : 'bg-black/50 border-white/10 text-white/50'}`}>
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><EyeOff/> Crowd Control</h2>
                        <button onClick={() => updateSystem('blind_mode', !gameState?.blind_mode)}
                            className={`w-full py-4 rounded-xl font-bold transition-all border ${gameState?.blind_mode ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)]' : 'bg-black/50 border-white/10'}`}>
                            {gameState?.blind_mode ? 'СЛЕПОЙ РЕЖИМ (ТУМАН АКТИВЕН)' : 'Включить Туман Войны'}
                        </button>
                        <p className="text-[10px] text-white/30 mt-2 text-center">Скрывает цифры голосов за туманом (останутся только полоски)</p>
                    </div>
                </div>

                {/* 2. AUDIO EFFECTS & VFX */}
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><Sliders /> Live Audio Effects</h2>
                    <div className="flex flex-col gap-4">
                        
                        {/* Speed/Pitch Controls */}
                        <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                            <h3 className="text-sm text-white/50 mb-3 uppercase tracking-wider">Speed & Pitch</h3>
                            <div className="grid grid-cols-2 gap-2 mb-3">
                                <button onClick={() => updateEffects({ speed: 0.85, reverb: true })} className="bg-purple-500/20 text-purple-300 border border-purple-500/50 py-2 rounded-lg text-sm font-bold hover:bg-purple-500/40">Slowed + Reverb</button>
                                <button onClick={() => updateEffects({ speed: 1.25, reverb: false })} className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 py-2 rounded-lg text-sm font-bold hover:bg-cyan-500/40">Nightcore</button>
                            </div>
                            <button onClick={() => updateEffects({ speed: 1.0, reverb: false })} className="w-full bg-white/10 py-2 rounded-lg text-xs hover:bg-white/20">Reset to Normal</button>
                        </div>

                        <button onClick={() => updateEffects({ bass: !gameState?.effects?.bass })}
                            className={`py-3 rounded-xl font-bold border transition-all ${gameState?.effects?.bass ? 'bg-red-600 border-red-400 text-white shadow-[0_0_20px_rgba(220,38,38,0.8)] animate-pulse' : 'bg-black/50 border-white/20 text-white/50 hover:bg-white/5'}`}>
                            EXTREME BASS BOOST
                        </button>

                        <button onClick={() => updateEffects({ eightD: !gameState?.effects?.eightD })}
                            className={`py-3 rounded-xl font-bold border transition-all ${gameState?.effects?.eightD ? 'bg-blue-500 border-blue-400 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'bg-black/50 border-white/20 text-white/50 hover:bg-white/5'}`}>
                            <Headphones className="inline w-4 h-4 mr-2"/> 8D Audio
                        </button>

                        <h3 className="text-sm text-white/50 mt-4 uppercase tracking-wider">Ultimate VFX (Ульты)</h3>
                        <div className="grid grid-cols-2 gap-2 mt-1">
                            <button onClick={() => triggerVFX('supernova')} className="bg-gradient-to-r from-orange-500 to-red-600 text-white font-black py-3 rounded-xl border border-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.5)] flex items-center justify-center gap-2 hover:scale-105 transition-transform">
                                <Flame className="w-5 h-5"/> SUPERNOVA
                            </button>
                            <button onClick={() => triggerVFX('overdrive')} className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black py-3 rounded-xl border border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.5)] flex items-center justify-center gap-2 hover:scale-105 transition-transform">
                                <ZapOff className="w-5 h-5"/> OVERDRIVE
                            </button>
                        </div>
                    </div>
                </div>

                {/* 3. VOTE INJECTION & QUEUE */}
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col">
                    <h2 className="text-xl font-bold mb-6 flex items-center gap-2"><Music /> Queue Control</h2>
                    
                    <button onClick={() => apiCall('skip')} className="w-full bg-red-500/20 text-red-400 border border-red-500/50 py-3 rounded-xl font-bold hover:bg-red-500 hover:text-white mb-6 transition-colors">
                        <SkipForward className="inline w-5 h-5 mr-1"/> Force Skip Track
                    </button>

                    <h3 className="text-sm text-white/50 mb-3 uppercase tracking-wider">Vote Injection (Накрутка)</h3>
                    <div className="flex flex-col gap-2 mb-6 flex-1 overflow-y-auto pr-2 custom-scrollbar max-h-48">
                        {gameState?.voting_options?.map(opt => (
                            <div key={opt.filename} className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/5">
                                <div className="truncate pr-2 flex-1">
                                    <div className="text-sm font-bold truncate">{opt.name || opt.filename}</div>
                                    <div className="text-xs text-white/30">Голосов: {gameState?.votes?.[opt.filename] || 0}</div>
                                </div>
                                <button onClick={() => injectVote(opt.filename, 5)} className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-lg border border-emerald-500/30 font-bold hover:bg-emerald-500/40 text-sm whitespace-nowrap transition-colors">
                                    +5 голосов
                                </button>
                            </div>
                        ))}
                    </div>

                    <h3 className="text-sm text-white/50 mb-3 uppercase tracking-wider">Manual Selection ({selectedTracks.length} / 4)</h3>
                    <button onClick={() => {
                        apiCall('set_voting', { tracks: selectedTracks });
                        setSelectedTracks([]);
                    }} disabled={selectedTracks.length < 2} className="w-full bg-blue-500 text-white font-bold py-3 rounded-xl disabled:opacity-30 mb-2 transition-opacity">
                        Push Custom Queue
                    </button>
                    
                    <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                        {allTracks.map(t => (
                            <div key={t.filename} onClick={() => {
                                if(selectedTracks.includes(t.filename)) setSelectedTracks(p => p.filter(x => x !== t.filename));
                                else if(selectedTracks.length < 4) setSelectedTracks(p => [...p, t.filename]);
                            }} className={`p-2 rounded cursor-pointer text-xs truncate transition-colors ${selectedTracks.includes(t.filename) ? 'bg-blue-500/30 border border-blue-500/50' : 'bg-white/5 hover:bg-white/10'}`}>
                                {t.filename}
                            </div>
                        ))}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
