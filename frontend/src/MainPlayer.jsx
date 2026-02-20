import React, { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import confetti from 'canvas-confetti';
import { 
    Play, 
    Disc3, 
    Timer, 
    Activity, 
    AlertTriangle, 
    Zap, 
    Crown, 
    Sparkles, 
    Waves, 
    Radio,
    Lock,
    Flame
} from 'lucide-react';
import { socket } from './socket';

/* =========================================
   UTILITIES, PALETTES & GRADIENTS
========================================= */
const formatTime = (timeInSeconds) => {
    if (!isFinite(timeInSeconds) || timeInSeconds <= 0) return "0:00";
    const m = Math.floor(timeInSeconds / 60);
    const s = Math.floor(timeInSeconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
};

const formatMs = (ms) => {
    const safe = Math.max(0, Number.isFinite(ms) ? ms : 0);
    const totalSec = Math.floor(safe / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const milli = Math.floor(safe % 1000);
    return `${m}:${s.toString().padStart(2, '0')}.${milli.toString().padStart(3, '0')}`;
};


const formatTimeChars = (timeInSeconds) => {
    return formatTime(timeInSeconds).split('');
};

const generatePalette = (isEndgame = false) => {
    const hues = [[190, 250], [320, 280], [140, 200], [10, 340], [220, 270]];
    const pick = hues[Math.floor(Math.random() * hues.length)];
    
    if (isEndgame) {
        return {
            primary: `hsla(${pick[0]}, 70%, 50%, 1)`,
            secondary: `hsla(${pick[1]}, 70%, 40%, 1)`,
            accent: `hsla(45, 100%, 60%, 1)` 
        };
    }
    return {
        primary: `hsla(${pick[0]}, 90%, 50%, 1)`,
        secondary: `hsla(${pick[1]}, 80%, 45%, 1)`,
        accent: `hsla(${(pick[0] + 40) % 360}, 90%, 60%, 1)`
    };
};

const PREMIUM_GRADIENTS = [
    { bg: "from-pink-500/30 via-purple-500/10 to-indigo-500/30", wave: "rgba(168, 85, 247, 0.25)", text: "from-white via-pink-100 to-purple-400", border: "border-purple-500/40", icon: "text-purple-300" },
    { bg: "from-cyan-500/30 via-blue-500/10 to-indigo-500/30", wave: "rgba(56, 189, 248, 0.25)", text: "from-white via-cyan-100 to-blue-400", border: "border-cyan-500/40", icon: "text-cyan-300" },
    { bg: "from-emerald-500/30 via-teal-500/10 to-cyan-500/30", wave: "rgba(52, 211, 153, 0.25)", text: "from-white via-emerald-100 to-teal-400", border: "border-emerald-500/40", icon: "text-emerald-300" },
    { bg: "from-orange-500/30 via-red-500/10 to-rose-500/30", wave: "rgba(249, 115, 22, 0.25)", text: "from-white via-orange-100 to-red-400", border: "border-orange-500/40", icon: "text-orange-300" },
    { bg: "from-amber-500/30 via-yellow-500/10 to-orange-500/30", wave: "rgba(251, 191, 36, 0.25)", text: "from-white via-amber-100 to-orange-400", border: "border-amber-500/40", icon: "text-amber-300" }
];

/* =========================================
   COMPONENTS
========================================= */

const SmoothChar = ({ char, isCritical = false, customClass = '' }) => {
    let textColor = 'text-white/90 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]';
    if (isCritical) textColor = 'text-red-400 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]';
    if (customClass) textColor = customClass;

    return (
        <div className="relative inline-flex overflow-hidden items-center justify-center min-w-[0.6ch]">
            <AnimatePresence mode="popLayout">
                <motion.span
                    key={char}
                    initial={{ opacity: 0, y: 15, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -15, filter: 'blur(4px)' }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} 
                    className={`inline-block tabular-nums font-black ${textColor}`}
                >
                    {char}
                </motion.span>
            </AnimatePresence>
        </div>
    );
};

const SmoothText = ({ text, isCritical = false, customClass = "" }) => {
    const chars = String(text).split('');
    return (
        <div className="flex">
            {chars.map((char, i) => (
                <SmoothChar key={`smooth-${i}-${char}`} char={char} isCritical={isCritical} customClass={customClass} />
            ))}
        </div>
    );
};


const FogTitleVFX = () => {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[2.5rem]">
            {/* SVG turbulence for organic fog */}
            <svg className="fog-svg" aria-hidden="true">
                <filter id="fogTurbulence">
                    <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="2">
                        <animate attributeName="baseFrequency" dur="9s" values="0.010;0.016;0.012" repeatCount="indefinite" />
                    </feTurbulence>
                    <feDisplacementMap in="SourceGraphic" scale="24" />
                </filter>
            </svg>

            <motion.div
                className="fog-mist fog-mist-a" style={{ filter: "url(#fogTurbulence) blur(22px) saturate(120%)" }}
                animate={{ x: ["-10%", "8%", "-6%"], y: ["-6%", "10%", "-8%"], opacity: [0.25, 0.5, 0.28] }}
                transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
                className="fog-mist fog-mist-b" style={{ filter: "url(#fogTurbulence) blur(26px) contrast(110%) saturate(120%)" }}
                animate={{ x: ["10%", "-12%", "6%"], y: ["8%", "-10%", "6%"], opacity: [0.18, 0.45, 0.2], rotate: [0, 3, -2, 0] }}
                transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            />
			<motion.div
				className="fog-mist fog-mist-c"
				style={{ filter: "url(#fogTurbulence) blur(28px)" }}
				animate={{ rotate: [0, 6, -4, 0], opacity: [0.12, 0.28, 0.14], scale: [1, 1.06, 1] }}
				transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
			/>
			<motion.div
				className="fog-sheen"
				animate={{ x: ["-40%", "40%"] }}
				transition={{ duration: 3.6, repeat: Infinity, ease: [0.16, 1, 0.3, 1], repeatType: "mirror" }}
			/>
            <div className="fog-grain" />
        </div>
    );
};

const LiquidWave = ({ color, baseSpeed = 8, isFast = false }) => {
    const speed = isFast ? baseSpeed * 0.35 : baseSpeed; 
    
    return (
        <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
            <motion.div 
                animate={{ x: ["-50%", "0%"] }}
                transition={{ repeat: Infinity, ease: "linear", duration: speed * 1.5 }}
                className="w-[200%] h-full absolute top-0 left-0 flex opacity-30"
            >
                <svg className="w-1/2 h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
                    <path fill={color} d="M0,160L48,144C96,128,192,96,288,106.7C384,117,480,171,576,170.7C672,171,768,117,864,101.3C960,85,1056,107,1152,117.3C1248,128,1344,128,1392,128L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
                <svg className="w-1/2 h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
                    <path fill={color} d="M0,160L48,144C96,128,192,96,288,106.7C384,117,480,171,576,170.7C672,171,768,117,864,101.3C960,85,1056,107,1152,117.3C1248,128,1344,128,1392,128L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
            </motion.div>
            
            <motion.div 
                animate={{ x: ["0%", "-50%"] }}
                transition={{ repeat: Infinity, ease: "linear", duration: speed * 1.2 }}
                className="w-[200%] h-full absolute top-0 left-0 flex opacity-50"
            >
                <svg className="w-1/2 h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
                    <path fill={color} d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
                <svg className="w-1/2 h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
                    <path fill={color} d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
            </motion.div>

            <motion.div 
                animate={{ x: ["-50%", "0%"] }}
                transition={{ repeat: Infinity, ease: "linear", duration: speed }}
                className="w-[200%] h-full absolute top-0 left-0 flex opacity-80"
            >
                <svg className="w-1/2 h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
                    <path fill={color} d="M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,224C672,245,768,267,864,261.3C960,256,1056,224,1152,208C1248,192,1344,192,1392,192L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
                <svg className="w-1/2 h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
                    <path fill={color} d="M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,224C672,245,768,267,864,261.3C960,256,1056,224,1152,208C1248,192,1344,192,1392,192L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
            </motion.div>
        </div>
    );
};

const FinalPhaseBanner = () => {
    return (
        <motion.div 
            initial={{ opacity: 0, y: -20, rotateX: 90 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: -20, rotateX: -90 }}
            transition={{ type: "spring", damping: 20, stiffness: 200 }}
            className="relative w-full overflow-hidden rounded-2xl bg-[#110505] backdrop-blur-2xl border border-red-500/40 px-6 py-3 shadow-[0_10px_40px_rgba(239,68,68,0.25)] flex items-center justify-between mb-4 z-20"
        >
            <motion.div
                className="absolute inset-0 z-0 bg-gradient-to-r from-red-600/0 via-red-500/20 to-red-600/0"
                animate={{ x: ["-100%", "100%"] }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
            />
            <div className="relative z-10 flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,1)]" />
                <span className="text-xs font-black uppercase tracking-[0.4em] text-white drop-shadow-md">
                    Ovoz berish yakunlanmoqda
                </span>
            </div>
            <div className="relative z-10 flex items-center gap-2 text-red-200/60">
                <Lock className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">So'nggi Bosqich</span>
            </div>
        </motion.div>
    );
};

/* =========================================
   AUDIO ENGINE (AGGRESSIVE BASS)
========================================= */
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.analyser = null;
        this.dataArray = null;
        this.timeArray = null;
        this.audioData = { rms: 0, bass: 0, mid: 0, high: 0 };
        
        this.bassFilter = null;
        this.trebleFilter = null;
        this.panner = null;
        this.lfoGain = null;
        
        this.delayNode = null;
        this.feedbackNode = null;
        this.reverbGain = null;
    }

    init(audioElement) {
        if (this.ctx) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new Ctx();
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 2048; 
            this.analyser.smoothingTimeConstant = 0.95; 

            const source = this.ctx.createMediaElementSource(audioElement);

            this.bassFilter = this.ctx.createBiquadFilter();
            this.bassFilter.type = "lowshelf";
            this.bassFilter.frequency.value = 100; 
            this.bassFilter.gain.value = 0;

            this.trebleFilter = this.ctx.createBiquadFilter();
            this.trebleFilter.type = "highshelf";
            this.trebleFilter.frequency.value = 3000;
            this.trebleFilter.gain.value = 0;

            this.panner = this.ctx.createStereoPanner();
            const lfo = this.ctx.createOscillator();
            this.lfoGain = this.ctx.createGain();
            lfo.frequency.value = 0.15; 
            this.lfoGain.gain.value = 0; 
            lfo.connect(this.lfoGain);
            this.lfoGain.connect(this.panner.pan);
            lfo.start();

            this.delayNode = this.ctx.createDelay();
            this.delayNode.delayTime.value = 0.2; 
            this.feedbackNode = this.ctx.createGain();
            this.feedbackNode.gain.value = 0.4; 
            this.reverbGain = this.ctx.createGain();
            this.reverbGain.gain.value = 0; 

            this.delayNode.connect(this.feedbackNode);
            this.feedbackNode.connect(this.delayNode);
            this.delayNode.connect(this.reverbGain);

            source.connect(this.bassFilter);
            this.bassFilter.connect(this.trebleFilter);
            this.trebleFilter.connect(this.panner);
            this.trebleFilter.connect(this.delayNode);
            
            this.reverbGain.connect(this.analyser);
            this.panner.connect(this.analyser);
            this.analyser.connect(this.ctx.destination);

            this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
            this.timeArray = new Uint8Array(this.analyser.fftSize);
        } catch (e) {
            console.warn("Audio Context init blocked or already connected.", e);
        }
    }

    applyEffects(effects, audioElement) {
        if (!this.ctx) return;
        this.bassFilter.gain.setTargetAtTime(effects.bass ? 25 : 0, this.ctx.currentTime, 0.5);
        this.lfoGain.gain.setTargetAtTime(effects.eightD ? 1 : 0, this.ctx.currentTime, 0.5);
        
        if (effects.eq === 'vocal') this.trebleFilter.gain.setTargetAtTime(6, this.ctx.currentTime, 0.5);
        else if (effects.eq === 'muffled') this.trebleFilter.gain.setTargetAtTime(-15, this.ctx.currentTime, 0.5);
        else this.trebleFilter.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);

        this.reverbGain.gain.setTargetAtTime(effects.reverb ? 0.6 : 0, this.ctx.currentTime, 0.5);

        if (audioElement) {
            audioElement.preservesPitch = false; 
            audioElement.playbackRate = effects.speed || 1.0;
        }
    }
    
    update() {
        if (!this.analyser || !this.timeArray || !this.dataArray) return this.audioData;
        this.analyser.getByteFrequencyData(this.dataArray);
        this.analyser.getByteTimeDomainData(this.timeArray);

        let sumSquares = 0;
        for (let i = 0; i < this.timeArray.length; i++) {
            const norm = (this.timeArray[i] / 128.0) - 1.0;
            sumSquares += norm * norm;
        }
        const rawRms = Math.sqrt(sumSquares / this.timeArray.length) || 0;

        const getAvg = (s, e) => {
            let sum = 0;
            for (let i = s; i < e; i++) sum += this.dataArray[i];
            return (sum / (e - s)) / 255.0 || 0;
        };

        const alpha = 0.05; 
        this.audioData = {
            rms: this.audioData.rms * (1 - alpha) + rawRms * alpha,
            bass: this.audioData.bass * (1 - alpha) + getAvg(1, 12) * alpha,
            mid: this.audioData.mid * (1 - alpha) + getAvg(12, 93) * alpha,
            high: this.audioData.high * (1 - alpha) + getAvg(93, 512) * alpha,
        };
        return this.audioData;
    }
}
const engine = new AudioEngine();

/* =========================================
   CANVAS VISUALIZER
========================================= */
const CanvasVisualizer = ({ palette, isEndgame, effects }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        let animationId;
        let time = 0;
        
        const render = () => {
            const dsp = engine.update();
            
            if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
                canvas.width = window.innerWidth;
                canvas.height = window.innerHeight;
            }
            const w = canvas.width, h = canvas.height;

            const bgLight = (isEndgame ? 12 : 4) + dsp.rms * (isEndgame ? 30 : 10) + (effects?.bass ? dsp.bass * 20 : 0);
            ctx.fillStyle = `rgb(${bgLight}, ${bgLight * (effects?.bass ? 0.5 : 1)}, ${bgLight + (isEndgame ? 15 : 4)})`;
            ctx.fillRect(0, 0, w, h);

            let speedMultiplier = (isEndgame ? 4.0 : 0.8) * (effects?.speed || 1.0);
            if (effects?.overdrive) speedMultiplier *= 3; 
            time += (0.0015 + dsp.high * 0.015) * speedMultiplier;
            
            ctx.globalCompositeOperation = isEndgame || effects?.bass ? 'lighter' : 'screen';

            const drawBlob = (x, y, r, color, intensity) => {
                const grad = ctx.createRadialGradient(x, y, 0, x, y, Math.max(0, r * (1 + intensity * (effects?.bass ? 1.5 : 0.5))));
                const alphaVal = isEndgame ? 0.6 : 0.2;
                grad.addColorStop(0, color.replace('1)', `${alphaVal + dsp.rms * (isEndgame ? 0.4 : 0.2)})`));
                grad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, w, h);
            };

            const pulse = isEndgame ? Math.sin(time * 4) * 50 : 0;
            const bX = effects?.bass ? Math.sin(time * 3) * 100 * dsp.bass : 0;

            drawBlob(w * 0.3 + Math.sin(time) * 200 + bX, h * 0.6 + Math.cos(time * 0.8) * 150, w * 0.45 + pulse, palette.primary, dsp.bass);
            drawBlob(w * 0.7 + Math.cos(time * 1.2) * 200 - bX, h * 0.4 + Math.sin(time * 0.9) * 200, w * 0.4 + pulse, palette.secondary, dsp.mid);
            if (isEndgame || effects?.bass) {
                 drawBlob(w * 0.5, h * 0.5, w * 0.6 + pulse, palette.accent, dsp.high);
            }

            ctx.globalCompositeOperation = 'source-over';
            animationId = requestAnimationFrame(render);
        };

        render();
        return () => cancelAnimationFrame(animationId);
    }, [palette, isEndgame, effects]);

    return <canvas ref={canvasRef} className="absolute inset-0 z-0 opacity-90" />;
};

/* =========================================
   MAIN COMPONENT
========================================= */
const MainPlayer = () => {
    const [gameState, setGameState] = useState(null);
    const [timeLeft, setTimeLeft] = useState(0);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [thirtyVisible, setThirtyVisible] = useState(false);
    const thirtyTimeout = useRef(null);
    const [thirtyMs, setThirtyMs] = useState(30000);
    const thirtyShownForRef = useRef(null);
    const thirtyHasShownRef = useRef(false);


    const [isConnected, setIsConnected] = useState(false);
    const [isEngineReady, setIsEngineReady] = useState(false);
    const [palette, setPalette] = useState(generatePalette(false));
    const [imgError, setImgError] = useState(false);
    const [activeVfx, setActiveVfx] = useState(null); 
    
    const [leaderGradient] = useState(PREMIUM_GRADIENTS[0]);
    const wasDisconnected = useRef(false);

    const audioRef = useRef(null);
    const HOST = window.location.hostname;

    const isEndgame = timeLeft <= 30 && timeLeft > 0;
    const isCriticalTime = timeLeft <= 10 && timeLeft > 0;

    const FIXED_THEMES = {
        cyberpunk: { primary: 'hsla(320, 100%, 50%, 1)', secondary: 'hsla(190, 100%, 50%, 1)', accent: 'hsla(60, 100%, 50%, 1)' },
        neon: { primary: 'hsla(120, 100%, 50%, 1)', secondary: 'hsla(300, 100%, 50%, 1)', accent: 'hsla(180, 100%, 50%, 1)' },
        bloody: { primary: 'hsla(0, 100%, 40%, 1)', secondary: 'hsla(10, 100%, 20%, 1)', accent: 'hsla(0, 100%, 50%, 1)' },
        calm: { primary: 'hsla(210, 80%, 60%, 1)', secondary: 'hsla(190, 60%, 80%, 1)', accent: 'hsla(220, 90%, 70%, 1)' }
    };

    useEffect(() => {
        if (gameState?.theme && gameState.theme !== 'auto') {
            setPalette(FIXED_THEMES[gameState.theme]);
        } else {
            setPalette(generatePalette(isEndgame));
        }
    }, [isEndgame, gameState?.theme]);

    useEffect(() => {
        if (audioRef.current && gameState?.volume !== undefined) {
            audioRef.current.volume = gameState.volume;
        }
    }, [gameState?.volume]);

    // Скрываем голоса, если включен blind_mode (и до конца не осталось 10 секунд)
    const showVotes = !gameState?.blind_mode || (timeLeft <= 10);

    const rawTrack = gameState?.current_track;
    const trackFilename = typeof rawTrack === 'string' ? rawTrack : rawTrack?.filename;
    const trackName = typeof rawTrack === 'string' ? rawTrack.replace(/\.[^/.]+$/, "") : (rawTrack?.name || "Kutilmoqda...");
    const isFogTrack = /(?:tuman|туман|fog|mist)/i.test(String(trackName));
    const trackArtist = typeof rawTrack === 'string' ? "Noma'lum ijrochi" : (rawTrack?.artist || "Noma'lum ijrochi");
    const CoverUrl = trackFilename ? `http://${HOST}:5000/cover/${encodeURIComponent(trackFilename)}` : null;

    // 30s animated timer block (shows once per track)
    useEffect(() => {
        if (!trackFilename) return;

        // reset per-track
        if (thirtyShownForRef.current !== trackFilename) {
            thirtyShownForRef.current = trackFilename;
            thirtyHasShownRef.current = false;
            setThirtyVisible(false);
        }

        if (thirtyVisible) return;

        // show once when we cross 30s (robust against jumps)
        if (!thirtyHasShownRef.current && elapsedTime >= 30 && thirtyShownForRef.current === trackFilename) {
            thirtyHasShownRef.current = true;
            setThirtyVisible(true);
            // start ms at exactly 30s
            setThirtyMs(30000);
            if (thirtyTimeout.current) clearTimeout(thirtyTimeout.current);
            thirtyTimeout.current = setTimeout(() => setThirtyVisible(false), 8000);
        }
    }, [elapsedTime, trackFilename, thirtyVisible]);

    useEffect(() => {
        if (!thirtyVisible) return;
        let raf = 0;
        const tick = () => {
            const t = audioRef.current?.currentTime;
            if (typeof t === 'number' && !Number.isNaN(t)) {
                setThirtyMs(Math.max(0, Math.floor(t * 1000)));
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [thirtyVisible]);

    useEffect(() => {
        const onConnect = () => {
            if (wasDisconnected.current) window.location.reload();
            else setIsConnected(true);
        };

        const onDisconnect = () => {
            wasDisconnected.current = true;
            setIsConnected(false);
        };

        const syncAudio = (elapsed) => {
            if (!audioRef.current || typeof elapsed !== 'number') return;
            if (Math.abs(audioRef.current.currentTime - elapsed) > 2.0) {
                audioRef.current.currentTime = elapsed;
            }
        };

        socket.on('sync_state', (data) => {
            if (!data) return;
            setGameState(data);
            setTimeLeft(data.remaining_time || 0);
            setElapsedTime(data.elapsed_time || 0);
            syncAudio(data.elapsed_time);
        });

        socket.on('track_changed', (data) => {
            if (!data) return;
            setGameState(data);
            setTimeLeft(data.duration || 0);
            setElapsedTime(0);
            setThirtyVisible(false);
            if (thirtyTimeout.current) { clearTimeout(thirtyTimeout.current); thirtyTimeout.current = null; }
            
            if (!data.theme || data.theme === 'auto') {
                setPalette(generatePalette(false));
            } else {
                setPalette(FIXED_THEMES[data.theme]);
            }

            setImgError(false);
            
            if (audioRef.current && data.current_track) {
                if (data.volume !== undefined) audioRef.current.volume = data.volume;
                const filename = typeof data.current_track === 'string' ? data.current_track : data.current_track?.filename;
                if (filename) {
                    const safeName = encodeURIComponent(filename);
                    audioRef.current.src = `http://${HOST}:5000/music/${safeName}`;
                    audioRef.current.currentTime = 0;
                    audioRef.current.play().catch(() => {});
                }
            }
        });

        socket.on('time_tick', (data) => {
            if (!data) return;
            setTimeLeft(data.remaining_time || 0);
            setElapsedTime(data.elapsed_time || 0);
            syncAudio(data.elapsed_time);
        });

        socket.on('votes_updated', (votes) => setGameState(prev => ({ ...prev, votes })));
        
        socket.on('connect', onConnect);
        socket.on('disconnect', onDisconnect);
        setIsConnected(socket.connected);

        return () => {
            socket.off('sync_state'); socket.off('track_changed'); socket.off('time_tick');
            socket.off('votes_updated'); socket.off('connect'); socket.off('disconnect');
        };
    }, [HOST]);

    useEffect(() => {
        const handleEffects = (effects) => {
            if (isEngineReady && audioRef.current) {
                engine.applyEffects(effects, audioRef.current);
            }
        };

        const handleVfx = (data) => {
            setActiveVfx(data.type);
            
            if (data.type === 'supernova') {
                confetti({ particleCount: 300, spread: 360, startVelocity: 60, origin: { y: 0.5 }, colors: ['#ff0000', '#ffaa00', '#ffffff'], zIndex: 9999 });
            } else if (data.type === 'overdrive') {
                confetti({ particleCount: 150, spread: 180, startVelocity: 80, origin: { y: 1 }, angle: 90, colors: ['#00ffff', '#ff00ff'], zIndex: 9999 });
            } else if (data.type === 'confetti') {
                confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
            } else if (data.type === 'flash') {
                const flashEl = document.getElementById('screen-flash');
                if (flashEl) {
                    flashEl.style.opacity = '1';
                    setTimeout(() => { flashEl.style.opacity = '0'; }, 200);
                }
            }
            
            // Продлеваем визуальные эффекты
            setTimeout(() => setActiveVfx(null), data.type === 'supernova' ? 4000 : 3500); 
        };

        socket.on('effects_changed', handleEffects);
        socket.on('vfx_event', handleVfx);

        return () => {
            socket.off('effects_changed', handleEffects);
            socket.off('vfx_event', handleVfx);
        };
    }, [isEngineReady]);

    useEffect(() => {
        if (!isConnected && audioRef.current) audioRef.current.pause();
        else if (isConnected && audioRef.current && isEngineReady) audioRef.current.play().catch(()=>{});
    }, [isConnected, isEngineReady]);

    const initAudio = () => {
        if (isEngineReady) return;
        engine.init(audioRef.current);
        setIsEngineReady(true);
        if (audioRef.current && gameState?.current_track) {
            if (gameState?.volume !== undefined) audioRef.current.volume = gameState.volume;
            const filename = typeof gameState.current_track === 'string' ? gameState.current_track : gameState.current_track?.filename;
            if (filename) {
                const safeName = encodeURIComponent(filename);
                if (!audioRef.current.src.includes(safeName)) {
                    audioRef.current.src = `http://${HOST}:5000/music/${safeName}`;
                    audioRef.current.currentTime = gameState.elapsed_time || 0;
                }
                audioRef.current.play().catch(() => {});
            }
        }
    };

    const safeDuration = Math.max(gameState?.duration || 1, 1);
    let progressPercent = ((safeDuration - timeLeft) / safeDuration) * 100;
    if (Number.isNaN(progressPercent)) progressPercent = 0;
    progressPercent = Math.min(100, Math.max(0, progressPercent));


    const sortedQueue = useMemo(() => {
        if (!gameState?.voting_options) return [];
        return [...gameState.voting_options].sort((a, b) => {
            const nameA = typeof a === 'string' ? a : a?.filename || '';
            const nameB = typeof b === 'string' ? b : b?.filename || '';
            return (gameState?.votes?.[nameB] || 0) - (gameState?.votes?.[nameA] || 0);
        });
    }, [gameState?.voting_options, gameState?.votes]);

    const totalVotes = useMemo(() => {
        if (!gameState?.votes) return 0;
        return Object.values(gameState.votes).reduce((acc, val) => acc + val, 0);
    }, [gameState?.votes]);

    // Track queue reorders to accentuate motion
    const prevOrderRef = useRef([]);
    const [movedIds, setMovedIds] = useState(new Set());
    useEffect(() => {
        const ids = (sortedQueue || []).map((o) => (typeof o === 'string' ? o : (o?.filename || 'unknown')));
        const prev = prevOrderRef.current || [];
        const moved = new Set();
        ids.forEach((id, idx) => {
            const p = prev.indexOf(id);
            if (p !== -1 && p !== idx) moved.add(id);
        });
        // also pulse new entries
        ids.forEach((id) => { if (!prev.includes(id)) moved.add(id); });

        if (moved.size) {
            setMovedIds(moved);
            window.setTimeout(() => setMovedIds(new Set()), 700);
        }
        prevOrderRef.current = ids;
    }, [sortedQueue]);


    if (!gameState) {
        return (
            <div className="h-screen w-screen bg-[#030303] flex flex-col items-center justify-center text-white">
                <Activity className="w-12 h-12 text-white/30 animate-pulse mb-6" />
                <div className="text-white/40 font-mono tracking-[0.3em] text-xs font-bold uppercase">Serverga ulanmoqda...</div>
            </div>
        );
    }

    return (
        <motion.div 
            animate={(gameState?.effects?.bass || activeVfx === 'overdrive') ? { x: [-3, 3, -3, 3, 0], y: [-2, 2, -2, 2, 0] } : {}}
            transition={{ repeat: Infinity, duration: 0.15 }}
            className="relative h-screen w-screen overflow-hidden bg-[#030303] text-white font-sans selection:bg-white/20" 
            onClick={initAudio}
        >
            
            {/* ULTIMATE VFX OVERLAYS */}
            <AnimatePresence>
                {/* NEW SUPERNOVA */}
                {activeVfx === 'supernova' && (
                    <motion.div className="fixed inset-0 z-[999] pointer-events-none flex items-center justify-center overflow-hidden">
                        {/* Core flash */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 1, 0] }}
                            transition={{ duration: 0.9, ease: "easeOut" }}
                            className="absolute inset-0 bg-white mix-blend-overlay"
                        />
                        {/* Expanding shockwave ring */}
                        <motion.div 
                            initial={{ scale: 0.15, opacity: 0.95, borderWidth: '140px' }}
                            animate={{ scale: 4.6, opacity: 0, borderWidth: '0px' }}
                            transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute rounded-full border-orange-300 shadow-[0_0_120px_rgba(255,165,0,1)] mix-blend-screen"
                            style={{ width: '42vh', height: '42vh' }}
                        />
                        {/* Secondary ring */}
                        <motion.div 
                            initial={{ scale: 0.22, opacity: 0.7, borderWidth: '80px' }}
                            animate={{ scale: 5.2, opacity: 0, borderWidth: '0px' }}
                            transition={{ duration: 2.6, ease: [0.12, 0.9, 0.2, 1], delay: 0.05 }}
                            className="absolute rounded-full border-yellow-200/70 shadow-[0_0_90px_rgba(255,210,120,0.9)] mix-blend-screen"
                            style={{ width: '46vh', height: '46vh' }}
                        />
                        {/* Nova plasma */}
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.25 }} 
                            animate={{ opacity: [0, 1, 0], scale: [0.25, 3.2, 5.4], filter: ["hue-rotate(0deg)", "hue-rotate(120deg)"] }}
                            transition={{ duration: 3.2, ease: "easeOut" }}
                            className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,230,120,0.95)_0%,_rgba(255,120,0,0.55)_28%,_rgba(255,0,0,0.35)_45%,_transparent_72%)] mix-blend-screen"
                        />
                        {/* Star streaks */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 0.85, 0], rotate: [0, 12, -8, 0] }}
                            transition={{ duration: 1.9, ease: "easeOut" }}
                            className="absolute inset-0"
                        >
                            <motion.div
                                animate={{ x: ["-120%", "120%"] }}
                                transition={{ duration: 0.55, ease: "linear", repeat: 2 }}
                                className="absolute top-[18%] left-0 h-[3px] w-[55%] bg-white/60 blur-[1px] mix-blend-screen"
                            />
                            <motion.div
                                animate={{ x: ["120%", "-120%"] }}
                                transition={{ duration: 0.7, ease: "linear", repeat: 2 }}
                                className="absolute top-[62%] right-0 h-[2px] w-[60%] bg-orange-200/60 blur-[2px] mix-blend-screen"
                            />
                            <motion.div
                                animate={{ y: ["-120%", "120%"] }}
                                transition={{ duration: 0.75, ease: "linear", repeat: 2 }}
                                className="absolute left-[52%] top-0 w-[2px] h-[55%] bg-yellow-100/60 blur-[2px] mix-blend-screen"
                            />
                        </motion.div>
                        {/* Subtle lens bloom */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: [0, 0.55, 0], scale: [0.9, 1.02, 1] }}
                            transition={{ duration: 2.8, ease: "easeOut" }}
                            className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.25)_0%,_transparent_55%)] mix-blend-screen"
                        />
                    </motion.div>
                )}

                {/* NEW OVERDRIVE */}
                {activeVfx === 'overdrive' && (
                    <motion.div className="fixed inset-0 z-[999] pointer-events-none overflow-hidden">
                        {/* Chromatic blast */}
                        <motion.div 
                            initial={{ opacity: 0, scale: 1.6 }} 
                            animate={{ opacity: [0, 0.9, 0.85, 0], scale: [1.6, 1.05, 1] }} 
                            transition={{ duration: 3.6, ease: "anticipate" }}
                            className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_18%,_rgba(0,255,255,0.45)_72%,_rgba(255,0,255,0.65)_100%)] mix-blend-screen"
                        />
                        {/* Impact flash */}
                        <motion.div 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: [0, 0.5, 0] }} 
                            transition={{ duration: 0.12, repeat: 14 }}
                            className="absolute inset-0 bg-white mix-blend-overlay"
                        />
                        {/* Glitch scanlines */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 0.28, 0.18, 0] }}
                            transition={{ duration: 2.8, ease: "easeOut" }}
                            className="absolute inset-0"
                        >
                            <motion.div
                                animate={{ y: ["-20%", "120%"] }}
                                transition={{ duration: 0.55, ease: "linear", repeat: 5 }}
                                className="absolute left-0 w-full h-[2px] bg-cyan-200/50 blur-[1px] mix-blend-screen"
                            />
                            <motion.div
                                animate={{ y: ["-40%", "120%"] }}
                                transition={{ duration: 0.65, ease: "linear", repeat: 5 }}
                                className="absolute left-0 w-full h-[3px] bg-fuchsia-200/40 blur-[2px] mix-blend-screen"
                            />
                            <motion.div
                                animate={{ x: ["-30%", "130%"] }}
                                transition={{ duration: 0.5, ease: "linear", repeat: 6 }}
                                className="absolute top-[35%] w-[40%] h-[2px] bg-white/35 blur-[2px] mix-blend-overlay"
                            />
                        </motion.div>

                        {/* Kinetic borders */}
                        <motion.div
                            animate={{ x: [-18, 18, -12, 12, 0], y: [12, -12, 18, -18, 0] }}
                            transition={{ repeat: Infinity, duration: 0.09 }}
                            className="absolute inset-0 border-[10px] border-red-500/35 mix-blend-screen box-border"
                        />
                        <motion.div
                            animate={{ x: [18, -18, 12, -12, 0], y: [-12, 12, -18, 18, 0] }}
                            transition={{ repeat: Infinity, duration: 0.11 }}
                            className="absolute inset-0 border-[10px] border-cyan-500/35 mix-blend-screen box-border"
                        />

                        {/* Energy streaks */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 0.75, 0] }}
                            transition={{ duration: 2.6, ease: "easeOut" }}
                            className="absolute inset-0"
                        >
                            <motion.div
                                animate={{ x: ["-130%", "130%"] }}
                                transition={{ duration: 0.4, ease: "linear", repeat: 4 }}
                                className="absolute top-[22%] left-0 h-[4px] w-[70%] bg-cyan-200/55 blur-[2px] mix-blend-screen -skew-x-12"
                            />
                            <motion.div
                                animate={{ x: ["130%", "-130%"] }}
                                transition={{ duration: 0.45, ease: "linear", repeat: 4 }}
                                className="absolute top-[68%] right-0 h-[3px] w-[75%] bg-fuchsia-200/50 blur-[2px] mix-blend-screen skew-x-12"
                            />
                        </motion.div>

                        {/* Subtle CRT grain */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: [0, 0.25, 0] }}
                            transition={{ duration: 3.4, ease: "easeOut" }}
                            className="absolute inset-0 bg-[linear-gradient(to_bottom,_rgba(255,255,255,0.06)_1px,_transparent_1px)] bg-[length:100%_6px] mix-blend-overlay"
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <div id="screen-flash" className="pointer-events-none fixed inset-0 z-[999] bg-white opacity-0 transition-opacity duration-200 ease-out" />

            {isEngineReady && <CanvasVisualizer palette={palette} isEndgame={isEndgame} effects={gameState?.effects} />}

            <div className={`relative z-10 w-full h-full max-w-[1920px] mx-auto px-8 py-8 flex flex-col transition-opacity duration-1000 ${!isConnected ? 'opacity-10 blur-2xl pointer-events-none' : 'opacity-100'}`}>
                
                {/* --- HEADER --- */}
                <div className="flex justify-between items-start w-full mb-8 z-50">
                    <div className="flex items-center gap-4">
                         <div className="bg-white/5 backdrop-blur-xl border border-white/10 text-white/80 px-5 py-2.5 rounded-full flex items-center gap-3 shadow-lg">
                            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                            <span className="text-xs font-bold tracking-[0.2em] uppercase mt-0.5">Jonli Efir</span>
                         </div>
                    </div>

                    <motion.div 
                        className={`flex items-center gap-4 px-8 py-3 rounded-full border shadow-2xl backdrop-blur-3xl transition-all duration-500
                            ${isCriticalTime 
                                ? 'bg-red-500/20 border-red-500/50 scale-110' 
                                : (isEndgame ? 'bg-white/10 border-white/30 scale-105' : 'bg-black/60 border-white/10')}`}
                        animate={isCriticalTime ? { 
                            boxShadow: ["0 0 30px rgba(239,68,68,0.2)", "0 0 60px rgba(239,68,68,0.6)", "0 0 30px rgba(239,68,68,0.2)"] 
                        } : {}}
                        transition={{ repeat: Infinity, duration: 1, ease: "easeInOut" }}
                    >
                        <Timer className={`w-6 h-6 ${isCriticalTime ? 'text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,1)]' : 'text-white/50'}`} />
                        <div className="flex text-3xl font-black tracking-widest font-mono mt-0.5">
                            {formatTimeChars(timeLeft).map((char, i) => (
                                <SmoothChar key={`timer-${i}-${char}`} char={char} isCritical={isCriticalTime} />
                            ))}
                        </div>
                    </motion.div>
                    
                    <AnimatePresence>
                        {thirtyVisible && (
                            <motion.div
                                initial={{ opacity: 0, scaleX: 0.2, y: -10, filter: "blur(10px)" }}
                                animate={{ opacity: 1, scaleX: 1, y: 0, filter: "blur(0px)" }}
                                exit={{ opacity: 0, scaleX: 0.2, y: -10, filter: "blur(10px)" }}
                                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                                style={{ transformOrigin: "50% 0%" }}
                                className="absolute top-20 left-1/2 -translate-x-1/2 z-30"
                            >
                                <div className="rounded-[999px] px-6 py-3 bg-black/55 backdrop-blur-[60px] border border-white/15 shadow-[0_20px_80px_rgba(0,0,0,0.55)]">
                                    <div className="flex items-baseline gap-3">
                                        <span className="text-[11px] font-black uppercase tracking-[0.28em] text-white/60">30s checkpoint</span>
                                        <span className="text-white/85 font-mono font-black tracking-tight text-xl tabular-nums">
                                            {formatMs(thirtyMs)}
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                                        <div className="w-[150px]" />
                </div>

                {/* --- MAIN CONTENT --- */}
                <div className="flex flex-col xl:flex-row gap-10 h-full items-stretch pb-6 min-h-0">
                    
                    {/* LEFT: PLAYER */}
                    <motion.div 
                        className="w-full xl:w-[45%] flex flex-col p-8 lg:p-10 rounded-[3.5rem] bg-black/30 backdrop-blur-[80px] border border-white/10 relative overflow-hidden group"
                        initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-[40%] bg-white/5 blur-[100px] rounded-full pointer-events-none" />

                        <div className="flex-1 w-full min-h-0 flex items-center justify-center relative z-10 mb-8">
                            <motion.div 
                                className="h-full aspect-square max-h-[65vh] max-w-full rounded-[3rem] overflow-hidden bg-black/50 relative flex items-center justify-center border border-white/10 shadow-2xl"
                                animate={{ y: [0, -12, 0], scale: [1, 1.015, 1], rotateZ: [0, 0.5, -0.5, 0] }}
                                transition={{ repeat: Infinity, duration: 14, ease: "easeInOut" }}
                            >
                                {!imgError && CoverUrl ? (
                                    <motion.img 
                                        key={CoverUrl}
                                        src={CoverUrl} 
                                        onError={() => setImgError(true)} 
                                        className="w-full h-full object-cover" 
                                        alt="Cover"
                                        initial={{ scale: 1.1, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ duration: 1.2, ease: "easeOut" }}
                                    />
                                ) : (
                                    <Disc3 className="w-32 h-32 text-white/5 animate-spin-slow" />
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-[#020202] via-[#020202]/30 to-transparent opacity-90" />
                                
                                <div className="absolute bottom-8 left-8 right-8 flex flex-col min-w-0">
                                     <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 mb-5 backdrop-blur-xl self-start shadow-lg">
                                        <motion.div 
                                            animate={{ opacity: [0.6, 1, 0.6], filter: ["brightness(1)", "brightness(1.5)", "brightness(1)"] }}
                                            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                        >
                                            <Zap className="w-4 h-4 text-cyan-400 fill-cyan-400" />
                                        </motion.div>
                                        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-white mt-0.5">Hozir Efirda</span>
                                    </div>
                                    <div className="relative w-full">
                                        <AnimatePresence>
                                            {isFogTrack && (
                                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="absolute -inset-4">
                                                    <FogTitleVFX />
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        <motion.h1 
                                        key={trackName}
                                        initial={{ y: 24, opacity: 0, filter: "blur(14px)" }} animate={isFogTrack ? { y: 0, opacity: 1, filter: ["blur(14px)", "blur(0px)", "blur(3px)", "blur(0px)"], letterSpacing: ["-0.03em", "0.10em", "0.02em"], textShadow: ["0 0 0 rgba(255,255,255,0)", "0 0 28px rgba(255,255,255,0.40)", "0 0 55px rgba(255,255,255,0.22)"], scale: [0.98, 1.02, 1] } : { y: 0, opacity: 1, filter: "blur(0px)" }}
                                        transition={isFogTrack ? { duration: 1.8, ease: [0.16, 1, 0.3, 1] } : { type: "spring", damping: 20 }}
                                        className="text-4xl lg:text-5xl font-black tracking-tighter mb-2 text-white drop-shadow-2xl truncate block w-full"
                                    >
                                        {trackName}
                                    </motion.h1>
                                    </div>
                                    <p className="text-lg text-white/60 font-medium flex items-center gap-3 truncate w-full">
                                        {!isFogTrack && <Waves className="w-5 h-5 opacity-40 shrink-0" />}
                                        <span className="truncate">{trackArtist}</span>
                                    </p>
                                </div>
                            </motion.div>
                        </div>

                        <div className="w-full shrink-0 relative z-10">
                            <div className="flex justify-between text-xs font-black tracking-[0.25em] text-white/40 mb-4 uppercase">
                                <SmoothText text={formatTime(safeDuration - timeLeft)} customClass="text-white/40" />
                                <SmoothText text={formatTime(safeDuration)} customClass="text-white/40" />
                            </div>
                            
                            <div className="h-4 w-full bg-black/60 rounded-full overflow-hidden border border-white/10 relative">
                                <motion.div
                                    className="h-full relative overflow-hidden rounded-full"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progressPercent}%` }}
                                    transition={{ ease: "linear", duration: 1 }}
                                >
                                    <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${palette.primary}, ${palette.secondary})` }} />
                                    <LiquidWave color="rgba(255,255,255,0.4)" baseSpeed={6} isFast={isEndgame} />
                                    <div className="absolute top-0 right-0 h-full w-6 bg-white/50 blur-[6px]" />
                                </motion.div>
                            </div>
                        </div>
                    </motion.div>

                    {/* RIGHT: QUEUE */}
                    <div className="w-full xl:w-[55%] flex flex-col gap-5 h-full relative min-h-0">
                        <div className="flex items-center justify-between ml-2 mb-2 shrink-0">
                            <h2 className="text-xs font-black tracking-[0.4em] uppercase text-white/50 flex items-center gap-3">
                                {showVotes && <Sparkles className="w-4 h-4 text-white/50" />}<motion.span className="relative" animate={!showVotes ? { opacity: [0.6, 1, 0.7], filter: ["blur(1.5px)", "blur(0px)", "blur(1px)"] } : { opacity: 1, filter: "blur(0px)" }} transition={!showVotes ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" } : { duration: 0 }}>
                                    Ovoz Berish Tizimi
                                </motion.span>
                            </h2>
                        </div>

                        <AnimatePresence>
                            {isEndgame && <FinalPhaseBanner />}
                        </AnimatePresence>

                        <LayoutGroup>
                            <motion.div className="flex flex-col gap-4 h-full overflow-y-auto pr-4 custom-scrollbar pb-6 relative">
                                
                                {/* TIKTOK STYLE FOG OVERLAY FOR BLIND MODE */}
                                <AnimatePresence>
                                    {!showVotes && (
                                        <motion.div 
                                            initial={{ opacity: 0 }} 
                                            animate={{ opacity: 1 }} 
                                            exit={{ opacity: 0 }} 
                                            className="absolute right-0 top-0 bottom-0 w-[50%] md:w-[350px] z-20 overflow-hidden pointer-events-none flex justify-end"
                                            style={{
                                                maskImage: 'linear-gradient(to right, transparent, black 40%)',
                                                WebkitMaskImage: 'linear-gradient(to right, transparent, black 40%)'
                                            }}
                                        >
                                            <div className="absolute inset-0 backdrop-blur-[40px] bg-black/50" />
                                            {/* Flowing plasma / fog layers */}
                                            <motion.div 
                                                animate={{ x: ['-20%', '20%'], y: ['-10%', '10%'], rotate: [0, 5, -5, 0] }} 
                                                transition={{ repeat: Infinity, duration: 8, ease: "linear", repeatType: "mirror" }} 
                                                className="absolute -inset-[100%] bg-[radial-gradient(circle_at_50%_50%,_rgba(255,255,255,0.1),_transparent_50%)] blur-[40px] mix-blend-overlay"
                                            />
                                            <motion.div 
                                                animate={{ x: ['20%', '-20%'], scale: [1, 1.2, 1] }} 
                                                transition={{ repeat: Infinity, duration: 6, ease: "easeInOut", repeatType: "mirror" }} 
                                                className="absolute -inset-[50%] bg-gradient-to-r from-transparent via-white/10 to-transparent blur-[30px] transform skew-x-12" 
                                            />
                                             {/* Shimmer pulse */}
                                             <motion.div 
                                                animate={{ x: ['-200%', '200%'] }} 
                                                transition={{ repeat: Infinity, duration: 3, ease: "linear" }} 
                                                className="absolute top-0 bottom-0 w-[30px] bg-white/20 blur-[15px] transform skew-x-[30deg]" 
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <AnimatePresence mode="popLayout" initial={false}>
                                    {sortedQueue.map((option, index) => {
                                        if (!option) return null;
                                        
                                        const optFilename = typeof option === 'string' ? option : option.filename || 'unknown';
                                        const optName = typeof option === 'string' ? option.replace(/\.[^/.]+$/, "") : (option.name || 'Unknown Track');
                                        const optArtist = typeof option === 'string' ? "Noma'lum ijrochi" : (option.artist || "Noma'lum ijrochi");
                                        const votes = gameState?.votes?.[optFilename] || 0;
                                        
                                        const isLeader = index === 0; 
                                        const votePercent = totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
                                        
                                        const isEndgameLeader = isEndgame && isLeader;
                                        const isEndgameLoser = isEndgame && !isLeader;

                                        let cardHeight = 'h-[100px]'; 
                                        if (isEndgameLeader) cardHeight = 'min-h-[220px] py-6'; 
                                        else if (isEndgameLoser) cardHeight = 'h-[75px]'; 
                                        else if (isLeader) cardHeight = 'h-[110px]'; 

                                        return (
                                            <motion.div 
                                                layout
                                                layoutId={optFilename} // Обеспечивает плавное перемещение карточек
                                                key={optFilename}
                                                initial={{ opacity: 0, scale: 0.9, y: 30 }}
                                                animate={{
                                                    opacity: isEndgameLoser ? 0.3 : 1,
                                                    filter: isEndgameLoser ? 'blur(4px) grayscale(80%)' : 'blur(0px) grayscale(0%)',
                                                    scale: movedIds.has(optFilename) ? [1.07, 1] : (isEndgameLoser ? 0.95 : 1),
                                                    y: movedIds.has(optFilename) ? [-28, 0] : 0,
                                                    rotate: movedIds.has(optFilename) ? [-1.2, 0] : 0,
                                                    boxShadow: movedIds.has(optFilename) ? ['0 18px 60px rgba(255,255,255,0.18)', '0 8px 26px rgba(0,0,0,0.25)'] : '0 8px 26px rgba(0,0,0,0.25)',
                                                }}
                                                exit={{ 
                                                    opacity: 0, 
                                                    scale: 0.8,
                                                    transition: { duration: 0.3 } 
                                                }}
                                                transition={{ 
                                                    layout: { type: "spring", stiffness: 520, damping: 26, mass: 0.9, bounce: 0.22 },
                                                    opacity: { duration: 0.35 },
                                                    filter: { duration: 0.35 }
                                                }}
                                                whileHover={{ scale: 1.01 }}
                                                whileTap={{ scale: 0.99 }}
                                                className={`relative rounded-[2rem] overflow-hidden flex items-center transition-all duration-700 shadow-none
                                                    ${cardHeight}
                                                    ${isEndgameLeader 
                                                        ? `bg-black/80 backdrop-blur-3xl border ${leaderGradient.border}`
                                                        : (isLeader ? 'bg-white/[0.08] border border-white/[0.15]' : 'bg-white/[0.03] border border-transparent')}
                                                `}
                                            >
                                                {/* РЕАЛЬНЫЙ ПРОГРЕСС БАР */}
                                                <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
                                                    
                                                    {isEndgameLeader && (
                                                        <motion.div 
                                                            className={`absolute inset-0 bg-gradient-to-tr ${leaderGradient.bg}`}
                                                            animate={{ opacity: [0.6, 1, 0.6] }}
                                                            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                                        />
                                                    )}

                                                    <motion.div 
                                                        layout
                                                        className="absolute top-0 bottom-0 left-0 h-full overflow-hidden z-[-1]"
                                                        initial={{ width: 0 }}
                                                        animate={{ 
                                                            width: `${votePercent}%`, 
                                                            background: isEndgameLeader 
                                                                ? `linear-gradient(90deg, rgba(255,255,255,0.05), rgba(255,255,255,0.15))` 
                                                                : (isLeader && !isEndgame ? `linear-gradient(90deg, ${palette.primary}88, ${palette.secondary}55)` : 'rgba(255,255,255,0.04)')
                                                        }}
                                                        transition={{ type: "spring", stiffness: 100, damping: 20 }}
                                                    >
                                                        {isLeader && (
                                                            <LiquidWave 
                                                                color={isEndgameLeader ? leaderGradient.wave : "rgba(255,255,255,0.1)"} 
                                                                baseSpeed={6}
                                                                isFast={isEndgame} 
                                                            />
                                                        )}
                                                        <div className="absolute right-0 top-0 bottom-0 w-[40px] bg-gradient-to-r from-transparent to-white/20 blur-md" />
                                                    </motion.div>
                                                </div>

                                                {/* ИНФОРМАЦИЯ О ТРЕКЕ */}
                                                <div className={`relative z-10 flex w-full px-6 gap-6 items-center`}>
                                                    <motion.div layout className="flex justify-center items-center shrink-0 w-12">
                                                        {isLeader ? (
                                                            <motion.div animate={isEndgameLeader ? { rotateZ: [0, 6, -6, 0], scale: [1, 1.08, 1] } : {}} transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}>
                                                                <Crown className={`${isEndgameLeader ? `w-14 h-14 ${leaderGradient.icon}` : 'w-8 h-8 text-white'}`} strokeWidth={isEndgameLeader ? 1.5 : 2} />
                                                            </motion.div>
                                                        ) : (
                                                            <span className="text-white/20 font-black font-mono text-lg flex">
                                                                #<SmoothText text={(index + 1).toString().padStart(2, '0')} customClass="text-white/20" />
                                                            </span>
                                                        )}
                                                    </motion.div>

                                                    <motion.div layout className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
                                                        {isEndgameLeader && (
                                                            <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className={`text-xs font-black uppercase tracking-[0.3em] flex items-center gap-2 ${leaderGradient.icon}`}>
                                                                <Sparkles className="w-3 h-3" /> Yetakchi Trek
                                                            </motion.span>
                                                        )}
                                                        <motion.h3 layout className={`font-black truncate w-full transition-all tracking-tight ${isEndgameLeader ? `text-4xl md:text-5xl text-transparent bg-clip-text bg-gradient-to-r ${leaderGradient.text}` : (isEndgameLoser ? 'text-lg text-white/70' : 'text-2xl text-white')}`}>
                                                            {optName}
                                                        </motion.h3>
                                                        <motion.p layout className={`truncate w-full font-bold flex items-center gap-2 ${isEndgameLeader ? 'text-lg text-white/70' : (isEndgameLoser ? 'text-xs text-white/40' : 'text-sm text-white/50')}`}>
                                                            {optArtist}
                                                        </motion.p>
                                                    </motion.div>

                                                    <motion.div layout className={`flex flex-col items-end shrink-0 pl-6 border-l border-white/5 transition-opacity ${!showVotes ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                                                        {isEndgameLeader ? (
                                                            <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.5 }} className="flex flex-col items-end">
                                                                <div className={`text-5xl md:text-6xl font-black tracking-tighter tabular-nums flex ${leaderGradient.icon}`}>
                                                                    <SmoothText text={Math.round(votePercent)} customClass={leaderGradient.icon} />
                                                                    <span className="text-2xl align-top opacity-60 ml-1">%</span>
                                                                </div>
                                                                <div className="text-xs font-black uppercase tracking-widest text-white/50 mt-2 bg-white/5 px-3 py-1 rounded-full border border-white/10 flex gap-1 items-center">
                                                                    <SmoothText text={votes} customClass="text-white/60" /> ovoz
                                                                </div>
                                                            </motion.div>
                                                        ) : (
                                                            <div className={`px-5 py-2 rounded-2xl flex items-center justify-center min-w-[4rem] backdrop-blur-md ${isLeader ? 'bg-white/10 border border-white/20 text-white' : 'bg-black/40 border border-white/5 text-white/40'}`}>
                                                                <span className={`font-mono font-bold flex ${isEndgameLoser ? 'text-sm' : 'text-lg'}`}>
                                                                    <SmoothText text={votes} customClass={isLeader ? 'text-white/90' : 'text-white/40'} />
                                                                </span>
                                                            </div>
                                                        )}
                                                    </motion.div>
                                                </div>
                                            </motion.div>
                                        )
                                    })}
                                </AnimatePresence>
                            </motion.div>
                        </LayoutGroup>
                    </div>
                </div>
            </div>

            {/* Disconnect Screen */}
            <AnimatePresence>
                {!isConnected && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-3xl">
                        <div className="flex flex-col items-center text-center">
                            <AlertTriangle className="w-16 h-16 text-red-500 mb-8 animate-pulse drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]" />
                            <h2 className="text-3xl font-bold mb-3 text-white tracking-tight">Server Bilan Aloqa Uzildi</h2>
                            <p className="text-white/40 text-sm font-mono uppercase tracking-[0.2em]">Qayta ulanishga harakat qilinmoqda...</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Standby Screen */}
            <AnimatePresence>
                {isConnected && !isEngineReady && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[80px] cursor-pointer">
                        <motion.div animate={{ scale: [1, 1.05, 1], boxShadow: ["0 0 0px rgba(255,255,255,0)", "0 0 50px rgba(255,255,255,0.1)", "0 0 0px rgba(255,255,255,0)"] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }} className="bg-white/5 border border-white/10 p-16 rounded-[4rem] flex flex-col items-center text-center relative overflow-hidden group hover:bg-white/10 transition-colors duration-700">
                            <Play className="w-20 h-20 text-white mb-8 ml-2 drop-shadow-[0_0_20px_rgba(255,255,255,0.5)]" strokeWidth={1.5} />
                            <h2 className="text-4xl font-black mb-4 text-white tracking-tight">Tizim Tayyor</h2>
                            <p className="text-white/40 text-sm font-bold tracking-[0.3em] uppercase">Boshlash uchun ekranga bosing</p>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            
            <audio ref={audioRef} crossOrigin="anonymous" />
            
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 20px; }
                .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.25); }
            
                /* Fog title VFX (cinematic, multi-layer) */
                .fog-wrap { position: relative; display:inline-block; isolation:isolate; }
                .fog-svg { position:absolute; width:0; height:0; }
                .fog-mist { position:absolute; inset:-45%; pointer-events:none; mix-blend-mode:screen; filter: blur(22px) saturate(120%); opacity:0.55; }
                .fog-mist-a {
                    background:
                        radial-gradient(60% 55% at 30% 40%, rgba(255,255,255,0.22), transparent 60%),
                        radial-gradient(55% 60% at 72% 62%, rgba(255,255,255,0.14), transparent 62%),
                        radial-gradient(40% 40% at 55% 25%, rgba(255,255,255,0.10), transparent 60%);
                }
                .fog-mist-b {
                    background:
                        radial-gradient(65% 60% at 40% 72%, rgba(255,255,255,0.18), transparent 62%),
                        radial-gradient(45% 45% at 76% 30%, rgba(255,255,255,0.10), transparent 62%),
                        linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent);
                    filter: blur(26px) contrast(110%) saturate(120%);
                }
                .fog-mist-c {
                    background:
                        conic-gradient(from 180deg at 50% 50%, transparent 0 40%, rgba(255,255,255,0.08) 55%, transparent 70% 100%);
                    filter: blur(28px);
                    opacity:0.28;
                }
                .fog-sheen {
                    position:absolute; inset:-35%;
                    background: linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.16) 45%, rgba(255,255,255,0.06) 55%, transparent 70%);
                    mix-blend-mode:overlay;
                    filter: blur(8px);
                    opacity:0.6;
                }
                .fog-grain {
                    position:absolute; inset:-35%;
                    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.28'/%3E%3C/svg%3E");
                    mix-blend-mode: soft-light;
                    opacity:0.20;
                    filter: contrast(120%) brightness(110%);
                    pointer-events:none;
                    animation: grainShift 2.2s steps(2) infinite;
                }
                @keyframes grainShift {
                    0% { transform: translate3d(0,0,0); }
                    25% { transform: translate3d(-2%, 1%, 0); }
                    50% { transform: translate3d(1%, -2%, 0); }
                    75% { transform: translate3d(2%, 2%, 0); }
                    100% { transform: translate3d(0,0,0); }
                }
@keyframes fogGrain { 0%{ transform: translate3d(-2%, -2%, 0) } 50%{ transform: translate3d(2%, 1%, 0) } 100%{ transform: translate3d(-1%, 2%, 0) } }
`}</style>
        </motion.div>
    );
};

export default MainPlayer;
