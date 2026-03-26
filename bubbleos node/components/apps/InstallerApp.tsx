/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, { useState } from 'react';
import { Package, Upload, CheckCircle } from 'lucide-react';
import { fileSystem } from '../../services/fileSystemService';

export const InstallerApp: React.FC = () => {
    const [status, setStatus] = useState<'idle' | 'packaging' | 'success'>('idle');

    const handlePackage = () => {
        setStatus('packaging');
        setTimeout(() => {
            fileSystem.createEntry('NewApp.bap', 'bap', 'apps');
            setStatus('success');
        }, 2000);
    };

    return (
        <div className="p-8 flex flex-col items-center justify-center h-full text-white">
            <Package size={64} className="mb-4 text-blue-500" />
            <h2 className="text-2xl font-bold mb-2">App Installer</h2>
            <p className="text-gray-400 mb-8">Import a folder and package it into a secure .bap file.</p>
            
            {status === 'idle' && (
                <button onClick={handlePackage} className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-xl flex items-center gap-2">
                    <Upload size={20} />
                    Import & Package Folder
                </button>
            )}
            {status === 'packaging' && <div className="text-blue-400 font-medium">Packaging...</div>}
            {status === 'success' && (
                <div className="text-green-400 font-medium flex items-center gap-2">
                    <CheckCircle size={20} />
                    Successfully packaged as NewApp.bap
                </div>
            )}
        </div>
    );
};
