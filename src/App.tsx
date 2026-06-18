import { useState, useEffect, useRef } from 'react';
import { 
  Gamepad2, 
  Swords, 
  Target, 
  Shield, 
  Trophy, 
  Skull, 
  Crown, 
  Zap, 
  Flame, 
  Sparkles,
  MessageSquare, 
  Send, 
  User, 
  Volume2, 
  VolumeX, 
  Trash2, 
  Clock, 
  Plus,
  Sparkle,
  Check,
  Edit3,
  Tv,
  Award,
  ChevronRight
} from 'lucide-react';
import { AppState, ChatMessage, UserProfile, GameChoice } from './types';

// Supported avatar icons list
const ICONS_LIST = [
  { id: 'gamepad', label: 'Gamepad', component: Gamepad2 },
  { id: 'sword', label: 'Binh khí', component: Swords },
  { id: 'target', label: 'Xạ thủ', component: Target },
  { id: 'shield', label: 'Hộ vệ', component: Shield },
  { id: 'trophy', label: 'Cúp vàng', component: Trophy },
  { id: 'skull', label: 'Đồ sát', component: Skull },
  { id: 'crown', label: 'Nhà vua', component: Crown },
  { id: 'zap', label: 'Chớp điện', component: Zap },
  { id: 'flame', label: 'Lửa thiêng', component: Flame },
  { id: 'sparkles', label: 'Phép thuật', component: Sparkles }
];

// Helper to render icon by ID
function DynamicIcon({ id, size = 18, className = "" }: { id: string, size?: number, className?: string }) {
  const item = ICONS_LIST.find(i => i.id === id);
  const IconComponent = item ? item.component : Gamepad2;
  return <IconComponent size={size} className={className} />;
}

// Retro Web Audio Synthesizer sound generator
class AudioSynth {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playToggleSound(isOn: boolean) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      const now = this.ctx.currentTime;
      if (isOn) {
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.12); // A5
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else {
        osc.frequency.setValueAtTime(440, now); // A4
        osc.frequency.exponentialRampToValueAtTime(293.66, now + 0.12); // D4
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      }
    } catch (e) {
      // Audio block ignored
    }
  }

  playVictoryMatch() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const playTone = (freq: number, start: number, duration: number) => {
        if (!this.ctx) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.1, start);
        g.gain.exponentialRampToValueAtTime(0.01, start + duration - 0.01);
        o.connect(g);
        g.connect(this.ctx.destination);
        o.start(start);
        o.stop(start + duration);
      };
      playTone(523.25, now, 0.1);       // C5
      playTone(659.25, now + 0.1, 0.1); // E5
      playTone(783.99, now + 0.2, 0.1); // G5
      playTone(1046.50, now + 0.3, 0.4); // C6
    } catch (e) {}
  }

  playMsgSound() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      const now = this.ctx.currentTime;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(329.63, now); // E4
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.08); // E5
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }
}

const synth = new AudioSynth();

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile>('trong');
  const [appState, setAppState] = useState<AppState>({
    gameToggles: { trong: false, lam: false, trongGame: 'valorant', lamGame: 'freefire' },
    messages: [],
    stats: {
      trong: { icon: 'gamepad', valoHours: 48, ffHours: 35, totalMatches: 24, statusText: "Săn đầu người Valorant chuyên nghiệp 🎯" },
      lam: { icon: 'crown', valoHours: 32, ffHours: 75, totalMatches: 29, statusText: "Vua gánh tạ bo rực lửa Free Fire 🔥" }
    }
  });

  const [inputMessage, setInputMessage] = useState('');
  const [selectedGame, setSelectedGame] = useState<GameChoice>('valorant');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [editBio, setEditBio] = useState(false);
  const [tempBioText, setTempBioText] = useState('');
  const [showIconGrid, setShowIconGrid] = useState(false);
  const [showConfirmClearChat, setShowConfirmClearChat] = useState(false);
  const [showConfirmResetDb, setShowConfirmResetDb] = useState(false);

  // Floating notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevTogglesRef = useRef<{ trong: boolean; lam: boolean, trongGame?: string, lamGame?: string }>({ trong: false, lam: false });

  useEffect(() => {
    synth.enabled = soundEnabled;
  }, [soundEnabled]);

  // Connect to the Live SSE / SSE Polyfill API
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let pollInterval: NodeJS.Timeout | null = null;

    const connectStream = () => {
      if (eventSource) eventSource.close();
      
      eventSource = new EventSource('/api/stream');

      eventSource.onopen = () => {
        setIsConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as AppState;
          handleWebState(parsed);
        } catch (e) {
          console.error("Stream sync parsing issue", e);
        }
      };

      eventSource.onerror = () => {
        setIsConnected(false);
        if (eventSource) eventSource.close();
        
        // Backup polling instantly when SSE drops
        if (!pollInterval) {
          fetchState();
          pollInterval = setInterval(fetchState, 3000);
        }
      };
    };

    const fetchState = async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const updated = await res.json() as AppState;
          setIsConnected(true);
          handleWebState(updated);
        }
      } catch (err) {
        setIsConnected(false);
      }
    };

    connectStream();
    fetchState();

    const checkStateFallback = setInterval(() => {
      if (!isConnected) {
        fetchState();
      }
    }, 6000);

    return () => {
      if (eventSource) eventSource.close();
      if (pollInterval) clearInterval(pollInterval);
      clearInterval(checkStateFallback);
    };
  }, [currentUser]);

  // Handle live notifications
  const handleWebState = (receivedState: AppState) => {
    const prev = prevTogglesRef.current;
    const curr = receivedState.gameToggles;

    const partner: UserProfile = currentUser === 'trong' ? 'lam' : 'trong';
    const partnerName = partner === 'trong' ? 'Trọng' : 'Lâm';

    // Highlight trigger if partner turned ON their toggle
    if (curr[partner] && !prev[partner]) {
      const activeGameName = curr[`${partner}Game` as 'trongGame' | 'lamGame'] === 'valorant' ? 'VALORANT 🔫' : 'FREE FIRE 🔥';
      synth.playVictoryMatch();
      setToastMessage(`🔥 CHIẾN HỮU ONLINE: ${partnerName} vừa bật hẹn chơi ${activeGameName}! Mau vào chiến!`);
      
      if (Notification.permission === "granted") {
        new Notification("Hẹn chơi game cùng chiến hữu!", {
          body: `${partnerName} đang rủ bạn quẩy ${activeGameName} ngay lập tức!`,
        });
      }
    }

    // Secondary system alert chime when both toggles are ON
    if (curr.trong && curr.lam && (!prev.trong || !prev.lam)) {
      synth.playVictoryMatch();
      setToastMessage("🚀 TUYỆT VỜI: Trọng & Lâm đã thông nòng sẵn sàng! Tạo phòng ngay thôi!");
    }

    prevTogglesRef.current = { 
      trong: curr.trong, 
      lam: curr.lam, 
      trongGame: curr.trongGame, 
      lamGame: curr.lamGame 
    };

    setAppState(receivedState);

    // Synchronize inputs local buffers
    if (!tempBioText && receivedState.stats[currentUser]) {
      setTempBioText(receivedState.stats[currentUser].statusText);
    }
  };

  const syncGameSelectionWithMyToggle = (choice: GameChoice) => {
    setSelectedGame(choice);
    // If we already have toggle active, let's update it in the server seamlessly right away
    if (appState.gameToggles[currentUser]) {
      postToggleToServer(true, choice);
    }
  };

  // Dispatch game switch toggler
  const postToggleToServer = async (toggleVal: boolean, gameChoiceVal: GameChoice) => {
    synth.playToggleSound(toggleVal);

    // Optimistic Update
    setAppState(prev => {
      const updatedToggles = { 
        ...prev.gameToggles, 
        [currentUser]: toggleVal,
        [`${currentUser}Game`]: gameChoiceVal 
      };
      return { ...prev, gameToggles: updatedToggles };
    });

    try {
      const res = await fetch('/api/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sender: currentUser, 
          value: toggleVal, 
          gameChoice: gameChoiceVal 
        })
      });
      if (res.ok) {
        const result = await res.json();
        setAppState(result.state);
        prevTogglesRef.current = result.state.gameToggles;
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Submit profile change (Icon & Bio)
  const saveProfileUpdate = async (iconId?: string, bioText?: string) => {
    try {
      const payload = {
        user: currentUser,
        icon: iconId || appState.stats[currentUser].icon,
        statusText: bioText !== undefined ? bioText : appState.stats[currentUser].statusText
      };

      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(payload)
      });
      if (res.ok) {
        const result = await res.json();
        setAppState(result.state);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Quick Action: Add simulated game play hours (+1 Hours Stats)
  const incrementHoursStats = async (game: GameChoice) => {
    synth.playToggleSound(true);
    try {
      const res = await fetch('/api/stats/increment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: currentUser, game, hours: 1 })
      });
      if (res.ok) {
        const result = await res.json();
        setAppState(result.state);
        setToastMessage(`📈 Đã cộng 1 giờ chơi ${game === 'valorant' ? 'Valorant' : 'Free Fire'} thành công cho bạn!`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Dispatch regular chat message
  const handleSendMessage = async (rawMessage: string) => {
    const text = rawMessage.trim();
    if (!text) return;

    synth.playMsgSound();
    setInputMessage('');

    try {
      const res = await fetch('/api/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: currentUser, text })
      });
      if (res.ok) {
        const result = await res.json();
        setAppState(result.state);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Hard Reset App
  const clearDatabaseData = async () => {
    try {
      const res = await fetch('/api/clear', { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        setAppState(result.state);
        setToastMessage("🔄 Đã dọn sạch toàn bộ trạng thái và game hẹ của Trọng & Lâm!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Clear chat history only
  const clearChatMessagesOnly = async () => {
    try {
      const res = await fetch('/api/messages/clear', { method: 'POST' });
      if (res.ok) {
        const result = await res.json();
        setAppState(result.state);
        setToastMessage("🗑️ Đã làm sạch toàn bộ khung chat thành công!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [appState.messages]);

  const activeMyStats = appState.stats[currentUser] || { icon: 'gamepad', valoHours: 0, ffHours: 0, totalMatches: 0, statusText: '' };
  const activePartnerStats = appState.stats[currentUser === 'trong' ? 'lam' : 'trong'] || { icon: 'crown', valoHours: 0, ffHours: 0, totalMatches: 0, statusText: '' };

  const partnerKey: UserProfile = currentUser === 'trong' ? 'lam' : 'trong';
  const partnerNiceName = partnerKey === 'trong' ? 'Trọng' : 'Lâm';

  const isMyToggleOn = appState.gameToggles[currentUser];
  const isPartnerToggleOn = appState.gameToggles[partnerKey];
  const partnerUpcomingGame = appState.gameToggles[`${partnerKey}Game` as 'trongGame' | 'lamGame'] || 'valorant';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-colors relative" id="main-frame">
      
      {/* Decorative neon gradient header aura */}
      <div className="absolute top-0 left-1/4 right-1/4 h-[300px] bg-gradient-to-r from-blue-500/10 via-pink-500/10 to-purple-500/10 blur-3xl rounded-full pointer-events-none" />

      {/* Floating System Pop Toast Banner */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4" id="custom-toast">
          <div className="bg-slate-900/95 border-2 border-pink-500/40 shadow-2xl shadow-pink-500/20 backdrop-blur-xl p-4 rounded-2xl flex items-start justify-between gap-3 animate-soft-pulse">
            <div className="flex items-center gap-3">
              <div className="bg-pink-500/20 p-2 text-pink-400 rounded-xl">
                <Sparkle size={20} className="animate-spin text-pink-400" style={{ animationDuration: '3s' }} />
              </div>
              <p className="text-xs font-semibold text-slate-200 leading-relaxed">{toastMessage}</p>
            </div>
            <button 
              onClick={() => setToastMessage(null)}
              className="text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-lg border border-slate-700 transition cursor-pointer shrink-0"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Modern Top Header Nav */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30" id="header">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 via-pink-500 to-rose-500 flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Swords className="text-white animate-pulse" size={20} />
            </div>
            <div>
              <h1 className="font-display text-sm md:text-base font-extrabold tracking-tight bg-gradient-to-r from-pink-400 via-indigo-400 to-emerald-400 bg-clip-text text-transparent uppercase">
                Gamer Connect • Trọng & Lâm
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`h-2 h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-rose-500'} animate-ping`}></span>
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">
                  {isConnected ? 'Neon Cloud SQL Online' : 'Offline / Kết nối cục bộ'}
                </span>
                <span className="text-[10px] text-slate-600 font-mono">| Postgresql Link</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Audio switch button */}
            <button 
              onClick={() => setSoundEnabled(!soundEnabled)} 
              className={`p-2 rounded-lg border transition cursor-pointer text-xs flex items-center gap-1.5 ${
                soundEnabled 
                  ? 'bg-slate-900/60 border-slate-800 text-pink-400 hover:text-pink-300' 
                  : 'bg-slate-950 border-slate-900 text-slate-600'
              }`}
              title={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
              id="sound-opt-toggle"
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span className="hidden md:inline font-mono text-[10px]">{soundEnabled ? 'Bật âm' : 'Mute'}</span>
            </button>

            {/* Clear database fallback cleaner */}
            <button
              onClick={() => setShowConfirmResetDb(true)}
              className="p-2 rounded-lg border border-slate-900 bg-slate-950/60 text-slate-600 hover:text-rose-450 hover:border-rose-500/20 transition cursor-pointer text-xs flex items-center gap-1.5"
              title="Đặt lại toàn bộ dữ liệu database"
              id="data-reset-btn"
            >
              <Trash2 size={14} />
              <span className="hidden md:inline font-mono text-[10px]">Xóa DB</span>
            </button>
          </div>
        </div>
      </header>

      {/* Body Area Grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative" id="main-content">
        
        {/* Left Interactive panel (Lg: 5 columns) */}
        <div className="lg:col-span-5 flex flex-col gap-6" id="left-sidebar">
          
          {/* USER PERSONA SWITCHER & PROFILE CARD */}
          <div className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl p-5 shadow-lg relative overflow-hidden" id="identity-card">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-tr from-pink-500/5 to-indigo-550/5 blur-xl pointer-events-none" />
            
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold bg-slate-950 px-2 py-0.5 rounded border border-slate-850">
                Lựa chọn người đóng vai
              </span>
              <span className="text-[11px] text-pink-400 flex items-center gap-1">
                <Sparkle size={12} className="animate-pulse" />
                Hồ sơ lưu trên Cloud
              </span>
            </div>

            {/* Selector Option Caps */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              
              {/* Box Trọng */}
              <button 
                onClick={() => {
                  setCurrentUser('trong');
                  setEditBio(false);
                  synth.playToggleSound(true);
                  setToastMessage("👉 Bạn đang xem & đóng vai TRỌNG!");
                }}
                className={`p-3.5 rounded-xl border text-left transition duration-200 cursor-pointer ${
                  currentUser === 'trong' 
                    ? 'bg-indigo-950/30 border-indigo-500' 
                    : 'bg-slate-950/20 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
                id="tab-user-trong"
              >
                <div className="flex items-center justify-between">
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                    currentUser === 'trong' ? 'bg-indigo-500 text-slate-950 shadow-md shadow-indigo-500/20' : 'bg-slate-900'
                  }`}>
                    <DynamicIcon id={appState.stats.trong.icon} size={15} />
                  </div>
                  {currentUser === 'trong' && <Check size={14} className="text-indigo-400 font-bold" />}
                </div>
                <p className="font-display font-black text-xs text-slate-200 mt-2.5">TRỌNG</p>
                <p className="text-[9px] font-mono text-slate-500 mt-0.5">@trongha644</p>
              </button>

              {/* Box Lâm */}
              <button 
                onClick={() => {
                  setCurrentUser('lam');
                  setEditBio(false);
                  synth.playToggleSound(true);
                  setToastMessage("👉 Bạn đang xem & đóng vai LÂM!");
                }}
                className={`p-3.5 rounded-xl border text-left transition duration-200 cursor-pointer ${
                  currentUser === 'lam' 
                    ? 'bg-pink-950/30 border-pink-500' 
                    : 'bg-slate-950/20 border-slate-800 hover:border-slate-700 text-slate-400'
                }`}
                id="tab-user-lam"
              >
                <div className="flex items-center justify-between">
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                    currentUser === 'lam' ? 'bg-pink-500 text-slate-950 shadow-md shadow-pink-500/20' : 'bg-slate-900'
                  }`}>
                    <DynamicIcon id={appState.stats.lam.icon} size={15} />
                  </div>
                  {currentUser === 'lam' && <Check size={14} className="text-pink-400 font-bold" />}
                </div>
                <p className="font-display font-black text-xs text-slate-200 mt-2.5">LÂM</p>
                <p className="text-[9px] font-mono text-slate-500 mt-0.5">@lam</p>
              </button>

            </div>

            {/* PROFILE DETAILS (CUSTOM ICON & BIO STATUS TEXT) */}
            <div className="bg-slate-950/70 rounded-xl p-4 border border-slate-850" id="profile-custom-box">
              <div className="flex items-start justify-between gap-2.5 mb-3">
                <div className="flex items-center gap-3">
                  <div className={`h-11 w-11 rounded-full flex items-center justify-center border-2 ${
                    currentUser === 'trong' ? 'border-indigo-400 bg-indigo-500/10' : 'border-pink-400 bg-pink-500/10'
                  }`}>
                    <DynamicIcon id={activeMyStats.icon} size={22} className={currentUser === 'trong' ? 'text-indigo-400' : 'text-pink-400'} />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold tracking-wide uppercase">Cá nhân hóa hồ sơ</span>
                    <h4 className="font-display font-bold text-sm text-slate-200 capitalize">
                      {currentUser} • {activeMyStats.statusText ? activeMyStats.statusText.substring(0, 15) + '...' : ''}
                    </h4>
                  </div>
                </div>

                <div className="flex gap-1">
                  <button 
                    onClick={() => setShowIconGrid(!showIconGrid)}
                    className="p-1 px-2.5 rounded bg-slate-900 hover:bg-slate-800 text-[10px] border border-slate-800 text-slate-350 hover:text-white transition cursor-pointer"
                  >
                    Đổi Icon
                  </button>
                  <button 
                    onClick={() => {
                      setEditBio(!editBio);
                      setTempBioText(activeMyStats.statusText);
                    }}
                    className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition cursor-pointer"
                    title="Chỉnh sửa mô tả hồ sơ"
                  >
                    <Edit3 size={12} />
                  </button>
                </div>
              </div>

              {/* Dynamic Lucide Icon Selector Grid */}
              {showIconGrid && (
                <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800/80 mb-3" id="icon-selector-grid">
                  <p className="text-[11px] text-slate-400 mb-2 font-semibold">Chọn Biển Tượng Đại Diện từ Lucide Icons:</p>
                  <div className="grid grid-cols-5 gap-2">
                    {ICONS_LIST.map((item) => {
                      const IconComponent = item.component;
                      const isSelected = activeMyStats.icon === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            saveProfileUpdate(item.id, undefined);
                            setShowIconGrid(false);
                            setToastMessage(`✨ Đã thay đổi biểu tượng đại diện sang: [${item.label}]`);
                          }}
                          className={`h-9 w-9 rounded flex items-center justify-center border transition tooltip-anchor cursor-pointer ${
                            isSelected 
                              ? currentUser === 'trong' ? 'bg-indigo-500/20 border-indigo-400 text-indigo-400' : 'bg-pink-500/20 border-pink-400 text-pink-400'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }`}
                          title={item.label}
                        >
                          <IconComponent size={16} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick bio editor status text */}
              {editBio ? (
                <div className="flex gap-2 mb-2" id="bio-editor">
                  <input 
                    type="text" 
                    value={tempBioText} 
                    onChange={(e) => setTempBioText(e.target.value)}
                    placeholder="Nhập mô tả / trạng thái ngầu lòi..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button 
                    onClick={() => {
                      saveProfileUpdate(undefined, tempBioText);
                      setEditBio(false);
                      setToastMessage("✨ Đã cập nhật dòng mô tả trạng thái mới thành công.");
                    }}
                    className="bg-emerald-500 text-slate-950 text-xs px-2.5 py-1 rounded font-bold hover:bg-emerald-400 cursor-pointer"
                  >
                    Lưu
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic bg-slate-900/40 p-2 rounded border border-slate-850/50 flex items-center gap-2">
                  <span className="text-indigo-400">“</span>
                  <span>{activeMyStats.statusText || 'Chưa viết gì cả! Bấm chỉnh sửa hơ sơ.'}</span>
                  <span className="text-indigo-400">”</span>
                </p>
              )}

            </div>

          </div>

          {/* ACTIVE CONTROLS & APPOINTMENTS SWITCH */}
          <div className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl p-5 shadow-lg flex flex-col gap-4.5" id="appointment-box">
            
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-3">
              <div className="flex items-center gap-2">
                <Gamepad2 size={16} className="text-emerald-400 animate-bounce" />
                <h3 className="font-display font-black text-xs uppercase tracking-wider text-slate-200">HẸN CHƠI GAME NHANH</h3>
              </div>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                Chọn Game Muốn Chơi
              </span>
            </div>

            {/* Segmented Game Selection Controls (VALORANT vs FREE FIRE) */}
            <div>
              <p className="text-xs text-slate-400 mb-2 font-bold uppercase tracking-wider">Bước 1: Chọn Tên Game Muốn Chiến</p>
              <div className="grid grid-cols-2 gap-2" id="game-choice-segmented">
                
                {/* Button Valorant */}
                <button
                  type="button"
                  onClick={() => syncGameSelectionWithMyToggle('valorant')}
                  className={`py-3 px-3 rounded-xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                    selectedGame === 'valorant'
                      ? 'bg-indigo-500/10 border-indigo-500 text-slate-100 shadow-lg shadow-indigo-500/5'
                      : 'bg-slate-950/40 border-slate-800 hover:border-slate-750 text-slate-450 hover:text-slate-300'
                  }`}
                >
                  <span className="text-lg mb-1">🔫</span>
                  <span className="text-xs font-black tracking-wide font-display">VALORANT</span>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5">Tactical FPS</span>
                </button>

                {/* Button Free Fire */}
                <button
                  type="button"
                  onClick={() => syncGameSelectionWithMyToggle('freefire')}
                  className={`py-3 px-3 rounded-xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                    selectedGame === 'freefire'
                      ? 'bg-rose-500/10 border-rose-500 text-slate-100 shadow-lg shadow-rose-500/5'
                      : 'bg-slate-950/40 border-slate-800 hover:border-slate-750 text-slate-450 hover:text-slate-300'
                  }`}
                >
                  <span className="text-lg mb-1">🔥</span>
                  <span className="text-xs font-black tracking-wide font-display">FREE FIRE</span>
                  <span className="text-[9px] text-slate-500 font-mono mt-0.5">Survival Battle Royale</span>
                </button>

              </div>
            </div>

            {/* Giant Swtich for current user */}
            <div className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 flex flex-col gap-4 items-center text-center">
              <div>
                <p className="text-xs font-bold text-slate-300">Bước 2: Gạt Công Tắc Hẹn Chơi Game</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Bạn chọn hẹn trò <span className="text-pink-400 font-bold">{selectedGame === 'valorant' ? 'VALORANT 🔫' : 'FREE FIRE 🔥'}</span>
                </p>
              </div>

              {/* Slider switch built custom for extreme beauty */}
              <div className="flex items-center gap-4 mt-1">
                <span className={`text-xs font-bold transition-all ${!isMyToggleOn ? 'text-slate-400' : 'text-slate-650'}`}>CHỜ</span>
                
                <button 
                  onClick={() => postToggleToServer(!isMyToggleOn, selectedGame)}
                  className={`w-16 h-8 rounded-full p-1 transition-all duration-300 focus:outline-none cursor-pointer ${
                    isMyToggleOn 
                      ? 'bg-gradient-to-r from-emerald-550 to-emerald-400 ring-2 ring-emerald-400/30' 
                      : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                  id="toggle-appointment-btn"
                >
                  <div className={`bg-slate-950 h-6 w-6 rounded-full transition-all duration-300 flex items-center justify-center transform ${
                    isMyToggleOn ? 'translate-x-8' : 'translate-x-0'
                  }`}>
                    <Zap size={10} className={isMyToggleOn ? 'text-emerald-400' : 'text-slate-500'} />
                  </div>
                </button>

                <span className={`text-xs font-extrabold transition-all ${isMyToggleOn ? 'text-emerald-400' : 'text-slate-600'}`}>OMG SẴN SÀNG</span>
              </div>

              {isMyToggleOn && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg flex items-center gap-2 mt-0.5 animate-pulse w-full justify-center">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <p className="text-[10px] text-emerald-400 font-black uppercase tracking-wider">
                    Đã phát tín hiệu hẹn {selectedGame === 'valorant' ? 'VALO' : 'FF'} tới {partnerNiceName}!
                  </p>
                </div>
              )}
            </div>

            {/* Partner's Game status view */}
            <div className="border border-slate-800/80 bg-slate-950/20 p-3.5 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center border font-display font-extrabold text-sm ${
                    partnerKey === 'lam' ? 'bg-pink-500/10 border-pink-500/20 text-pink-400' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'
                  }`}>
                    <DynamicIcon id={activePartnerStats.icon} size={18} />
                  </div>
                  <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-950 ${isPartnerToggleOn ? 'bg-emerald-400 animate-soft-pulse' : 'bg-slate-700'}`} />
                </div>
                <div>
                  <h4 className="font-display font-bold text-xs text-slate-300">
                    Trạng thái từ {partnerNiceName}
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium mt-0.5 leading-normal">
                    {isPartnerToggleOn 
                      ? `🟢 Đã bật hẹn game ${partnerUpcomingGame === 'valorant' ? 'VALORANT' : 'FREE FIRE'}` 
                      : `🔴 Chưa sẵn sàng hẹn chơi`
                    }
                  </p>
                </div>
              </div>

              {isPartnerToggleOn && (
                <div className="bg-rose-500/20 border border-rose-500/30 p-1 px-2.5 rounded text-rose-450 text-[10px] font-extrabold uppercase animate-soft-pulse flex items-center gap-1 shrink-0">
                  <Flame size={10} className="text-rose-400" />
                  MỜI RỦ !
                </div>
              )}
            </div>

          </div>

          {/* GAMING HOURS STATISTICS BAR */}
          <div className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl p-5 shadow-lg flex flex-col gap-4" id="stats-dashboard">
            
            <div className="flex items-center justify-between border-b border-slate-850 pb-2">
              <div className="flex items-center gap-1.5">
                <Award size={15} className="text-pink-400" />
                <h4 className="font-display font-bold text-xs uppercase text-slate-200">Thống Kê Giờ Chơi & Trận Đấu</h4>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">Real-time stats</span>
            </div>

            {/* Match coordinations */}
            <div className="grid grid-cols-2 gap-3 mb-2">
              
              {/* My stats details */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900/80">
                <p className="text-[9px] uppercase font-mono tracking-wider text-slate-500">Giờ chơi của Bạn</p>
                <div className="space-y-1.5 mt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-350 flex items-center gap-1">🔫 Valo:</span>
                    <span className="text-xs font-black text-indigo-400 font-mono">{activeMyStats.valoHours}h</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-350 flex items-center gap-1">🔥 FF:</span>
                    <span className="text-xs font-black text-pink-400 font-mono">{activeMyStats.ffHours}h</span>
                  </div>
                </div>
                {/* Button to add playtime live to server */}
                <div className="flex gap-1.5 mt-3 pt-2.5 border-t border-slate-900">
                  <button 
                    onClick={() => incrementHoursStats('valorant')}
                    className="flex-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 hover:text-white text-[9px] font-bold p-1 rounded transition text-center cursor-pointer"
                  >
                    +1h Valo
                  </button>
                  <button 
                    onClick={() => incrementHoursStats('freefire')}
                    className="flex-1 bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 hover:text-white text-[9px] font-bold p-1 rounded transition text-center cursor-pointer"
                  >
                    +1h FF
                  </button>
                </div>
              </div>

              {/* Partner stats details */}
              <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-900/80">
                <p className="text-[9px] uppercase font-mono tracking-wider text-slate-500">Giờ chơi của {partnerNiceName}</p>
                <div className="space-y-1.5 mt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-350">🔫 Valo:</span>
                    <span className="text-xs font-black text-slate-300 font-mono">{activePartnerStats.valoHours}h</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-350">🔥 FF:</span>
                    <span className="text-xs font-black text-slate-300 font-mono">{activePartnerStats.ffHours}h</span>
                  </div>
                </div>
                <div className="mt-3 text-[9px] font-semibold text-slate-500 text-center uppercase tracking-wide bg-slate-950 py-1 rounded">
                  🛡️ {partnerNiceName} Đã đấu: <span className="text-slate-300 font-mono">{activePartnerStats.totalMatches} trận</span>
                </div>
              </div>

            </div>

            <div className="bg-slate-950 p-2 py-2.5 rounded-lg border border-slate-900/80 flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">Số lần Đồng Ý Hẹn Game thành công:</span>
              <span className="font-mono bg-indigo-500/20 border border-indigo-500/30 text-indigo-350 rounded p-0.5 px-2 font-extrabold flex items-center gap-1 text-xs">
                {activeMyStats.totalMatches} trận chiến hữu 🎮
              </span>
            </div>

          </div>

        </div>

        {/* Right Columns: Elegant Live Chat Box (Lg: 7 columns) */}
        <div className="lg:col-span-7 flex flex-col bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl h-[650px] relative overflow-hidden shadow-xl" id="chat-lounge">
          
          {/* Header */}
          <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-pink-500/10 p-2 text-pink-400 rounded-xl">
                <MessageSquare size={16} />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-xs tracking-wider text-slate-200 uppercase">PHÒNG CHAT CHIẾN HỮU</h3>
                <p className="text-[10px] text-slate-400 font-semibold uppercase font-mono">Trao đổi chiến thuật thời gian thực</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-semibold font-mono bg-slate-950 px-2 py-1 rounded border border-slate-850">
                Lịch sử: {appState.messages.filter(m => m.sender !== 'system').length} tin rủ
              </span>
              <button
                type="button"
                onClick={() => setShowConfirmClearChat(true)}
                className="text-[10px] font-bold text-rose-450 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                title="Dọn sạch toàn bộ lịch sử tin nhắn trong phòng chat"
                id="clear-chat-lounge-btn"
              >
                <Trash2 size={12} />
                <span>Xóa lịch sử chat</span>
              </button>
            </div>
          </div>

          {/* Messages block inside the scroll */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4" id="messages-scroll">
            
            {appState.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                <div className="h-14 w-14 bg-slate-950 rounded-full flex items-center justify-center mb-3 text-slate-600 border border-slate-850">
                  <MessageSquare size={22} className="animate-pulse" />
                </div>
                <p className="font-semibold text-slate-300 text-xs">Chưa có tin nhắn nào</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-[280px]">
                  Bắt đầu nói chuyện hoặc chọn trạng thái rủ chơi Valorant / Free fire ở bên trái!
                </p>
              </div>
            ) : (
              appState.messages.map((msg) => {
                const isSystem = msg.type === 'system';
                
                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center my-1" id={`msg-${msg.id}`}>
                      <div className="bg-slate-950/70 border border-slate-850/80 px-3.5 py-1.5 rounded-full text-[10px] text-slate-300 max-w-sm flex items-center gap-2 font-medium shadow-sm transition">
                        <Clock size={10} className="text-slate-500" />
                        <span>{msg.text}</span>
                        <span className="text-[9px] text-slate-500 font-mono">({new Date(msg.timestamp).toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'})})</span>
                      </div>
                    </div>
                  );
                }

                const isMe = msg.sender === currentUser;
                const senderName = msg.sender === 'trong' ? 'Trọng' : 'Lâm';
                const senderStats = appState.stats[msg.sender as 'trong' | 'lam'] || { icon: 'gamepad' };
                
                return (
                  <div 
                    key={msg.id} 
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} group`}
                    id={`msg-${msg.id}`}
                  >
                    
                    {/* Timestamp & Name header */}
                    <div className="flex items-center gap-1.5 mb-1 opacity-70 group-hover:opacity-100 transition-opacity">
                      
                      {!isMe && (
                        <div className="flex items-center gap-1">
                          <span className={`p-0.5 rounded bg-slate-900 border text-slate-300 ${
                            msg.sender === 'trong' ? 'border-indigo-500/30 text-indigo-400' : 'border-pink-500/30 text-pink-400'
                          }`}>
                            <DynamicIcon id={senderStats.icon} size={10} />
                          </span>
                          <span className={`text-[10px] font-black tracking-wide uppercase ${
                            msg.sender === 'trong' ? 'text-indigo-400' : 'text-pink-400'
                          }`}>
                            {senderName}
                          </span>
                        </div>
                      )}
                      
                      <span className="text-[8px] font-mono text-slate-500">
                        {new Date(msg.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date(msg.timestamp).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                      </span>

                      {isMe && (
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-black tracking-wide uppercase text-indigo-400">
                            Bạn
                          </span>
                          <span className={`p-0.5 rounded bg-slate-900 border text-slate-300 ${
                            msg.sender === 'trong' ? 'border-indigo-500/30 text-indigo-400' : 'border-pink-500/30 text-pink-400'
                          }`}>
                            <DynamicIcon id={senderStats.icon} size={10} />
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Chat log bubble */}
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[12.5px] leading-relaxed shadow-lg relative ${
                      isMe 
                        ? 'bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-750 text-white rounded-tr-none border-t border-l border-violet-500/50' 
                        : msg.sender === 'trong'
                          ? 'bg-gradient-to-r from-indigo-950 to-indigo-900 border border-indigo-850 text-slate-150 rounded-tl-none'
                          : 'bg-gradient-to-r from-pink-950 to-pink-900 border border-pink-850 text-slate-150 rounded-tl-none'
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>

                  </div>
                );
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick reply templates bar for rapid gaming scheduling */}
          <div className="px-3 py-2 border-t border-slate-800 bg-slate-950/20 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none" id="reply-templates">
            <span className="text-[10px] self-center shrink-0 uppercase font-bold text-slate-500 mr-1">Rủ nhanh:</span>
            
            <button 
              type="button" 
              onClick={() => handleSendMessage("🔫 Vào Valorant bắn rank không bạn ơi? Có room rồi nè!")}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[10px] font-bold py-1 px-2.5 rounded-lg transition active:scale-95 cursor-pointer flex items-center gap-1"
            >
              🔫 Valo Rank
            </button>
            <button 
              type="button" 
              onClick={() => handleSendMessage("🔥 Vào Free Fire làm vài ván sinh tồn leo top bo rực lửa đi!")}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[10px] font-bold py-1 px-2.5 rounded-lg transition active:scale-95 cursor-pointer flex items-center gap-1"
            >
              🔥 FF Bo Rực Lửa
            </button>
            <button 
              type="button" 
              onClick={() => handleSendMessage("🍕 Chờ tớ tí nhé, 5 phút nữa lấy nước lấy đồ ăn rồi vào chiến liền!")}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[10px] font-bold py-1 px-2.5 rounded-lg transition active:scale-95 cursor-pointer"
            >
              🍕 Chờ 5p
            </button>
            <button 
              type="button" 
              onClick={() => handleSendMessage("⭐ Hôm nay bận tí công việc, tối muộn anh em mình stream quẩy sau nha!")}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[10px] font-bold py-1 px-2.5 rounded-lg transition active:scale-95 cursor-pointer"
            >
              ⭐ Để tối khuya
            </button>
          </div>

          {/* Chat composer with user identification */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputMessage);
            }} 
            className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2"
            id="chat-input-form"
          >
            <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-[10.5px] uppercase border ${
              currentUser === 'trong' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'bg-pink-500/10 border-pink-500/30 text-pink-400'
            }`}>
              {currentUser === 'trong' ? 'Tr' : 'Lâ'}
            </div>

            <input 
              type="text" 
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={`Gửi tin rủ tới ${partnerNiceName} ...`}
              className="flex-1 bg-slate-950 hover:bg-slate-900 focus:bg-slate-900 border border-slate-800 focus:border-indigo-500/50 text-slate-100 placeholder-slate-500 text-xs rounded-xl py-2 px-3.5 focus:outline-none transition-all"
              id="message-text-input-box"
              maxLength={400}
            />

            <button 
              type="submit" 
              disabled={!inputMessage.trim()}
              className={`p-2.5 rounded-xl transition-all flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${
                currentUser === 'trong' 
                  ? 'bg-indigo-505 hover:bg-indigo-500 text-slate-950 bg-indigo-400 shadow-md shadow-indigo-500/20' 
                  : 'bg-pink-505 hover:bg-pink-500 text-slate-950 bg-pink-400 shadow-md shadow-pink-500/20'
              }`}
              title="Gửi tin nhắn"
              id="submit-message-btn"
            >
              <Send size={14} />
            </button>
          </form>

        </div>

      </main>

      {/* Footer system status */}
      <footer className="border-t border-slate-900 py-3.5 bg-slate-950 text-center text-[11px] text-slate-500" id="footer">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="font-medium">
            Thiết kế riêng biệt cho <span className="text-indigo-400">Trọng</span> &amp; <span className="text-pink-400">Lâm</span>. Kết nối trực tiếp qua Neon Serverless PostgreSQL Pooler.
          </p>
          <div className="flex items-center gap-1.5 font-mono text-slate-400">
            <Clock size={12} />
            <span>UTC: {new Date().toISOString().replace('T', ' ').substring(0, 19)}</span>
          </div>
        </div>
      </footer>

      {/* Custom Confirmation Modal: Clear Chat Messages only */}
      {showConfirmClearChat && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" id="confirm-clear-chat-modal">
          <div className="bg-slate-900 border-2 border-pink-500/35 rounded-2xl p-6 max-w-sm w-full shadow-2xl shadow-pink-500/10 animate-fade-in text-center">
            <div className="h-12 w-12 bg-pink-500/10 rounded-full flex items-center justify-center text-pink-400 mb-4 mx-auto border border-pink-500/20">
              <Trash2 size={22} className="animate-pulse" />
            </div>
            
            <h3 className="font-display font-extrabold text-sm text-slate-100 uppercase tracking-wider mb-2">
              XÓA LỊCH SỬ CHAT?
            </h3>
            
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Hành động này sẽ dọn sạch toàn bộ các tin nhắn trong phòng chat để bắt đầu một ngày mới sạch sẽ. Chỉ số giờ chơi và trạng thái hẹn game vẫn giữ nguyên.
            </p>
            
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => setShowConfirmClearChat(false)}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-[11px] text-slate-350 font-bold transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  clearChatMessagesOnly();
                  setShowConfirmClearChat(false);
                }}
                className="px-4 py-2 bg-gradient-to-r from-pink-650 to-rose-500 hover:from-pink-500 hover:to-rose-400 text-slate-950 bg-pink-400 rounded-xl text-[11px] font-black transition cursor-pointer shadow-lg shadow-pink-500/10"
              >
                Đồng ý xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal: Hard Reset DB and all statistics */}
      {showConfirmResetDb && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4" id="confirm-reset-db-modal">
          <div className="bg-slate-900 border-2 border-rose-500/35 rounded-2xl p-6 max-w-sm w-full shadow-2xl shadow-rose-500/10 animate-fade-in text-center">
            <div className="h-12 w-12 bg-rose-505/10 rounded-full flex items-center justify-center text-rose-450 mb-4 mx-auto border border-rose-500/20">
              <Trash2 size={22} className="text-rose-400 rotate-12" />
            </div>
            
            <h3 className="font-display font-extrabold text-xs text-rose-400 uppercase tracking-widest mb-2">
              ĐẶT LẠI DATABASE?
            </h3>
            
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Bạn đang chuẩn bị xóa mọi thứ! Thao tác này sẽ dọn dẹp sạch toàn bộ lịch sử chat, các trạng thái hẹn chơi, và cả TỔNG GIỜ CHƠI của Trọng & Lâm trên PostgreSQL.
            </p>
            
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => setShowConfirmResetDb(false)}
                className="px-4 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-[11px] text-slate-350 font-bold transition cursor-pointer"
              >
                Không, giữ lại
              </button>
              <button
                type="button"
                onClick={() => {
                  clearDatabaseData();
                  setShowConfirmResetDb(false);
                }}
                className="px-4 py-2 bg-gradient-to-r from-rose-600 to-red-500 text-slate-950 bg-rose-400 rounded-xl text-[11px] font-black transition cursor-pointer shadow-lg shadow-rose-500/10"
              >
                Đồng ý xóa sạch
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
