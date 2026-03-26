/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Play, Pause, RefreshCw, Folder, File, Send, MoreHorizontal, Globe, Camera, Clock, Wifi, Bluetooth, Battery, Cpu, MemoryStick, HardDrive, Monitor, Zap, AlertTriangle, FlaskConical, Smartphone, Laptop, ArrowLeft, ChevronRight, Sun, Cloud, CloudSun, CloudRain, Wind, Calendar, Mail, Star, Archive, Trash, Inbox, User, Flag, Timer, LayoutPanelLeft, SkipBack, SkipForward, Music, Home, Disc, Library, Mic2, Maximize2, X, Video } from 'lucide-react';
import { SystemSettings, TaskbarSettings } from '../types';
import { WALLPAPERS } from '../constants';
import { fileSystem } from '../services/fileSystemService';

// Re-export extracted apps
export { AppStoreApp } from './apps/AppStoreApp';
export { BrowserApp } from './apps/BrowserApp';
export { SettingsApp } from './apps/SettingsApp';
export { MessagesApp } from './apps/MessagesApp';
export { InstallerApp } from './apps/InstallerApp';

// --- HELPER: App Wrapper ---
const AppLayout: React.FC<{
    children: React.ReactNode; 
    darkMode: boolean; 
    title?: string;
    onBack?: () => void;
    headerRight?: React.ReactNode;
    bgClass?: string;
}> = ({children, darkMode, title, onBack, headerRight, bgClass}) => {
    const startX = useRef(0);

    const handleTouchStart = (e: React.TouchEvent) => {
        startX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        const endX = e.changedTouches[0].clientX;
        const diff = endX - startX.current;
        if (onBack && diff > 50 && startX.current < 50) {
            onBack();
        }
    };

    const baseClasses = bgClass 
        ? `${bgClass} ${darkMode ? 'text-white' : 'text-black'}` 
        : (darkMode ? 'bg-black text-white' : 'bg-[#f2f2f7] text-black');

    return (
        <div 
            className={`h-full flex flex-col ${baseClasses}`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={(e) => e.stopPropagation()} 
        >
            {(title || onBack) && (
                <div className={`h-[50px] flex items-center justify-between px-4 z-10 ${darkMode ? 'bg-black/80 border-white/10' : 'bg-white/80 border-gray-200'} backdrop-blur-md sticky top-0 border-b transition-colors flex-shrink-0 select-none`}>
                    <div className="flex items-center gap-1 text-blue-500 cursor-pointer">
                        {onBack && <button onClick={onBack} className="flex items-center active:opacity-50"><ArrowLeft size={24} /><span className="text-[17px] font-medium leading-none mb-[2px]">Back</span></button>}
                    </div>
                    {title && <span className="font-semibold text-[17px] absolute left-1/2 -translate-x-1/2 truncate max-w-[50%]">{title}</span>}
                    <div className="min-w-[40px] flex justify-end">{headerRight}</div>
                </div>
            )}
            {children}
        </div>
    );
};

// --- BETA APP (Device Switcher) ---
export const BetaApp: React.FC<{settings: SystemSettings, onUpdateSettings: (s: Partial<SystemSettings>) => void}> = ({settings, onUpdateSettings}) => {
    return (
        <AppLayout darkMode={settings.darkMode} title="Beta Channel" bgClass="bg-[#0D0D12]">
             <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Hero Section */}
                <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden border border-white/10">
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-2">
                             <div className="bg-white/20 p-2 rounded-lg backdrop-blur-md"><FlaskConical size={20} /></div>
                             <span className="font-bold text-indigo-200 uppercase tracking-wider text-xs">Developer Preview</span>
                        </div>
                        <h1 className="text-3xl font-bold mb-2">BubbleOS Beta 2.0</h1>
                        <p className="text-indigo-200 mb-6 max-w-[80%]">Experience the next generation of adaptive computing. Switch form factors instantly.</p>
                        
                        <div className="flex gap-4">
                            <button 
                                onClick={() => onUpdateSettings({ deviceMode: 'mobile' })}
                                className={`flex-1 p-4 rounded-xl flex flex-col items-center gap-2 transition-all border ${settings.deviceMode === 'mobile' ? 'bg-white text-indigo-900 border-white shadow-lg scale-105' : 'bg-black/30 text-white border-white/10 hover:bg-black/40'}`}
                            >
                                <Smartphone size={32} />
                                <span className="font-semibold">Phone Mode</span>
                            </button>
                            <button 
                                onClick={() => onUpdateSettings({ deviceMode: 'desktop' })}
                                className={`flex-1 p-4 rounded-xl flex flex-col items-center gap-2 transition-all border ${settings.deviceMode === 'desktop' ? 'bg-white text-indigo-900 border-white shadow-lg scale-105' : 'bg-black/30 text-white border-white/10 hover:bg-black/40'}`}
                            >
                                <Laptop size={32} />
                                <span className="font-semibold">PC Mode</span>
                            </button>
                        </div>
                    </div>
                </div>
             </div>
        </AppLayout>
    );
};

// --- MUSIC APP (Using iTunes Search API) ---
interface Song {
    id: string;
    title: string;
    artist: string;
    cover: string;
    previewUrl: string;
}

export const MusicApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const [songs, setSongs] = useState<Song[]>([]);
    const [currentSong, setCurrentSong] = useState<Song | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const audioRef = useRef<HTMLAudioElement>(null);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        // Fetch Top Songs from iTunes (Public API)
        const fetchMusic = async () => {
            try {
                const res = await fetch('https://itunes.apple.com/us/rss/topsongs/limit=20/json');
                const data = await res.json();
                const formatted: Song[] = data.feed.entry.map((entry: any) => ({
                    id: entry.id.attributes['im:id'],
                    title: entry['im:name'].label,
                    artist: entry['im:artist'].label,
                    cover: entry['im:image'][2].label, // High res image
                    previewUrl: entry.link[1].attributes.href
                }));
                setSongs(formatted);
                if (formatted.length > 0) setCurrentSong(formatted[0]);
            } catch (e) {
                console.error("Music fetch failed", e);
            } finally {
                setIsLoading(false);
            }
        };
        fetchMusic();
    }, []);

    useEffect(() => {
        if (isPlaying && audioRef.current) {
            audioRef.current.play().catch(e => console.error(e));
        } else if (!isPlaying && audioRef.current) {
            audioRef.current.pause();
        }
    }, [isPlaying, currentSong]);

    const playSong = (song: Song) => {
        if (currentSong?.id === song.id) {
            setIsPlaying(!isPlaying);
        } else {
            setCurrentSong(song);
            setIsPlaying(true);
        }
    };

    const handleTimeUpdate = () => {
        if(audioRef.current) {
            const pct = (audioRef.current.currentTime / audioRef.current.duration) * 100;
            setProgress(pct || 0);
        }
    };

    const SidebarItem = ({icon, label, active}: any) => (
        <div className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer ${active ? 'bg-white/10 text-white font-medium' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
            {icon}
            <span className="text-sm">{label}</span>
        </div>
    );

    return (
        <div className={`h-full flex ${darkMode ? 'bg-[#191919] text-white' : 'bg-white text-black'}`}>
            {/* Audio Element */}
            <audio 
                ref={audioRef} 
                src={currentSong?.previewUrl} 
                onTimeUpdate={handleTimeUpdate} 
                onEnded={() => setIsPlaying(false)} 
            />

            {/* Sidebar */}
            <div className={`w-60 flex flex-col p-4 gap-1 border-r ${darkMode ? 'border-white/5 bg-black' : 'border-gray-200 bg-gray-50'}`}>
                <div className="px-3 mb-6 flex items-center gap-2 text-xl font-bold text-red-500">
                    <Music fill="currentColor" /> Bubble Music
                </div>
                
                <div className="text-xs font-bold text-gray-500 px-3 mb-2 uppercase">Discover</div>
                <SidebarItem icon={<Home size={18}/>} label="Listen Now" active />
                <SidebarItem icon={<Globe size={18}/>} label="Browse" />
                <SidebarItem icon={<Mic2 size={18}/>} label="Radio" />

                <div className="text-xs font-bold text-gray-500 px-3 mb-2 mt-6 uppercase">Library</div>
                <SidebarItem icon={<Clock size={18}/>} label="Recently Added" />
                <SidebarItem icon={<Disc size={18}/>} label="Albums" />
                <SidebarItem icon={<User size={18}/>} label="Artists" />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                 <div className="flex-1 overflow-y-auto p-8">
                     <h2 className="text-3xl font-bold mb-6">Top Charts</h2>
                     
                     {isLoading ? (
                         <div className="text-center p-10 text-gray-500">Loading charts...</div>
                     ) : (
                         <div className="grid grid-cols-4 gap-6">
                             {songs.map((song) => (
                                 <div key={song.id} className="group cursor-pointer" onClick={() => playSong(song)}>
                                     <div className="aspect-square bg-gray-800 rounded-lg mb-3 overflow-hidden relative shadow-lg">
                                         <img src={song.cover} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                                         <div className={`absolute inset-0 bg-black/40 transition-opacity flex items-center justify-center ${currentSong?.id === song.id && isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                                             {currentSong?.id === song.id && isPlaying ? <Pause fill="white" size={48} className="drop-shadow-lg" /> : <Play fill="white" size={48} className="drop-shadow-lg" />}
                                         </div>
                                     </div>
                                     <h3 className="font-semibold truncate text-sm">{song.title}</h3>
                                     <p className="text-xs text-gray-500 truncate">{song.artist}</p>
                                 </div>
                             ))}
                         </div>
                     )}
                 </div>

                 {/* Player Bar */}
                 {currentSong && (
                     <div className={`h-24 border-t flex items-center px-4 gap-4 ${darkMode ? 'border-white/10 bg-[#1c1c1e]' : 'border-gray-200 bg-gray-100'}`}>
                         <div className="w-16 h-16 bg-gray-800 rounded-md overflow-hidden shadow-md">
                             <img src={currentSong.cover} className="w-full h-full object-cover" />
                         </div>
                         <div className="min-w-0 w-48">
                             <div className="font-semibold truncate">{currentSong.title}</div>
                             <div className="text-sm text-gray-500 truncate">{currentSong.artist}</div>
                         </div>
                         
                         {/* Controls */}
                         <div className="flex-1 flex flex-col items-center max-w-xl mx-auto">
                             <div className="flex items-center gap-6 mb-2">
                                 <SkipBack size={24} className="text-gray-400 hover:text-white cursor-pointer" />
                                 <button onClick={() => setIsPlaying(!isPlaying)} className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform">
                                     {isPlaying ? <Pause fill="black" size={20} /> : <Play fill="black" size={20} className="ml-1"/>}
                                 </button>
                                 <SkipForward size={24} className="text-gray-400 hover:text-white cursor-pointer" />
                             </div>
                             <div className="w-full flex items-center gap-2 text-xs font-mono text-gray-400">
                                 <span>0:00</span>
                                 <div className="flex-1 h-1 bg-gray-600 rounded-full overflow-hidden">
                                     <div className="h-full bg-white rounded-full transition-all duration-300 ease-linear" style={{width: `${progress}%`}}></div>
                                 </div>
                                 <span>0:30</span>
                             </div>
                         </div>
                         
                         <div className="w-48 flex justify-end gap-3 text-gray-400">
                             <Mic2 size={20} />
                             <Maximize2 size={20} />
                         </div>
                     </div>
                 )}
            </div>
        </div>
    );
};

// --- CAMERA APP ---
export const CameraApp: React.FC = () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error("Camera access denied", err);
                setError("Camera access denied or unavailable.");
            }
        };
        startCamera();
        return () => {
             // Cleanup stream
             if (videoRef.current && videoRef.current.srcObject) {
                 const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
                 tracks.forEach(track => track.stop());
             }
        }
    }, []);

    return (
        <div className="h-full bg-black flex flex-col items-center justify-center text-white relative overflow-hidden">
            {error ? (
                <div className="text-center p-4 text-red-400">{error}</div>
            ) : (
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            )}
            <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-8 items-center">
                 <div className="w-12 h-12 rounded-full bg-gray-800/50 flex items-center justify-center"><Video size={24}/></div>
                 <button className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center hover:scale-105 transition-transform"><div className="w-12 h-12 bg-white rounded-full"></div></button>
                 <div className="w-12 h-12 rounded-full bg-gray-800/50 flex items-center justify-center"><RefreshCw size={24}/></div>
            </div>
        </div>
    );
};

// ... (Other apps preserved)


// --- WEATHER APP ---
export const WeatherApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    return (
        <AppLayout darkMode={darkMode} bgClass="bg-gradient-to-b from-[#2e86de] to-[#54a0ff]">
            <div className="flex-1 flex flex-col items-center pt-12 text-white p-6 overflow-y-auto">
                <h2 className="text-3xl font-light">San Francisco</h2>
                <div className="text-7xl font-thin mt-2 flex items-start ml-4">72<span className="text-4xl mt-2">°</span></div>
                <div className="text-lg font-medium opacity-90">Mostly Clear</div>
                <div className="flex gap-4 mt-2 font-medium"><span className="opacity-80">H:78°</span><span className="opacity-80">L:62°</span></div>

                {/* Forecast */}
                <div className="w-full mt-10 bg-white/20 backdrop-blur-md rounded-2xl p-4">
                     <div className="text-xs font-semibold uppercase opacity-70 mb-4 flex items-center gap-1"><Calendar size={12}/> 5-Day Forecast</div>
                     <div className="space-y-4">
                         {[
                             {day: 'Today', icon: <Sun size={20} className="text-yellow-300"/>, min: 62, max: 78},
                             {day: 'Tue', icon: <CloudSun size={20} className="text-white"/>, min: 60, max: 75},
                             {day: 'Wed', icon: <Cloud size={20} className="text-gray-300"/>, min: 58, max: 70},
                             {day: 'Thu', icon: <CloudRain size={20} className="text-blue-300"/>, min: 55, max: 68},
                             {day: 'Fri', icon: <Sun size={20} className="text-yellow-300"/>, min: 63, max: 79},
                         ].map((d, i) => (
                             <div key={i} className="flex items-center justify-between font-medium">
                                 <div className="w-12">{d.day}</div>
                                 <div>{d.icon}</div>
                                 <div className="flex items-center gap-2 opacity-90 text-sm">
                                     <span className="opacity-60">{d.min}°</span>
                                     <div className="w-20 h-1 bg-white/30 rounded-full relative">
                                         <div className="absolute top-0 bottom-0 bg-yellow-400 rounded-full" style={{left: '20%', right: '20%'}}></div>
                                     </div>
                                     <span>{d.max}°</span>
                                 </div>
                             </div>
                         ))}
                     </div>
                </div>
            </div>
        </AppLayout>
    );
};

// --- MAIL APP ---
export const MailApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const mails = [
        {id: 1, sender: 'Apple', subject: 'Your receipt from Apple.', body: 'Thank you for your purchase of...', time: '10:42 AM', unread: true},
        {id: 2, sender: 'Twitter', subject: 'New login to your account', body: 'We noticed a login from a new device...', time: 'Yesterday', unread: false},
    ];

    return (
        <AppLayout darkMode={darkMode} title="Inbox">
             <div className="flex-1 overflow-y-auto">
                 {mails.map(mail => (
                     <div key={mail.id} className={`px-4 py-3 border-b ${darkMode ? 'border-white/10' : 'border-gray-200'} active:bg-gray-500/10 transition-colors`}>
                         <div className="flex justify-between items-start mb-1">
                             <span className={`font-bold text-base ${mail.unread ? 'text-blue-500' : ''}`}>{mail.sender}</span>
                             <span className="text-gray-500 text-xs">{mail.time}</span>
                         </div>
                         <div className="font-medium text-sm truncate">{mail.subject}</div>
                     </div>
                 ))}
             </div>
        </AppLayout>
    );
};

// --- CALENDAR APP ---
export const CalendarApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const currentDate = new Date().getDate();
    return (
        <AppLayout darkMode={darkMode} title="Calendar" headerRight={<Plus className="text-red-500"/>}>
            <div className="flex-1 overflow-y-auto p-4">
                 <div className="text-3xl font-bold mb-4 text-red-500">{new Date().toLocaleDateString([], {month: 'long', year: 'numeric'})}</div>
                 <div className="grid grid-cols-7 gap-y-4 mb-4">
                     {days.map(d => <div key={d} className="text-center text-xs font-semibold text-gray-500">{d}</div>)}
                     {[...Array(30)].map((_, i) => (
                         <div key={i} className="flex justify-center"><div className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium ${(i+1) === currentDate ? 'bg-red-500 text-white' : ''}`}>{i+1}</div></div>
                     ))}
                 </div>
            </div>
        </AppLayout>
    );
}

// --- CLOCK APP ---
export const ClockApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    return (
        <AppLayout darkMode={darkMode} bgClass="bg-black text-white">
            <div className="flex-1 flex flex-col items-center justify-center relative">
                <h1 className="text-2xl font-medium absolute top-4">World Clock</h1>
                <div className="text-7xl font-light tabular-nums">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
            </div>
        </AppLayout>
    )
}

// --- CALCULATOR APP ---
export const CalculatorApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
  const [display, setDisplay] = useState('0');
  const [prev, setPrev] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);

  const calculate = (a: number, b: number, operator: string) => {
    switch (operator) {
      case '+': return a + b;
      case '-': return a - b;
      case '×': return a * b;
      case '÷': return a / b;
      default: return b;
    }
  };

  const handleBtn = (btn: string) => {
    if (['+', '-', '×', '÷'].includes(btn)) {
      setPrev(parseFloat(display));
      setOp(btn);
      setDisplay('0');
    } else if (btn === '=') {
      if (prev !== null && op) {
        setDisplay(calculate(prev, parseFloat(display), op).toString());
        setPrev(null);
        setOp(null);
      }
    } else if (btn === 'AC') {
      setDisplay('0');
      setPrev(null);
      setOp(null);
    } else if (btn === '+/-') {
      setDisplay((parseFloat(display) * -1).toString());
    } else if (btn === '%') {
      setDisplay((parseFloat(display) / 100).toString());
    } else {
      setDisplay(display === '0' ? btn : display + btn);
    }
  };

  // Helper to adjust font size based on length
  const getFontSize = () => {
      const len = display.length;
      if (len > 12) return 'text-3xl';
      if (len > 8) return 'text-5xl';
      return 'text-7xl';
  }

  return (
    <div className="h-full bg-black flex flex-col p-4 pb-12">
        <div className={`flex-1 flex items-end justify-end text-white font-light text-right mb-4 px-2 truncate tracking-tight transition-all ${getFontSize()}`}>
            {display}
        </div>
        <div className="flex-1 grid grid-cols-4 gap-3">
            {['AC','+/-','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.','='].map(btn => (
                <button 
                    key={btn} 
                    onClick={() => handleBtn(btn)} 
                    className={`
                        rounded-full font-medium text-2xl transition-colors active:opacity-70 flex items-center justify-center
                        ${['÷','×','-','+','='].includes(btn) ? 'bg-orange-400 text-white' : ['AC','+/-','%'].includes(btn) ? 'bg-gray-300 text-black' : 'bg-gray-800 text-white'} 
                        ${btn === '0' ? 'col-span-2 aspect-[2/1] rounded-[4rem]' : 'aspect-square'}
                    `}
                >
                    {btn}
                </button>
            ))}
        </div>
    </div>
  );
};

// --- FILES APP ---
export const FilesApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const [currentFolder, setCurrentFolder] = useState(fileSystem.getRoot());
    const [selectedFile, setSelectedFile] = useState<any>(null);
    const [showNewModal, setShowNewModal] = useState<'file' | 'folder' | null>(null);
    const [newItemName, setNewItemName] = useState('');

    const handleCreate = () => {
        if (newItemName.trim()) {
            fileSystem.createEntry(newItemName.trim(), showNewModal!, currentFolder.id, showNewModal === 'file' ? 'Empty file content' : undefined);
            setCurrentFolder({ ...currentFolder }); // trigger re-render
        }
        setShowNewModal(null);
        setNewItemName('');
    };

    if (selectedFile) {
        return (
            <AppLayout darkMode={darkMode} title={selectedFile.name} onBack={() => setSelectedFile(null)}>
                <div className="p-4 h-full flex flex-col">
                    <textarea 
                        className={`flex-1 w-full p-4 rounded-lg outline-none resize-none ${darkMode ? 'bg-gray-800 text-white' : 'bg-gray-100 text-black'}`}
                        defaultValue={selectedFile.content}
                        onChange={(e) => {
                            selectedFile.content = e.target.value;
                        }}
                    />
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout 
            darkMode={darkMode} 
            title={currentFolder.name} 
            onBack={currentFolder.id !== 'root' ? () => setCurrentFolder(fileSystem.findEntry(currentFolder.parentId || 'root') || fileSystem.getRoot()) : undefined}
            headerRight={
                <div className="flex gap-2">
                    <button onClick={() => setShowNewModal('file')} className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded"><File size={18} /></button>
                    <button onClick={() => setShowNewModal('folder')} className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded"><Folder size={18} /></button>
                </div>
            }
        >
            <div className="p-4 grid grid-cols-4 gap-4">
                {currentFolder.children?.map(entry => (
                    <div 
                        key={entry.id} 
                        className="flex flex-col items-center gap-2 p-2 cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 rounded-lg"
                        onClick={() => {
                            if (entry.type === 'folder') {
                                setCurrentFolder(entry);
                            } else {
                                setSelectedFile(entry);
                            }
                        }}
                    >
                        {entry.type === 'folder' ? <Folder size={60} className="text-blue-500 fill-current" /> : <File size={60} className="text-gray-500" />}
                        <span className="text-sm truncate w-full text-center">{entry.name}</span>
                    </div>
                ))}
            </div>

            {showNewModal && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className={`p-6 rounded-xl shadow-xl w-80 ${darkMode ? 'bg-gray-800 text-white' : 'bg-white text-black'}`}>
                        <h3 className="text-lg font-bold mb-4">New {showNewModal === 'folder' ? 'Folder' : 'File'}</h3>
                        <input 
                            autoFocus
                            value={newItemName}
                            onChange={e => setNewItemName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleCreate()}
                            className={`w-full p-2 mb-4 rounded border outline-none ${darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-300'}`}
                            placeholder="Name"
                        />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setShowNewModal(null)} className="px-4 py-2 rounded hover:bg-black/5 dark:hover:bg-white/10">Cancel</button>
                            <button onClick={handleCreate} className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">Create</button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
};


// --- PHOTOS APP ---
export const PhotosApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  return (
    <AppLayout darkMode={darkMode} bgClass={darkMode ? 'bg-black' : 'bg-white'}>
        <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-3 gap-0.5">
                {Array.from({length: 24}).map((_, i) => (
                    <div 
                        key={i} 
                        className="aspect-square bg-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setSelectedPhoto(`https://picsum.photos/800/800?random=${i}`)}
                    >
                        <img src={`https://picsum.photos/400/400?random=${i}`} className="w-full h-full object-cover"/>
                    </div>
                ))}
            </div>
        </div>

        {selectedPhoto && (
            <div className="absolute inset-0 z-50 bg-black flex items-center justify-center animate-[fadeIn_0.2s]" onClick={() => setSelectedPhoto(null)}>
                <img src={selectedPhoto} className="max-w-full max-h-full object-contain" />
                <button className="absolute top-4 right-4 bg-gray-800/50 text-white rounded-full p-2" onClick={() => setSelectedPhoto(null)}>
                    <X size={20} />
                </button>
            </div>
        )}
    </AppLayout>
  );
};

// --- NOTES APP ---
export const NotesApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const [note, setNote] = useState(() => localStorage.getItem('bubbleos_notes') || '');
    
    useEffect(() => {
        localStorage.setItem('bubbleos_notes', note);
    }, [note]);

    return (
        <AppLayout darkMode={darkMode} title="Notes">
             <div className="flex-1 flex flex-col">
                 <div className="p-4 text-gray-400 text-xs text-center">{new Date().toLocaleString()}</div>
                 <textarea 
                    className={`flex-1 w-full p-6 bg-transparent outline-none resize-none text-lg leading-relaxed ${darkMode ? 'text-white' : 'text-black'}`}
                    placeholder="Type your notes here..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    autoFocus
                 />
             </div>
        </AppLayout>
    );
};

// --- TERMINAL APP ---
export const TerminalApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const [history, setHistory] = useState<{cmd: string, out: string}[]>([
        {cmd: '', out: 'BubbleOS v2.0.0 (tty1)\nType "help" for a list of commands.'}
    ]);
    const [input, setInput] = useState('');
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history]);

    const handleCommand = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            const cmd = input.trim();
            let out = '';
            switch (cmd.toLowerCase()) {
                case 'help': out = 'Available commands: help, clear, date, whoami, echo [text], ls, uname'; break;
                case 'clear': setHistory([]); setInput(''); return;
                case 'date': out = new Date().toString(); break;
                case 'whoami': out = 'bubble_user'; break;
                case 'ls': out = 'Desktop\nDocuments\nDownloads\nMusic\nPictures\nVideos'; break;
                case 'uname': out = 'BubbleOS Kernel 2.0.0'; break;
                case '': out = ''; break;
                default: 
                    if (cmd.startsWith('echo ')) {
                        out = cmd.substring(5);
                    } else {
                        out = `Command not found: ${cmd}`; 
                    }
                    break;
            }
            setHistory(prev => [...prev, {cmd, out}]);
            setInput('');
        }
    };

    return (
        <div className="h-full bg-[#1e1e1e] text-[#d4d4d4] font-mono p-4 flex flex-col overflow-hidden text-sm">
            <div className="flex-1 overflow-y-auto whitespace-pre-wrap flex flex-col gap-1">
                {history.map((h, i) => (
                    <div key={i}>
                        {h.cmd && <div className="text-green-400">user@bubbleos:~$ <span className="text-white">{h.cmd}</span></div>}
                        {h.out && <div className="text-gray-300">{h.out}</div>}
                    </div>
                ))}
                <div className="flex items-center text-green-400 mt-1">
                    <span>user@bubbleos:~$ </span>
                    <input 
                        type="text" 
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleCommand}
                        className="flex-1 bg-transparent outline-none text-white ml-2 caret-white"
                        autoFocus
                    />
                </div>
                <div ref={bottomRef} />
            </div>
        </div>
    );
};

// --- MONITOR APP ---
export const MonitorApp: React.FC<{darkMode: boolean}> = ({ darkMode }) => {
    const [cpu, setCpu] = useState(0);
    const [ram, setRam] = useState(0);
    const [net, setNet] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCpu(Math.floor(Math.random() * 30) + 10); // 10-40%
            setRam(Math.floor(Math.random() * 10) + 40); // 40-50%
            setNet(Math.floor(Math.random() * 100)); // 0-100 KB/s
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    const Metric = ({icon, label, value, unit, color}: any) => (
        <div className={`p-4 rounded-xl border ${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
                <span className="font-semibold">{label}</span>
            </div>
            <div className="text-3xl font-light">{value}<span className="text-sm ml-1 opacity-50">{unit}</span></div>
            <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full mt-3 overflow-hidden">
                <div className={`h-full ${color.replace('bg-', 'bg-').replace('/20', '')}`} style={{width: `${typeof value === 'number' ? value : 50}%`}} />
            </div>
        </div>
    );

    return (
        <AppLayout darkMode={darkMode} title="Activity Monitor">
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto">
                <Metric icon={<Cpu size={20} className="text-blue-500"/>} label="CPU Usage" value={cpu} unit="%" color="bg-blue-500/20" />
                <Metric icon={<MemoryStick size={20} className="text-purple-500"/>} label="Memory" value={ram} unit="%" color="bg-purple-500/20" />
                <Metric icon={<HardDrive size={20} className="text-green-500"/>} label="Storage" value={64} unit="% (128GB/200GB)" color="bg-green-500/20" />
                <Metric icon={<Wifi size={20} className="text-orange-500"/>} label="Network" value={net} unit="KB/s" color="bg-orange-500/20" />
            </div>
        </AppLayout>
    );
};
