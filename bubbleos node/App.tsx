/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useCallback, useEffect, useState} from 'react';
import {LockScreen} from './components/LockScreen';
import {SettingsApp, NotesApp, CalculatorApp, PhotosApp, BrowserApp, MusicApp, CameraApp, ClockApp, MessagesApp, FilesApp, BetaApp, AppStoreApp, WeatherApp, MailApp, CalendarApp, InstallerApp, TerminalApp, MonitorApp} from './components/SystemApps';
import {MobileLayout} from './components/layouts/mobile/MobileLayout';
import {TabletLayout} from './components/layouts/tablet/TabletLayout';
import {DesktopLayout} from './components/layouts/desktop/DesktopLayout';
import {APP_DEFINITIONS_CONFIG, WALLPAPERS} from './constants';
import {AppDefinition, WindowInstance, SystemSettings} from './types';
import {getDeviceType} from './utils/device';

const generateId = () => Math.random().toString(36).substring(2, 15);

const App: React.FC = () => {
  // --- OS State ---
  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [zCounter, setZCounter] = useState<number>(100);
  
  // --- System Settings ---
  const [settings, setSettings] = useState<SystemSettings>({
      username: 'User',
      darkMode: true,
      wallpaper: WALLPAPERS[0].value,
      isLocked: true,
      navigationMode: 'gestures',
      deviceMode: 'mobile', 
      installedApps: ['settings', 'photos', 'camera', 'browser', 'messages', 'music', 'calculator', 'clock', 'notes', 'files', 'weather', 'mail', 'calendar', 'appstore', 'terminal', 'monitor'],
      taskbar: { position: 'bottom', autoHide: false, showRecent: true, size: 1, style: 'floating' },
      desktopIconPositions: {}
  });

  // Load from LocalStorage & Detect Device
  useEffect(() => {
      const savedSettings = localStorage.getItem('bubbleos_settings');
      let initialSettings = settings;

      if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          // Merge with default to ensure new fields (like taskbar) exist if loading old config
          initialSettings = { 
            ...settings, 
            ...parsed, 
            isLocked: true, 
            taskbar: { ...settings.taskbar, ...parsed.taskbar },
            desktopIconPositions: parsed.desktopIconPositions || settings.desktopIconPositions || {}
          };
      } else {
          // Auto-detect if no saved preference
          const detected = getDeviceType();
          initialSettings = { 
              ...settings, 
              deviceMode: detected,
              wallpaper: detected === 'desktop' ? WALLPAPERS[2].value : WALLPAPERS[0].value 
          };
      }
      setSettings(initialSettings);
  }, []);

  // --- Fix: Reconcile Window State on Mode Switch ---
  useEffect(() => {
      if (settings.deviceMode === 'desktop') {
          setWindows(prev => prev.map(w => ({
              ...w,
              isMaximized: false,
              x: w.x === 0 ? 100 + (Math.random() * 50) : w.x,
              y: w.y === 0 ? 80 + (Math.random() * 50) : w.y,
              width: w.width === window.innerWidth ? 900 : w.width,
              height: w.height === window.innerHeight ? 600 : w.height,
              isMinimized: false
          })));
      } else {
          setWindows(prev => prev.map(w => ({
              ...w,
              isMaximized: true,
              x: 0,
              y: 0,
              width: window.innerWidth,
              height: window.innerHeight
          })));
      }
  }, [settings.deviceMode]);

  const updateSettings = (newSettings: Partial<SystemSettings>) => {
      setSettings(prev => {
          const updated = { ...prev, ...newSettings };
          // Deep merge for taskbar if provided
          if (newSettings.taskbar) {
              updated.taskbar = { ...prev.taskbar, ...newSettings.taskbar };
          }
          
          localStorage.setItem('bubbleos_settings', JSON.stringify({ 
              username: updated.username,
              darkMode: updated.darkMode, 
              wallpaper: updated.wallpaper,
              navigationMode: updated.navigationMode,
              deviceMode: updated.deviceMode,
              installedApps: updated.installedApps,
              taskbar: updated.taskbar,
              desktopIconPositions: updated.desktopIconPositions
          }));
          return updated;
      });
  };

  const installApp = (appId: string) => {
      if (!settings.installedApps.includes(appId)) {
          updateSettings({ installedApps: [...settings.installedApps, appId] });
          const app = APP_DEFINITIONS_CONFIG.find(a => a.id === appId);
          if (app) openApp(app);
      } else {
          const app = APP_DEFINITIONS_CONFIG.find(a => a.id === appId);
          if (app) openApp(app);
      }
  };

  const uninstallApp = (appId: string) => {
      const newInstalled = settings.installedApps.filter(id => id !== appId);
      updateSettings({ installedApps: newInstalled });
  };


  // --- Window Manager ---

  const focusWindow = useCallback((windowId: string) => {
    setWindows((prev) => {
      const nextZ = zCounter + 1;
      setZCounter(nextZ);
      setActiveWindowId(windowId);
      return prev.map(w => w.id === windowId ? { ...w, zIndex: nextZ, isMinimized: false } : w);
    });
  }, [zCounter]);

  const openApp = useCallback((app: AppDefinition) => {
    const existing = windows.find(w => w.appId === app.id);
    if (existing) {
        focusWindow(existing.id);
        return;
    }

    const newWindowId = generateId();
    const isMobileMode = settings.deviceMode !== 'desktop';
    
    const dWidth = app.defaultWidth || 900;
    const dHeight = app.defaultHeight || 650;
    const dX = 100 + (windows.length * 30) % 200;
    const dY = 80 + (windows.length * 30) % 200;

    const newWindow: WindowInstance = {
      id: newWindowId,
      appId: app.id,
      processId: generateId(),
      title: app.name,
      x: isMobileMode ? 0 : dX, 
      y: isMobileMode ? 0 : dY, 
      width: isMobileMode ? window.innerWidth : dWidth, 
      height: isMobileMode ? window.innerHeight : dHeight,
      zIndex: zCounter + 1,
      isMinimized: false,
      isMaximized: isMobileMode,
    };

    setZCounter(prev => prev + 1);
    setWindows(prev => [...prev, newWindow]);
    setActiveWindowId(newWindowId);
  }, [windows, zCounter, settings.deviceMode]);

  const closeWindow = useCallback((windowId: string) => {
    setWindows(prev => prev.filter(w => w.id !== windowId));
    if (activeWindowId === windowId) setActiveWindowId(null);
  }, [activeWindowId]);

  const minimizeWindow = useCallback((windowId: string) => {
      setWindows(prev => prev.map(w => w.id === windowId ? { ...w, isMinimized: true } : w));
      if (activeWindowId === windowId) setActiveWindowId(null);
  }, [activeWindowId]);

  const updateWindowRect = (rect: Partial<WindowInstance>) => {
     setWindows(prev => prev.map(w => w.id === activeWindowId ? { ...w, ...rect } : w));
  };


  // --- Render ---
  const renderAppContent = (appId: string) => {
      switch (appId) {
          case 'appstore': return <AppStoreApp darkMode={settings.darkMode} installedApps={settings.installedApps} onInstallApp={installApp} />;
          case 'settings': return <SettingsApp settings={settings} onUpdateSettings={updateSettings} />;
          case 'beta': return <BetaApp settings={settings} onUpdateSettings={updateSettings} />;
          case 'browser': return <BrowserApp darkMode={settings.darkMode} />;
          case 'notes': return <NotesApp darkMode={settings.darkMode} />;
          case 'calculator': return <CalculatorApp darkMode={settings.darkMode} />;
          case 'photos': return <PhotosApp darkMode={settings.darkMode} />;
          case 'music': return <MusicApp darkMode={settings.darkMode} />;
          case 'camera': return <CameraApp />;
          case 'clock': return <ClockApp darkMode={settings.darkMode} />;
          case 'messages': return <MessagesApp darkMode={settings.darkMode} />;
          case 'files': return <FilesApp darkMode={settings.darkMode} />;
          case 'weather': return <WeatherApp darkMode={settings.darkMode} />;
          case 'mail': return <MailApp darkMode={settings.darkMode} />;
          case 'calendar': return <CalendarApp darkMode={settings.darkMode} />;
          case 'installer': return <InstallerApp />;
          case 'terminal': return <TerminalApp darkMode={settings.darkMode} />;
          case 'monitor': return <MonitorApp darkMode={settings.darkMode} />;
          default: return <div className="flex items-center justify-center h-full text-xl opacity-50">App Under Construction</div>;
      }
  };

  const installedAppDefs = settings.installedApps
      .map(id => APP_DEFINITIONS_CONFIG.find(a => a.id === id))
      .filter(Boolean) as AppDefinition[];
    
  const renderLayout = () => {
      const commonProps = {
          windows,
          activeWindowId,
          settings,
          appDefinitions: installedAppDefs,
          onFocusWindow: focusWindow,
          onCloseWindow: closeWindow,
          onMinimizeWindow: minimizeWindow,
          onOpenApp: openApp,
          onUninstallApp: uninstallApp,
          onUpdateSettings: updateSettings,
          renderAppContent: renderAppContent,
          onUpdateWindowRect: updateWindowRect,
          setZCounter: setZCounter
      };

      if (settings.deviceMode === 'desktop') {
          return <DesktopLayout {...commonProps} />;
      } else if (settings.deviceMode === 'tablet') {
          return <TabletLayout {...commonProps} />;
      } else {
          return <MobileLayout {...commonProps} />;
      }
  };

  return (
    <div className="w-full h-[100dvh] bg-black font-sans text-white overflow-hidden">
        {settings.isLocked ? (
            <LockScreen 
                onUnlock={() => updateSettings({ isLocked: false })} 
                wallpaper={settings.wallpaper} 
                mode={settings.deviceMode} 
            />
        ) : (
            renderLayout()
        )}
    </div>
  );
};

export default App;