/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */

export interface AppDefinition {
  id: string;
  name: string;
  icon: string; // Emoji
  lucideIcon: string; // Lucide React Icon Name
  color: string;
  defaultWidth?: number;
  defaultHeight?: number;
  category?: string;
  description?: string;
  isDefault?: boolean; // If false, must be installed via App Store
}

export interface TaskbarSettings {
    position: 'bottom' | 'top' | 'left' | 'right';
    autoHide: boolean;
    showRecent: boolean;
    size: number; // Scale factor 0.8 - 1.2
    style: 'floating' | 'grounded'; // Mac vs Windows style
}

export interface SystemSettings {
  username: string;
  darkMode: boolean;
  wallpaper: string;
  isLocked: boolean;
  navigationMode: 'gestures' | 'dock';
  deviceMode: 'mobile' | 'tablet' | 'desktop';
  installedApps: string[];
  taskbar: TaskbarSettings;
  desktopIconPositions: Record<string, {x: number, y: number}>; // Store icon coordinates
}

export interface WindowInstance {
  id: string;
  appId: string;
  processId: string;
  title: string;
  
  // Geometry
  x: number;
  y: number;
  width: number;
  height: number;
  
  // State
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  snapState?: 'left' | 'right' | 'none'; // For Aero snap
  
  // Browser State
  tabs?: {id: string, title: string, url: string}[];
  activeTabId?: string;
}

export interface InteractionData {
  id: string;
  type: string;
  value?: string;
  elementType: string;
  elementText: string;
  appContext: string | null;
}