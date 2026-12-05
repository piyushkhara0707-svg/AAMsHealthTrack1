
'use client';

import { useState, useEffect, useCallback } from 'react';

export function useFormPersistence<T>(key: string, defaultState: T): [T, (value: T | ((prevState: T) => T)) => void, () => void] {
    const [state, setState] = useState<T>(() => {
        if (typeof window === 'undefined') {
            return defaultState;
        }
        try {
            const storedValue = sessionStorage.getItem(key);
            if (storedValue) {
                return JSON.parse(storedValue) as T;
            }
        } catch (error) {
            console.error(`Error reading from sessionStorage for key "${key}":`, error);
        }
        return defaultState;
    });

    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            if (state && (typeof state !== 'object' || Object.keys(state).length > 0)) {
                sessionStorage.setItem(key, JSON.stringify(state));
            } else {
                 sessionStorage.removeItem(key);
            }
        } catch (error) {
            console.error(`Error writing to sessionStorage for key "${key}":`, error);
        }
    }, [key, state]);

    const clearPersistedData = useCallback(() => {
        if (typeof window === 'undefined') return;
        try {
            sessionStorage.removeItem(key);
            setState(defaultState); // Reset state to default after clearing
        } catch (error) {
             console.error(`Error removing from sessionStorage for key "${key}":`, error);
        }
    }, [key, defaultState]);

    const persistentSetState = useCallback((value: T | ((prevState: T) => T)) => {
        setState(value);
    }, []);
    
    return [state, persistentSetState, clearPersistedData];
}
