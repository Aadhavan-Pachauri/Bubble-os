/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import {AppDefinition} from './types';

export const APP_DEFINITIONS_CONFIG: AppDefinition[] = [
  // System Apps
  {id: 'appstore', name: 'App Store', icon: '🛍️', lucideIcon: 'AppWindow', color: '#1C91FF', isDefault: true, category: 'System'},
  {id: 'settings', name: 'Settings', icon: '⚙️', lucideIcon: 'Settings', color: '#8e8e93', isDefault: true, category: 'System'},
  {id: 'photos', name: 'Photos', icon: '🖼️', lucideIcon: 'Image', color: '#30d158', isDefault: true, category: 'Creativity'},
  {id: 'camera', name: 'Camera', icon: '📸', lucideIcon: 'Camera', color: '#333333', isDefault: true, category: 'Creativity'},
  {id: 'browser', name: 'Bubble Browser', icon: '🧭', lucideIcon: 'Compass', color: '#0a84ff', isDefault: true, category: 'Utilities'},
  {id: 'messages', name: 'Messages', icon: '💬', lucideIcon: 'MessageCircle', color: '#30d158', isDefault: true, category: 'Social'},
  {id: 'music', name: 'Music', icon: '🎵', lucideIcon: 'Music', color: '#fa233b', isDefault: true, category: 'Entertainment'},
  
  // Utilities
  {id: 'calculator', name: 'Calculator', icon: '🧮', lucideIcon: 'Calculator', color: '#ff9f0a', isDefault: true, category: 'Utilities'},
  {id: 'clock', name: 'Clock', icon: '⏰', lucideIcon: 'Clock', color: '#000000', isDefault: true, category: 'Utilities'},
  {id: 'notes', name: 'Notes', icon: '📝', lucideIcon: 'FileText', color: '#ffd60a', isDefault: true, category: 'Productivity'},
  {id: 'files', name: 'Files', icon: '📁', lucideIcon: 'Folder', color: '#0a84ff', isDefault: true, category: 'Productivity'},
  {id: 'terminal', name: 'Terminal', icon: '💻', lucideIcon: 'Terminal', color: '#333333', isDefault: true, category: 'Developer'},
  {id: 'monitor', name: 'Monitor', icon: '📈', lucideIcon: 'Activity', color: '#32d74b', isDefault: true, category: 'System'},
  
  // Downloadable / Beta Apps
  {id: 'beta', name: 'Beta', icon: '🧪', lucideIcon: 'FlaskConical', color: '#5856D6', isDefault: false, category: 'Developer', description: 'Experimental features and device mode switcher.'},
  {id: 'weather', name: 'Weather', icon: 'WEATHER', lucideIcon: 'CloudSun', color: '#3B82F6', isDefault: false, category: 'Weather', description: 'Real-time weather forecasts.'},
  {id: 'mail', name: 'Mail', icon: '✉️', lucideIcon: 'Mail', color: '#0a84ff', isDefault: false, category: 'Productivity', description: 'Connect all your email accounts.'},
  {id: 'calendar', name: 'Calendar', icon: '📅', lucideIcon: 'Calendar', color: '#ff3b30', isDefault: false, category: 'Productivity', description: 'Manage your schedule.'},
  {id: 'installer', name: 'Installer', icon: '📦', lucideIcon: 'Package', color: '#5856D6', isDefault: false, category: 'Utilities', description: 'Package apps into .bap files.'},
];

export const WALLPAPERS = [
  // Original
  { name: 'Midnight', value: 'radial-gradient(at 47% 33%, hsl(218, 39%, 11%) 0, transparent 59%), radial-gradient(at 82% 65%, hsl(218, 39%, 11%) 0, transparent 55%)' },
  { name: 'Sunrise', value: 'linear-gradient(to top, #fcc5e4 0%, #fda34b 15%, #ff7882 35%, #c8699e 52%, #7046aa 71%, #0c1db8 87%, #020f75 100%)' },
  // Desktop Optimized
  { name: 'Yosemite', value: 'url(https://images.unsplash.com/photo-1542224566-6e85f2e6772f?q=80&w=2500&auto=format&fit=crop)' },
  { name: 'Abstract Waves', value: 'url(https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2500&auto=format&fit=crop)' },
  { name: 'Cyberpunk City', value: 'url(https://images.unsplash.com/photo-1515630278258-407f66498911?q=80&w=2500&auto=format&fit=crop)' },
  { name: 'Minimal Desk', value: 'url(https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?q=80&w=2500&auto=format&fit=crop)' },
];

export const getSystemPrompt = (historyLength: number) => ``;