/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React from 'react';

interface HomeIndicatorProps {
  onInteraction: (type: 'home' | 'switcher') => void;
  isDarkMode: boolean;
}

export const HomeIndicator: React.FC<HomeIndicatorProps> = ({ isDarkMode }) => {
  return (
    <div 
        className="fixed bottom-0 left-0 right-0 h-8 z-[9999] flex justify-center items-end pb-2 pointer-events-none"
    >
        <div className={`w-[130px] h-[5px] rounded-full transition-colors duration-300 shadow-sm ${isDarkMode ? 'bg-white' : 'bg-black'}`} />
    </div>
  );
};