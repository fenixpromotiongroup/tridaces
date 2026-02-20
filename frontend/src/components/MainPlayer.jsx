import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { socket } from './socket'; // ИСПРАВЛЕНО ЗДЕСЬ

const MainPlayer = () => {
    const [gameState, setGameState] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [bassLevel, setBassLevel] = useState(0);
    
    const audioRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const dataArrayRef = useRef(null);
    const animationRef = useRef(null);

    useEffect(() => {
        socket.on('sync_state', (data) => {
            setGameState(data);
            setTimeLeft(data.remaining_time);
        });

        socket.on('time_tick', (data) => {
            setTimeLeft(data.remaining_time);
        });

        socket.on('track_changed', (data) => {
            setGameState(data);
            setTimeLeft(data.duration);
            
            if (audioRef.current && data.current_track) {
                audioRef.current.src = `http://localhost:5000/music/${data.current_track.filename}`;
                audioRef.current.play().catch(e => console.log("Autoplay blocked:", e));
            }
        });

        socket.on('votes_updated', (votes) => {
            setGameState(prev => ({ ...prev, votes }));
        });

        return () => {
            socket.off('sync_state');
            socket.off('time_tick');
            socket.off('track_changed');
            socket.off('votes_updated');
        };
    }, []);

    const initAudio = () => {
        if (!audioContextRef.current && audioRef.current) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioContext();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;

            const source = ctx.createMediaElementSource(audioRef.current);
            source.connect(analyser);
            analyser.connect(ctx.destination);

            analyserRef.current = analyser;
            dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
            audioContextRef.current = ctx;
            
            visualize();
        }
        
        if(audioRef.current && gameState?.current_track) {
            if (!audioRef.current.src.includes(gameState.current_track.filename)) {
                audioRef.current.src = `http://localhost:5000/music/${gameState.current_track.filename}`;
            }
            audioRef.current.play().catch(e => console.log("Audio play error:", e));
        }
    };

    const visualize = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        const bass = dataArrayRef.current.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
        setBassLevel(bass); 

        animationRef.current = requestAnimationFrame(visualize);
    };
    
    const backgroundStyle = {
        background: `radial-gradient(circle, rgba(${100 + bassLevel/2}, 0, ${bassLevel}, 0.8) 0%, rgba(10,10,10,1) 100%)`,
        transform: `scale(${1 + bassLevel / 1000})`
    };

    if (!gameState) return (
        <div className="flex h-screen items-center justify-center bg-black text-white text-2xl animate-pulse">
            Connecting to server...
        </div>
    );

    return (
        <div 
            className="relative h-screen w-screen overflow-hidden flex flex-col items-center justify-center cursor-pointer select-none"
            onClick={initAudio} 
        >
            <div className="absolute inset-0 z-0 transition-all duration-75 ease-out" style={backgroundStyle} />
            
            <div className="z-10 text-center w-full max-w-5xl px-6">
                <div className="mb-16">
                     <motion.h1 
                        key={gameState.current_track?.name}
                        initial={{ y: 50, opacity: 0, scale: 0.9 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        className="text-7xl font-black mb-6 tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                    >
                        {gameState.current_track?.name || "Waiting for music..."}
                    </motion.h1>
                    <div className="text-3xl font-mono text-gray-300 bg-black/30 inline-block px-8 py-3 rounded-full backdrop-blur-sm border border-white/10">
                        Next track in: <span className="text-white font-bold ml-2">{Math.floor(timeLeft)}s</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
                    <AnimatePresence>
                        {gameState.voting_options?.map((option) => {
                            const votes = gameState.votes?.[option.filename] || 0;
                            const totalVotes = Object.values(gameState.votes || {}).reduce((a, b) => a + b, 0) || 1;
                            const percentage = (votes / totalVotes) * 100;

                            return (
                                <motion.div 
                                    key={option.filename}
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.8, opacity: 0 }}
                                    className="bg-black/40 backdrop-blur-md rounded-2xl p-6 border border-white/10 relative overflow-hidden shadow-2xl"
                                >
                                    <div 
                                        className="absolute bottom-0 left-0 w-full bg-blue-500/40 transition-all duration-500"
                                        style={{ height: `${percentage}%` }}
                                    />
                                    <div className="relative z-10">
                                        <h3 className="text-2xl font-bold truncate mb-3">{option.name}</h3>
                                        <div className="text-5xl font-black text-white drop-shadow-md">{votes}</div>
                                        <div className="text-sm uppercase tracking-widest text-gray-400 mt-1 font-bold">Votes</div>
                                    </div>
                                </motion.div>
                            )
                        })}
                    </AnimatePresence>
                </div>

                {!audioContextRef.current && (
                    <div className="absolute bottom-10 left-0 w-full text-center animate-pulse text-yellow-400 font-bold text-xl tracking-widest">
                        CLICK ANYWHERE TO START AUDIO ENGINE
                    </div>
                )}
            </div>
            <audio ref={audioRef} crossOrigin="anonymous" />
        </div>
    );
};

export default MainPlayer;
