/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React from 'react';
import { MobileLayout } from '../mobile/MobileLayout';
import { AppDefinition, WindowInstance, SystemSettings } from '../../../types';

// Tablet reuses Mobile logic but applies different CSS classes implicitly via props/media queries
// In the future, this can diverge further (Split View, Stage Manager, etc.)

interface TabletLayoutProps {
    windows: WindowInstance[];
    activeWindowId: string | null;
    settings: SystemSettings;
    appDefinitions: AppDefinition[];
    onFocusWindow: (id: string) => void;
    onCloseWindow: (id: string) => void;
    onMinimizeWindow: (id: string) => void;
    onOpenApp: (app: AppDefinition) => void;
    onUninstallApp: (id: string) => void;
    onUpdateSettings: (s: Partial<SystemSettings>) => void;
    renderAppContent: (appId: string) => React.ReactNode;
    setZCounter: React.Dispatch<React.SetStateAction<number>>;
}

export const TabletLayout: React.FC<TabletLayoutProps> = (props) => {
    return (
        <div className="tablet-layout-container w-full h-full">
            {/* 
               We reuse MobileLayout because gesture logic is identical. 
               Differentiation happens via CSS media queries or 'deviceMode' prop checks inside MobileLayout if needed.
               For this iteration, Tablet is essentially "Big Mobile".
            */}
            <MobileLayout {...props} />
        </div>
    );
};