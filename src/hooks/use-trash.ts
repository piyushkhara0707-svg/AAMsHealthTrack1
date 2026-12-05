
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAppContext } from '@/context/app-context';

type TrashedItem = {
    id: string; // original item id
    dataType: string; // e.g., 'denguePatients', 'stockEntries'
    deletedAt: string;
    aamCentreId: string;
    data: any; // the actual deleted item data
};

/**
 * @fileOverview Universal Trash Management Hook v5.0
 * Handles temporary deletion and restoration of any data type in the system.
 */

export function useTrash() {
    const { settings, updateSettings } = useAppContext();
    const [trashedItems, setTrashedItems] = useState<TrashedItem[]>([]);
    const [isDataLoaded, setIsDataLoaded] = useState(false);
    
    const TRASH_KEY = 'app_trash_master';

    useEffect(() => {
        try {
            const savedTrash = localStorage.getItem(TRASH_KEY);
            if (savedTrash) {
                setTrashedItems(JSON.parse(savedTrash));
            }
        } catch (error) {
            console.error("Failed to load trash from localStorage", error);
        }
        setIsDataLoaded(true);
    }, []);
    
    const saveTrash = (items: TrashedItem[]) => {
        setTrashedItems(items);
        localStorage.setItem(TRASH_KEY, JSON.stringify(items));
    }
    
    const addToTrash = useCallback((item: Omit<TrashedItem, 'deletedAt'>) => {
        const fullItem: TrashedItem = {
            ...item,
            deletedAt: new Date().toISOString()
        };
        const currentTrash = JSON.parse(localStorage.getItem(TRASH_KEY) || '[]');
        const newTrash = [fullItem, ...currentTrash];
        saveTrash(newTrash);
    }, []);

    const restoreItem = useCallback((itemToRestore: TrashedItem) => {
        // Remove from trash
        const newTrash = trashedItems.filter(item => item.id !== itemToRestore.id);
        saveTrash(newTrash);

        // Map back to AppSettings key
        const key = itemToRestore.dataType as keyof typeof settings;
        
        if (key && Array.isArray(settings[key])) {
            updateSettings(prev => ({
                ...prev,
                [key]: [...(prev[key] as any[]), itemToRestore.data]
            }));
        }
    }, [trashedItems, settings, updateSettings]);

    const permanentDeleteItem = useCallback((itemId: string) => {
        const newTrash = trashedItems.filter(item => item.id !== itemId);
        saveTrash(newTrash);
    }, [trashedItems]);

    return {
        trashedItems,
        isDataLoaded,
        addToTrash,
        restoreItem,
        permanentDeleteItem,
    };
}
