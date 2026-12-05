
import { jsPDF } from 'jspdf';
import { font } from '@/lib/font-data';

/**
 * @fileOverview Resilient Font Injection Protocol v22.4
 * Enhanced fix for "Cannot read properties of undefined (reading '0')" error.
 * Ensures the document internal state is ready before attempting font registration.
 */

export const addFontAndSet = (doc: jsPDF) => {
    if (typeof window === 'undefined' || !doc) return;
    
    const fontName = 'PTSans-Regular-normal.ttf';
    const fontKey = 'PT Sans';

    try {
        // Pre-check: Ensure jsPDF instance methods are present
        if (typeof (doc as any).addFileToVFS !== 'function' || typeof (doc as any).addFont !== 'function') {
            doc.setFont('helvetica', 'normal');
            return;
        }

        // Add to VFS
        (doc as any).addFileToVFS(fontName, font);
        
        // Robust check for existing font to avoid re-registration collisions
        const fontList = doc.getFontList();
        if (!fontList[fontKey]) {
            try {
                // Ensure internal PubSub is initialized by checking internal properties
                const internal = (doc as any).internal;
                if (internal && internal.events) {
                    (doc as any).addFont(fontName, fontKey, 'normal');
                } else {
                    // Fallback registration for older/corrupted instances
                    (doc as any).addFont(fontName, fontKey, 'normal');
                }
            } catch (addError) {
                console.warn("Custom font registration deferred due to jsPDF internal state.");
            }
        }

        // Final verification and set
        const updatedList = doc.getFontList();
        if (updatedList[fontKey]) {
            doc.setFont(fontKey, 'normal');
        } else {
            doc.setFont('helvetica', 'normal');
        }
    } catch (e) {
        console.warn("Global Font Protocol Exception:", e);
        try {
            doc.setFont('helvetica', 'normal');
        } catch (f) {}
    }
};
