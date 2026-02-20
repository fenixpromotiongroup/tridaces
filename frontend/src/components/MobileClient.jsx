import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Music, Clock, PlayCircle, Radio } from 'lucide-react';
import { socket } from './socket'; // ИСПРАВЛЕНО ЗДЕСЬ

const MobileClient = () => {
    const [gameState, setGameState] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [lastVoted, setLastVoted] = useState(null);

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
            setLastVoted(null);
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

    const handleVote = (filename) => {
        socket.emit('vote', { filename });
        setLastVoted(filename);
        
        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
    };

    if (!gameState) {
        return (
            <div className="flex flex-col h-screen items-center justify-center bg-gray-900 text-white">
                <Radio className="w-12 h-12 mb-4 animate-pulse text-blue-500" />
                <p>Подключение к серверу...</p>
            </div>
        );
    }

    const totalVotes = Object.values(gameState.votes || {}).reduce((a, b) => a + b, 0) || 1;

    return (
        <div className="min-h-screen bg-gray-950 text-white flex flex-col font-sans selection:bg-blue-500/30">
            <div className="bg-gradient-to-b from-blue-900/40 to-gray-950 pt-12 pb-8 px-6 rounded-b-[2.5rem] shadow-2xl border-b border-white/5">
                <div className="flex items-center space-x-2 text-blue-400 mb-3 text-sm font-semibold uppercase tracking-wider">
                    <PlayCircle className="w-4 h-4 animate-pulse" />
                    <span>Сейчас играет</span>
                </div>
                
                <h1 className="text-3xl font-black leading-tight mb-6 truncate">
                    {gameState.current_track?.name || "Ожидание трека..."}
                </h1>

                <div className="flex items-center space-x-2 bg-black/40 inline-flex px-4 py-2 rounded-full border border-white/10 backdrop-blur-md">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="font-mono text-lg font-medium">
                        00:{Math.floor(timeLeft).toString().padStart(2, '0')}
                    </span>
                </div>
            </div>

            <div className="flex-1 px-6 pt-8 pb-10 flex flex-col">
                <div className="flex items-center space-x-2 mb-6">
                    <Music className="w-5 h-5 text-gray-400" />
                    <h2 className="text-xl font-bold">Голосуй за следующий!</h2>
                </div>

                <div className="space-y-4 flex-1">
                    <AnimatePresence>
                        {gameState.voting_options?.map((option) => {
                            const votes = gameState.votes[option.filename] || 0;
                            const percentage = (votes / totalVotes) * 100;
                            const isJustVoted = lastVoted === option.filename;

                            return (
                                <motion.button
                                    key={option.filename}
                                    layout
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => handleVote(option.filename)}
                                    className="w-full relative overflow-hidden bg-gray-900 rounded-2xl p-5 text-left border border-white/5 shadow-lg flex items-center justify-between group focus:outline-none"
                                >
                                    <div 
                                        className={`absolute left-0 top-0 bottom-0 transition-all duration-500 ease-out ${isJustVoted ? 'bg-blue-600/30' : 'bg-white/5'}`}
                                        style={{ width: `${percentage}%` }}
                                    />
                                    <div className="relative z-10 flex-1 pr-4">
                                        <h3 className="font-bold text-lg leading-snug truncate">
                                            {option.name}
                                        </h3>
                                    </div>
                                    <div className="relative z-10 bg-black/40 px-4 py-2 rounded-xl flex items-center space-x-2 border border-white/10 min-w-[4rem] justify-center">
                                        <motion.span 
                                            key={votes}
                                            initial={{ scale: 1.5, color: '#60A5FA' }}
                                            animate={{ scale: 1, color: '#ffffff' }}
                                            className="font-black text-xl"
                                        >
                                            {votes}
                                        </motion.span>
                                    </div>
                                </motion.button>
                            )
                        })}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default MobileClient;
