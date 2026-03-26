/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
export interface FileSystemEntry {
    id: string;
    name: string;
    type: 'file' | 'folder' | 'bap';
    content?: string;
    children?: FileSystemEntry[];
    parentId: string | null;
}

class FileSystemService {
    private root: FileSystemEntry = {
        id: 'root',
        name: 'Root',
        type: 'folder',
        parentId: null,
        children: []
    };

    constructor() {
        // Initialize with some default folders
        this.root.children = [
            { id: 'home', name: 'Home', type: 'folder', parentId: 'root', children: [] },
            { id: 'apps', name: 'Applications', type: 'folder', parentId: 'root', children: [] }
        ];
    }

    getRoot(): FileSystemEntry {
        return this.root;
    }

    createEntry(name: string, type: 'file' | 'folder' | 'bap', parentId: string, content?: string): FileSystemEntry {
        const newEntry: FileSystemEntry = {
            id: Math.random().toString(36).substring(7),
            name,
            type,
            parentId,
            children: type === 'folder' ? [] : undefined,
            content
        };
        
        const parent = this.findEntry(parentId);
        if (parent && parent.children) {
            parent.children.push(newEntry);
        }
        return newEntry;
    }

    findEntry(id: string, entry: FileSystemEntry = this.root): FileSystemEntry | null {
        if (entry.id === id) return entry;
        if (entry.children) {
            for (const child of entry.children) {
                const found = this.findEntry(id, child);
                if (found) return found;
            }
        }
        return null;
    }
}

export const fileSystem = new FileSystemService();
