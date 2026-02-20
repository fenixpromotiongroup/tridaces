import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Check, X as RejectIcon, Play, Pause, Music, Lock } from 'lucide-react';

// IP твоего сервера (такой же, как в MobileClient)
const API_BASE_URL = typeof window !== 'undefined' ? `http://${window.location.hostname}:5000` : 'http://127.0.0.1:5000';

export default function AdminPanel() {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingTracks, setPendingTracks] = useState([]);
  const [playingTrack, setPlayingTrack] = useState(null);
  const [audioError, setAudioError] = useState('');

// 1. Логин в админку
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      // Передаем пароль в ссылке через ?token=
      const res = await fetch(`${API_BASE_URL}/admin/pending?token=${password}`);
      if (res.ok) {
        setIsAuthenticated(true);
        fetchPendingTracks(password);
      } else {
        alert("Noto'g'ri parol!");
      }
    } catch (err) {
      alert("Server bilan ulanishda xatolik!");
    }
  };

  // 2. Получение списка треков
  const fetchPendingTracks = async (token = password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/pending?token=${token}`);
      if (res.ok) {
        const data = await res.json();
        setPendingTracks(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 3. Одобрение трека
  const handleApprove = async (filename) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/approve?token=${password}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ filename })
      });
      if (res.ok) {
        setPendingTracks(prev => prev.filter(t => t.filename !== filename));
        if (playingTrack === filename) setPlayingTrack(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. Удаление трека
  const handleReject = async (filename) => {
    if (!window.confirm("Bu trekni butunlay o'chirib tashlamoqchimisiz?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/admin/reject?token=${password}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ filename })
      });
      if (res.ok) {
        setPendingTracks(prev => prev.filter(t => t.filename !== filename));
        if (playingTrack === filename) setPlayingTrack(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Управление плеером
  const togglePlay = (filename) => {
    if (playingTrack === filename) {
      setPlayingTrack(null); // Ставим на паузу
    } else {
      setPlayingTrack(filename); // Включаем новый
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center px-4 font-sans text-white relative">
         {/* Background Glow */}
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-red-600/20 blur-[100px] rounded-full pointer-events-none" />
         
         <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm bg-white/5 border border-white/10 p-8 rounded-[2rem] backdrop-blur-2xl relative z-10 shadow-2xl"
         >
            <div className="w-14 h-14 bg-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/30">
               <ShieldCheck className="w-7 h-7 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-center mb-2">Admin Panel</h2>
            <p className="text-sm text-white/50 text-center mb-8">Tizimga kirish uchun parolni kiriting</p>
            
            <form onSubmit={handleLogin} className="space-y-4">
               <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input 
                     type="password" 
                     value={password}
                     onChange={(e) => setPassword(e.target.value)}
                     className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-red-500/50 transition-colors"
                     placeholder="Parol"
                  />
               </div>
               <button type="submit" className="w-full bg-white text-black font-bold py-3.5 rounded-xl hover:bg-white/90 transition-colors">
                  Kirish
               </button>
            </form>
         </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans px-4 py-8 relative">
       {/* Background */}
       <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-red-900/20 to-transparent pointer-events-none" />

       <div className="max-w-2xl mx-auto relative z-10">
          <div className="flex items-center justify-between mb-8">
             <div>
                <h1 className="text-3xl font-bold flex items-center gap-3">
                   <ShieldCheck className="w-8 h-8 text-red-500" />
                   Moderatsiya
                </h1>
                <p className="text-white/50 mt-1">Foydalanuvchilar yuklagan treklarni tekshiring</p>
             </div>
             <button onClick={() => fetchPendingTracks()} className="text-sm font-medium text-white/60 hover:text-white transition-colors">
                Yangilash
             </button>
          </div>

          <div className="space-y-4">
             <AnimatePresence>
                {pendingTracks.length === 0 ? (
                   <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-white/5 border border-white/10 rounded-3xl">
                      <Music className="w-12 h-12 text-white/20 mx-auto mb-4" />
                      <p className="text-white/60 font-medium">Hozircha yangi treklar yo'q</p>
                   </motion.div>
                ) : (
                   pendingTracks.map((track) => (
                      <motion.div 
                         key={track.filename}
                         initial={{ opacity: 0, y: 10 }}
                         animate={{ opacity: 1, y: 0 }}
                         exit={{ opacity: 0, x: -50 }}
                         className="bg-white/5 border border-white/10 p-4 rounded-2xl backdrop-blur-xl flex items-center justify-between gap-4"
                      >
                         <div className="flex items-center gap-4 min-w-0 flex-1">
                            <button 
                               onClick={() => togglePlay(track.filename)}
                               className="w-12 h-12 shrink-0 bg-white/10 hover:bg-white/20 rounded-xl flex items-center justify-center transition-colors"
                            >
                               {playingTrack === track.filename ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
                            </button>
                            <div className="min-w-0">
                               <p className="font-bold text-white truncate text-sm sm:text-base">{track.filename}</p>
                               <p className="text-xs text-white/40 mt-1 uppercase tracking-wider">Kutmoqda...</p>
                            </div>
                         </div>

                         <div className="flex items-center gap-2 shrink-0">
                            <button 
                               onClick={() => handleReject(track.filename)}
                               className="w-10 h-10 sm:w-12 sm:h-12 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl flex items-center justify-center transition-colors"
                            >
                               <RejectIcon className="w-5 h-5" />
                            </button>
                            <button 
                               onClick={() => handleApprove(track.filename)}
                               className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500/10 hover:bg-green-500/20 text-green-500 rounded-xl flex items-center justify-center transition-colors"
                            >
                               <Check className="w-5 h-5" />
                            </button>
                         </div>

                         {/* Невидимый плеер, который играет только если этот трек выбран */}
                         {playingTrack === track.filename && (
                            <audio 
                               autoPlay 
                               src={`${API_BASE_URL}/pending_music/${track.filename}?token=${password}`} 
                               onEnded={() => setPlayingTrack(null)}
                            />
                         )}
                      </motion.div>
                   ))
                )}
             </AnimatePresence>
          </div>
       </div>
    </div>
  );
}
