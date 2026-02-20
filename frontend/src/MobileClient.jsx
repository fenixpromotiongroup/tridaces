import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Music4, Sparkles, AudioLines, PlusCircle, X, CheckCircle2, XCircle, UploadCloud, Share2 } from 'lucide-react';
import { socket } from './socket';

// УМНЫЙ РОУТИНГ: Код сам определяет IP-адрес твоего компьютера в локальной сети
// Если ты зашел с телефона по 192.168.X.X, он автоматически подставит этот IP для API
const API_BASE_URL = typeof window !== 'undefined' 
  ? `http://${window.location.hostname}:5000` 
  : 'http://127.0.0.1:5000';

// --- ПРЕМИУМ СПИННЕР ---
const PremiumSpinner = ({ size = 16, color = "white" }) => {
  return (
    <div className="flex items-center justify-center gap-[3px]" style={{ height: size }}>
      {[0, 1, 2, 3].map((i) => (
        <motion.div
          key={i}
          className="w-[3px] rounded-full"
          style={{ backgroundColor: color }}
          animate={{ height: ["30%", "100%", "30%"] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
};

// --- МИНИ-ЭКВАЛАЙЗЕР (НОВАЯ ФИЧА) ---
const MiniEqualizer = () => (
  <div className="flex items-end justify-center gap-[2px] h-3">
    {[0, 1, 2].map((i) => (
      <motion.div
        key={i}
        className="w-1 bg-red-500 rounded-t-sm"
        animate={{ height: ["20%", "100%", "20%"] }}
        transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
      />
    ))}
  </div>
);

// --- УТИЛИТЫ ---
const generateGradient = (str) => {
  if (!str) return 'linear-gradient(135deg, #1e1b4b 0%, #000000 100%)';
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  const c1 = Math.floor(Math.abs(Math.sin(hash) * 16777215)).toString(16).padStart(6, '0');
  const c2 = Math.floor(Math.abs(Math.cos(hash) * 16777215)).toString(16).padStart(6, '0');
  return `linear-gradient(135deg, #${c1} 0%, #${c2} 100%)`;
};

const formatTime = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  const mm = Math.floor(s / 60).toString().padStart(2, '0');
  const ss = (s % 60).toString().padStart(2, '0');
  return `${mm}:${ss}`;
};

export default function MobileClientUZ() {
  const [gameState, setGameState] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isConnected, setIsConnected] = useState(socket.connected);
  
  // UX States
  const [myVote, setMyVote] = useState(null);
  const [isVoteOnCooldown, setIsVoteOnCooldown] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Upload States
  const [uploadStatus, setUploadStatus] = useState('idle');
  const fileInputRef = useRef(null);
  
  // Cover Art States
  const [coverError, setCoverError] = useState(false);
  const isMounted = useRef(true);

  // --- ДИНАМИЧЕСКИЙ ЗАГОЛОВОК ВКЛАДКИ (НОВАЯ ФИЧА) ---
  useEffect(() => {
    if (gameState?.current_track?.name) {
      document.title = `🎵 ${gameState.current_track.name} - Live`;
    } else {
      document.title = "Music Room - Live";
    }
  }, [gameState?.current_track?.name]);

  // Сброс скролла при модалке
  useEffect(() => {
    document.body.style.overflow = isModalOpen ? 'hidden' : 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [isModalOpen]);

  // Сброс ошибки обложки при смене трека
  useEffect(() => {
    setCoverError(false);
  }, [gameState?.current_track?.filename]);

  // Сокеты
  useEffect(() => {
    isMounted.current = true;
    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    const syncHandler = (data) => {
      if (!isMounted.current) return;
      setGameState(data);
      setTimeLeft(data.remaining_time ?? data.duration ?? 0);
    };

    const tickHandler = (data) => {
      if (!isMounted.current) return;
      setTimeLeft(data.remaining_time);
    };

    const trackHandler = (data) => {
      if (!isMounted.current) return;
      setGameState(data);
      setTimeLeft(data.duration ?? 0);
      setMyVote(null); 
    };

    const votesHandler = (votes) => {
      if (!isMounted.current) return;
      setGameState(prev => ({ ...(prev || {}), votes }));
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('sync_state', syncHandler);
    socket.on('time_tick', tickHandler);
    socket.on('track_changed', trackHandler);
    socket.on('votes_updated', votesHandler);

    return () => {
      isMounted.current = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('sync_state', syncHandler);
      socket.off('time_tick', tickHandler);
      socket.off('track_changed', trackHandler);
      socket.off('votes_updated', votesHandler);
    };
  }, []);

  const handleVote = (filename) => {
    if (!isConnected || isVoteOnCooldown) return;

    setIsVoteOnCooldown(true);
    setMyVote(filename);
    
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(20);

    socket.emit('vote', { filename });
    
    setGameState(prev => {
      if (!prev) return prev;
      const current = prev.votes?.[filename] ?? 0;
      return { ...prev, votes: { ...(prev.votes || {}), [filename]: current + 1 } };
    });

    setTimeout(() => {
      if (isMounted.current) {
        setIsVoteOnCooldown(false);
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10);
      }
    }, 1000);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadStatus('uploading');
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setUploadStatus('success');
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([20, 50, 20]);
      } else {
        setUploadStatus('error');
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([50, 100, 50]);
      }
    } catch (error) {
      setUploadStatus('error');
    }

    setTimeout(() => {
      if (isMounted.current) {
        setUploadStatus('idle');
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }, 3000);
  };

  // --- ШАРИНГ ССЫЛКИ (НОВАЯ ФИЧА) ---
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Music Room - Jonli Efir',
          text: 'Hozir zo\'r musiqa ketyapti! Kirib ovoz ber:',
          url: window.location.href,
        });
      } catch (err) {
        console.log('Share canceled');
      }
    } else {
      // Фолбэк, если браузер не поддерживает share
      navigator.clipboard.writeText(window.location.href);
      alert("Havola nusxalandi!");
    }
  };

  // Вычисления
  const currentTrackName = gameState?.current_track?.name || "Trek tanlanmoqda...";
  const currentArtist = gameState?.current_track?.artist || "Noma'lum ijrochi";
  const currentFilename = gameState?.current_track?.filename;
  const duration = gameState?.current_track?.duration ?? gameState?.duration ?? 1;
  const votesObj = gameState?.votes || {};

  const coverUrl = currentFilename ? `${API_BASE_URL}/cover/${currentFilename}` : null;
  const bgGradient = useMemo(() => generateGradient(currentTrackName), [currentTrackName]);
  const totalVotes = useMemo(() => Object.values(votesObj).reduce((a, b) => a + b, 0), [votesObj]);
  
  const elapsed = Math.max(0, duration - timeLeft);
  const progressPercent = Math.max(0, Math.min(100, (elapsed / duration) * 100));

  if (!gameState) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center relative overflow-hidden">
        <PremiumSpinner size={32} color="#ffffff" />
        <p className="mt-8 text-white/60 text-sm font-medium tracking-widest uppercase relative z-10">Serverga ulanilmoqda...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white font-sans overflow-hidden relative selection:bg-indigo-500/30">
      
      {/* CONNECTION LOST OVERLAY */}
      <AnimatePresence>
        {!isConnected && (
          <motion.div 
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(24px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/40"
          >
            <div className="bg-white/10 border border-white/20 p-8 rounded-[2.5rem] flex flex-col items-center shadow-2xl backdrop-blur-3xl">
              <PremiumSpinner size={40} color="#ffffff" />
              <p className="mt-6 text-white/90 font-medium text-lg">Ulanish tiklanmoqda...</p>
              <p className="text-white/50 text-sm mt-2 text-center max-w-[200px]">Internet aloqasini tekshiring</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL WINDOW: ЗАГРУЗКА МУЗЫКИ */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xl px-4"
            onClick={() => setIsModalOpen(false)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white/10 border border-white/20 p-7 rounded-[2.5rem] relative overflow-hidden shadow-2xl text-center"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center bg-white/10 rounded-full text-white/70 hover:text-white hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              
              <h3 className="text-xl font-bold text-white mb-2 mt-2">Trek yuklash</h3>
              <p className="text-sm text-white/60 mb-6 leading-relaxed">
                Qurilmangizdan audio faylni to'g'ridan-to'g'ri serverga yuklang.
              </p>
              
              <div className="relative w-full h-32 border-2 border-dashed border-white/20 rounded-2xl flex flex-col items-center justify-center bg-white/5 hover:bg-white/10 transition-colors cursor-pointer overflow-hidden group">
                <input 
                  type="file" 
                  accept=".mp3,.flac,.m4a,.wav,.ogg,.aac"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                  onChange={handleFileUpload}
                  ref={fileInputRef}
                  disabled={uploadStatus !== 'idle'}
                />
                
                <AnimatePresence mode="wait">
                  {uploadStatus === 'idle' && (
                     <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
                        <UploadCloud className="w-8 h-8 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-bold text-white/80">Faylni tanlang</span>
                     </motion.div>
                  )}
                  {uploadStatus === 'uploading' && (
                     <motion.div key="uploading" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex flex-col items-center">
                        <PremiumSpinner size={32} color="#818cf8" />
                        <span className="text-xs font-bold text-indigo-300 mt-3 uppercase tracking-widest">Yuklanmoqda...</span>
                     </motion.div>
                  )}
                  {uploadStatus === 'success' && (
                     <motion.div key="success" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0 }} className="flex flex-col items-center text-green-400">
                        <CheckCircle2 className="w-12 h-12 mb-2 drop-shadow-[0_0_15px_rgba(74,222,128,0.5)]" />
                        <span className="text-sm font-bold">Muvaffaqiyatli!</span>
                     </motion.div>
                  )}
                  {uploadStatus === 'error' && (
                     <motion.div key="error" initial={{ x: -10, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center text-red-400">
                        <XCircle className="w-12 h-12 mb-2 drop-shadow-[0_0_15px_rgba(248,113,113,0.5)]" />
                        <span className="text-sm font-bold">Rad etildi!</span>
                     </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LIQUID BACKGROUND */}
      <div className="absolute inset-0 opacity-40 pointer-events-none transition-all duration-1000 ease-in-out mix-blend-screen" 
           style={{ background: bgGradient, filter: 'blur(100px) saturate(150%)' }} />
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-600/20 blur-[120px] animate-pulse pointer-events-none" />
      
      <div className="relative z-10 flex flex-col h-full max-w-md mx-auto px-5 pt-12 pb-6">
        
        {/* HEADER */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-2xl px-4 py-2.5 rounded-full border border-white/10 shadow-lg">
            {/* Вместо мигающей точки теперь живой эквалайзер */}
            <MiniEqualizer />
            <span className="text-[11px] font-bold tracking-wider uppercase text-white/90">Jonli Efir</span>
          </div>
          <div className="flex items-center gap-2">
             <button onClick={handleShare} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/5 backdrop-blur-xl border border-white/5 hover:bg-white/10 transition-colors">
                <Share2 className="w-4 h-4 text-white/80" />
             </button>
          </div>
        </div>

        {/* NOW PLAYING CARD WITH CLEAR COVER ART */}
        <motion.div layout className="mb-8 relative">
          <div className="aspect-square w-full max-w-[260px] mx-auto rounded-[2.5rem] overflow-hidden relative mb-6 ring-1 ring-white/20 shadow-2xl shadow-black/60 bg-[#111]">
             
             {/* Обложка (ИСПРАВЛЕНА: без блюра, кристально чистая) */}
             <AnimatePresence mode="wait">
               {coverUrl && !coverError ? (
                 <motion.img 
                    key={coverUrl}
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    src={coverUrl} 
                    onError={() => setCoverError(true)}
                    alt="Cover" 
                    className="absolute inset-0 w-full h-full object-cover z-0"
                 />
               ) : (
                 <motion.div 
                    key="gradient"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 w-full h-full flex items-center justify-center z-0"
                    style={{ background: bgGradient }}
                 >
                    <Music4 className="w-24 h-24 text-white/80" />
                 </motion.div>
               )}
             </AnimatePresence>

             {/* Легкий градиент снизу вверх, чтобы текст не сливался (без блюра) */}
             <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent z-10 pointer-events-none" />
          </div>

          <div className="text-center space-y-1 px-4">
             <AnimatePresence mode='wait'>
                <motion.h1 
                  key={currentTrackName + "title"}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="text-2xl font-extrabold leading-tight tracking-tight text-white overflow-hidden text-ellipsis whitespace-nowrap drop-shadow-md"
                >
                  {currentTrackName}
                </motion.h1>
             </AnimatePresence>
             
             <AnimatePresence mode='wait'>
                <motion.p 
                   key={currentArtist + "artist"}
                   initial={{ opacity: 0 }}
                   animate={{ opacity: 1 }}
                   exit={{ opacity: 0 }}
                   className="text-base text-white/70 font-medium tracking-wide overflow-hidden text-ellipsis whitespace-nowrap"
                >
                   {currentArtist}
                </motion.p>
             </AnimatePresence>
          </div>

          {/* Liquid Progress Bar */}
          <div className="mt-6 flex flex-col gap-2 px-2">
            <div className="h-2 w-full bg-white/10 backdrop-blur-md rounded-full overflow-hidden border border-white/5 relative">
              <motion.div 
                className="absolute top-0 left-0 h-full bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ ease: "linear", duration: 0.5 }}
              />
            </div>
            <div className="flex justify-between text-xs font-bold text-white/50 font-mono tracking-wider">
              <span>{formatTime(elapsed)}</span>
              <span>-{formatTime(timeLeft)}</span>
            </div>
          </div>
        </motion.div>

        {/* VOTING SECTION */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-4 px-2">
             <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-bold uppercase tracking-widest text-white/90">Keyingi trek</h2>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 pb-4">
             <AnimatePresence>
               {(gameState.voting_options || []).map((option, idx) => {
                 const votes = votesObj[option.filename] || 0;
                 const percentage = totalVotes ? Math.round((votes / totalVotes) * 100) : 0;
                 const isSelected = myVote === option.filename;
                 const showSpinner = isSelected && isVoteOnCooldown;
                 
                 return (
                   <motion.button
                     key={option.filename}
                     onClick={() => handleVote(option.filename)}
                     disabled={isVoteOnCooldown || !isConnected}
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: idx * 0.05, type: "spring", bounce: 0.4 }}
                     whileTap={{ scale: 0.95 }}
                     className={`relative w-full group overflow-hidden rounded-[1.5rem] backdrop-blur-xl border transition-all duration-300 ${
                       isSelected 
                         ? 'bg-white/20 border-white/40' 
                         : 'bg-white/5 border-white/10 hover:bg-white/10'
                     } ${isVoteOnCooldown && !isSelected ? 'opacity-50 cursor-not-allowed' : ''}`}
                   >
                     {/* Liquid Fill Background */}
                     <motion.div 
                       className={`absolute inset-y-0 left-0 z-0 ${isSelected ? 'bg-white/20' : 'bg-white/5'}`}
                       initial={{ width: 0 }}
                       animate={{ width: `${percentage}%` }}
                       transition={{ duration: 0.8, type: "spring", bounce: 0.2 }}
                     />

                     <div className="relative z-10 p-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                           <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-colors shrink-0 overflow-hidden ${
                              isSelected ? 'bg-white text-black' : 'bg-white/10 text-white/80'
                           }`}>
                              <AnimatePresence mode="wait">
                                {showSpinner ? (
                                  <motion.div key="spinner" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.2 }}>
                                    <PremiumSpinner size={14} color={isSelected ? "#000000" : "#ffffff"} />
                                  </motion.div>
                                ) : (
                                  <motion.div key="number" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.2 }}>
                                    {idx + 1}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                           </div>
                           
                           <div className="text-left min-w-0 flex-1">
                              <div className="font-bold text-white/95 text-sm overflow-hidden text-ellipsis whitespace-nowrap">{option.name}</div>
                              <div className="text-xs text-white/50 mt-0.5 overflow-hidden text-ellipsis whitespace-nowrap">{option.artist || 'Unknown'}</div>
                           </div>
                        </div>

                        <div className="flex flex-col items-end pl-2 shrink-0">
                           <div className="flex items-baseline gap-1">
                             <span className={`text-lg font-extrabold ${isSelected ? 'text-white' : 'text-white/80'}`}>{votes}</span>
                           </div>
                           <div className="text-[10px] font-bold text-white/40 mt-1 bg-black/20 px-2 py-0.5 rounded-full">{percentage}%</div>
                        </div>
                     </div>
                   </motion.button>
                 );
               })}
             </AnimatePresence>
          </div>
          
          {/* Кнопка "Musiqangizni qo'shishni xohlaysizmi?" */}
          <div className="pt-2 px-2">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3.5 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl transition-colors backdrop-blur-md"
            >
              <PlusCircle className="w-5 h-5 text-indigo-400" />
              <span className="text-sm font-semibold text-white/80 tracking-wide">Musiqangizni qo'shishni xohlaysizmi?</span>
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
