
"use client";

import React, { useCallback, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Search, Activity, Info, Microscope, History, Stethoscope, ShieldCheck, CheckCircle, FileText, ListChecks } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { DiseaseInfo } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';
import { useAppContext } from '@/context/app-context';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const iecMaterials: DiseaseInfo[] = [
  {
    id: 'polio',
    titleEnglish: 'Poliomyelitis (Polio)',
    titleGujarati: 'પોલિયો',
    titleHindi: 'पोलियो',
    category: 'Communicable',
    history: ['૧૯૦૮માં કાર્લ લેન્ડસ્ટેઇનર અને એરવિન પોપર દ્વારા શોધ કરવામાં આવી હતી.', 'જોનાસ સાલ્કે ૧૯૫૫માં પ્રથમ રસી (IPV) વિકસાવી હતી.', 'આલ્બર્ટ સાબિને ૧૯૬૧માં ઓરલ પોલિયો રસી (OPV) વિકસાવી હતી.'],
    transmissionAgent: 'પોલિયોવાયરસ (ટાઈપ ૧, ૨, ૩)',
    agentType: 'વાયરસ (દૂષિત પાણી અને ખોરાક દ્વારા ફેલાય છે)',
    symptoms: ['તાવ', 'થાક', 'માથાનો દુખાવો', 'ઉલટી', 'ગળામાં જકડાઈ જવું', 'અંગોમાં દુખાવો', 'લકવો (ગંભીર કિસ્સાઓમાં)'],
    treatment: ['કોઈ કાયમી ઈલાજ નથી; નિવારણ એ જ શ્રેષ્ઠ ઉપાય છે.', 'સહાયક સંભાળ: ફિઝીયોથેરાપી (PT)', 'પીડાનાશક દવાઓ'],
    prevention: ['પોલિયો રસી (OPV/IPV)', 'શુદ્ધ પીવાનું પાણી', 'યોગ્ય સ્વચ્છતા અને શૌચાલયનો ઉપયોગ']
  },
  {
    id: 'rabies',
    titleEnglish: 'Rabies',
    titleGujarati: 'હડકવા',
    titleHindi: 'રેબીજ',
    category: 'Communicable',
    history: ['લુઈ પાશ્ચર અને એમિલ રુક્સે ૧૮૮૫માં પ્રથમ રસી વિકસાવી હતી.', 'પ્રાચીન કાળથી પ્રાણીઓના કરડવાથી થતા જીવલેણ રોગ તરીકે જાણીતો છે.'],
    transmissionAgent: 'રેબીજ લાયસાવયરસ',
    agentType: 'વાયરસ (ચેપગ્રસ્ત કૂતરા, બિલાડી અથવા વરુની લાળ દ્વારા)',
    symptoms: ['તાવ', 'હાઇડ્રોફોબિયા (પાણીનો ડર)', 'વધારે પડતી લાળ પડવી', 'માનસિક મૂંઝવણ', 'લકવો'],
    treatment: ['પોસ્ટ-એક્સપોઝર પ્રોફીલેક્સિસ (PEP)', 'હડકવા વિરોધી રસીના ડોઝ', 'ઘાને સાબુ અને પાણીથી તાત્કાલિક સાફ કરવો'],
    prevention: ['પાલતુ પ્રાણીઓનું રસીકરણ', 'રખડતા પ્રાણીઓથી દૂર રહેવું', 'પ્રાણી કરડ્યા પછી તરત જ રસી લેવી']
  },
  {
    id: 'tetanus',
    titleEnglish: 'Tetanus',
    titleGujarati: 'ધનુર',
    titleHindi: 'ટિટનેસ',
    category: 'Communicable',
    history: ['હિપ્પોક્રેટ્સ દ્વારા સૌપ્રથમ વર્ણન કરવામાં આવ્યું હતું.', '૧૮૮૯માં કિતાસાતો શિબાસાબુરોએ બેક્ટેરિયમ અલગ કર્યું હતું.'],
    transmissionAgent: 'ક્લોસ્ટ્રિડિયમ ટેટાની',
    agentType: 'બેક્ટેરિયા (ગંદા ઘા અથવા માટી દ્વારા ચેપ)',
    symptoms: ['સ્નાયુઓમાં ખેંચાણ', 'જડબાનું જકડાઈ જવું (Lockjaw)', 'ગળવામાં તકલીફ', 'તાવ', 'બલ્ડ પ્રેશરમાં વધારો'],
    treatment: ['ટેટાનીસ ઇમ્યુનોગ્લોબ્યુલિન (TIG)', 'ઘાની સફાઈ', 'એન્ટીબાયોટીક્સ', 'સ્નાયુઓને આરામ આપતી દવાઓ'],
    prevention: ['ધનુરની રસી (TT/Td)', 'ઘાની યોગ્ય સંભાળ', 'જંતુરહિત સાધનોનો ઉપયોગ']
  },
  {
    id: 'pertussis',
    titleEnglish: 'Pertussis',
    titleGujarati: 'મોટી ઉધરસ (કાળી ઉધરસ)',
    titleHindi: 'કાલી ખાંસી',
    category: 'Communicable',
    history: ['૧૯૦૬માં જુલ્સ બોર્ડેટ દ્વારા શોધ કરવામાં આવી હતી.'],
    transmissionAgent: 'બોર્ડેટલા પરટ્યુસિસ',
    agentType: 'બેક્ટેરિયા (શ્વસન માર્ગનો ચેપ)',
    symptoms: ['તીવ્ર ઉધરસના હુમલા', 'ઉધરસ ખાતી વખતે "હૂપ" જેવો અવાજ', 'ઉધરસ પછી ઉલટી થવી', 'થાક'],
    treatment: ['એન્ટીબાયોટીક્સ (એઝિથ્રોમાસીન)', 'વધારે પ્રવાહી લેવું', 'ગંભીર કિસ્સામાં ઓક્સિજન'],
    prevention: ['DTP/DTaP રસીકરણ', 'ચેપગ્રસ્ત વ્યક્તિથી દૂર રહેવું']
  },
  {
    id: 'diarrhea',
    titleEnglish: 'Diarrhea',
    titleGujarati: 'ઝાડા',
    titleHindi: 'દસ્ત',
    category: 'Communicable',
    history: ['બાળ મૃત્યુદર માટેનું મુખ્ય કારણ.', '૧૯૬૦માં ORS ના વિકાસથી સારવારમાં ક્રાંતિ આવી.'],
    transmissionAgent: 'રોટાવાયરસ, ઈ. કોલી',
    agentType: 'વાયરસ/બેક્ટેરિયા (દૂષિત ખોરાક/પાણી)',
    symptoms: ['પાતળા ઝાડા', 'પેટમાં દુખાવો', 'તાવ', 'શરીરમાં પાણી ઓછું થવું (ડીહાઈડ્રેશન)'],
    treatment: ['ORS (ઓરલ રીહાઈડ્રેશન સોલ્ટ્સ)', 'ઝીંકની ગોળીઓ (બાળકો માટે)', 'પુષ્કળ પાણી પીવું'],
    prevention: ['હાથ ધોવા', 'શુદ્ધ પાણી', 'ખોરાકની સ્વચ્છતા', 'રોટાવાયરસ રસી']
  },
  {
    id: 'htn',
    titleEnglish: 'Hypertension',
    titleGujarati: 'હાઈ બ્ડ પ્રેશર (હાયપરટેન્શન)',
    titleHindi: 'ઉચ્ચ રક્તચાપ',
    category: 'Non-Communicable',
    history: ['૧૮૯૬માં રીવા-રોક્કી દ્વારા બ્ડ પ્રેશર માપવાનું સાધન શોધાયું હતું.'],
    transmissionAgent: 'જીવનશૈલી, આનુવંશિકતા, વધતી ઉંમર',
    agentType: 'ક્રોનિક કન્ડિશન (બિન-ચેપી)',
    symptoms: ['માથાનો દુખાવો', 'ચક્કર આવવા', 'દ્રષ્ટિમાં ફેરફાર', 'છાતીમાં દુખાવો', 'ઘણીવાર કોઈ લક્ષણ દેખાતા નથી'],
    treatment: ['બીપીની નિયમિત દવાઓ', 'મીઠાનું સેવન ઘટાડવું', 'નિયમિત વ્યાયામ', 'તણાવ મુક્તિ'],
    prevention: ['સંતુલિત આહાર', 'યોગ અને પ્રાણાયામ', 'તમાકુ અને દારૂનો ત્યાગ', 'વજન નિયંત્રણ']
  },
  {
    id: 'dm',
    titleEnglish: 'Diabetes Mellitus',
    titleGujarati: 'ડાયાબિટીસ (มધુપ્રમેહ)',
    titleHindi: 'મધુમેહ',
    category: 'Non-Communicable',
    history: ['પ્રાચીન ભારતીય વેદોમાં "મધુમેહ" તરીકે વર્ણવેલ છે.', '૧૯૨૧માં બેન્ટિંગ અને બેસ્ટ દ્વારા ઇન્સ્યુલિનની શોધ થઈ.'],
    transmissionAgent: 'ઇન્સ્યુલિનનો અભાવ અથવા પ્રતિકાર',
    agentType: 'મેટાબોલિક ડિસઓર્ડર',
    symptoms: ['વધારે તરસ લાગવી', 'વારંવાર પેશાબ થવો', 'વધારે ભૂખ લાગવી', 'ઘા મોડા રૂઝાવવા', 'ઝાંખી દ્રષ્ટિ'],
    treatment: ['ડાયાબિટીસની દવાઓ (મેટફોર્મિન)', 'ઇન્સ્યુલિન ઇન્જેક્શન', 'ખોરાક પર નિયંત્રણ', 'સુગરનું નિયમિત ચેકઅપ'],
    prevention: ['ઓછી ખાંડવાળો આહાર', 'સક્રિય જીવનશૈલી', 'નિયમિત શારીરિક તપાસ']
  },
  {
    id: 'cataract',
    titleEnglish: 'Cataract',
    titleGujarati: 'મોતિયા',
    titleHindi: 'મોતિયાબિંદ',
    category: 'Non-Communicable',
    history: ['પ્રાચીન ભારતમાં સુશ્રુત દ્વારા મોતિયાના ઓપરેશનનું વર્ણન કરાયું હતું.'],
    transmissionAgent: 'ઉંમર વધવી, ઈજા, ડાયાબિટીસ',
    agentType: 'આંખની સ્થિતિ',
    symptoms: ['ઝાંખું દેખાવું', 'રાત્રે જોવામાં તકલીફ', 'પ્રકાશ સામે સંવેદનશીલતા', 'બેવડું દેખાવું'],
    treatment: ['શસ્ત્રક્રિયા (ઓપરેશન) દ્વારા મોતિયાને દૂર કરવો', 'કૃત્રિમ લેન્સ (IOL) મૂકવો'],
    prevention: ['આંખોને સૂર્યપ્રકાશથી બચાવવી', 'ડાયાબિટીસનું નિયંત્રણ', 'ધુમ્રપાન બંધ કરવું']
  },
  {
    id: 'cholera',
    titleEnglish: 'Cholera',
    titleGujarati: 'કોલેરા',
    titleHindi: 'હેજા',
    category: 'Communicable',
    history: ['૧૮૮૩માં રોબર્ટ કોચે આના બેક્ટેરિયા શોધ્યા હતા.'],
    transmissionAgent: 'વિબ્રિઓ કોલેરી',
    agentType: 'બેક્ટેરિયા (દૂષિત પાણી/ખોરાક)',
    symptoms: ['ચોખાના ઓસામણ જેવા ઝાડા', 'ઉલટી', 'સ્નાયુઓમાં ખેંચાણ', 'તીવ્ર ડીહાઈડ્રેશન'],
    treatment: ['ORS અને IV ફ્લુઈડ્સ', 'એન્ટીબાયોટીક્સ', 'ઝીંક સપ્લિમેન્ટ્સ'],
    prevention: ['પાણી ઉકાળીને પીવું', 'ખુલ્લો ખોરાક ન ખાવો', 'હાથ વારંવાર ધોવા']
  },
  {
    id: 'covid-19',
    titleEnglish: 'COVID-19',
    titleGujarati: 'કોરોના (કોવિડ-૧૯)',
    titleHindi: 'કોવિડ-૧૯',
    category: 'Communicable',
    history: ['ડિસેમ્બર ૨૦૧૯માં ચીનના વુહાનમાં પ્રથમ કેસ નોંધાયો હતો.'],
    transmissionAgent: 'SARS-CoV-2 વાયરસ',
    agentType: 'વાયરસ (હવામાં ઉડતા બિંદુઓ દ્વારા)',
    symptoms: ['તાવ', 'સૂકી ઉધરસ', 'સ્વાદ અને ગંધ જતી રહેવી', 'શ્વાસ લેવામાં તકલીફ', 'થાક'],
    treatment: ['રસીકરણ', 'આઈસોલેશન (અલગ રહેવું)', 'લક્ષણો મુજબ સારવાર', 'ઓક્સિજન સપોર્ટ'],
    prevention: ['માસ્ક પહેરવો', 'સામાજિક અંતર', 'રસી લેવી', 'હાથ સેનિટાઈઝ કરવા']
  },
  {
    id: 'hiv-aids',
    titleEnglish: 'HIV / AIDS',
    titleGujarati: 'એઇડ્સ (એચઆઇવી)',
    titleHindi: 'એડ્સ',
    category: 'Communicable',
    history: ['૧૯૮૧માં પ્રથમ વાર ઓળખવામાં આવ્યો હતો.', '૧૯૮૩માં લુક મોન્ટાગ્નિયર દ્વારા વાયરસ શોધાયો.'],
    transmissionAgent: 'હ્યુમન ઇમ્યુનોડેફિસિયન્સી વાયરસ',
    agentType: 'વાયરસ (લોહી, અસુરક્ષિત સંબંધો દ્વારા)',
    symptoms: ['વજન ઘટવું', 'વારંવાર બીમાર પડવું', 'લાંબા સમય સુધી તાવ', 'રાત્રે પરસેવો થવો'],
    treatment: ['ART (એન્ટિરેટ્રોવાયરલ થેરાપી)', 'પોષણક્ષમ આહાર', 'ચેપથી બચવું'],
    prevention: ['સુરક્ષિત સંબંધો', 'ડિસ્પોઝેબલ સોયનો ઉપયોગ', 'રક્ત પરીક્ષણ']
  }
];

export default function IECMaterialPage() {
    const router = useRouter();
    const { toast } = useToast();
    const { settings } = useAppContext();
    const [searchTerm, setSearchTerm] = useState('');

    const filteredMaterials = useMemo(() => {
        if (!searchTerm) return iecMaterials;
        const term = searchTerm.toLowerCase();
        return iecMaterials.filter(m => 
            m.titleEnglish.toLowerCase().includes(term) ||
            m.titleGujarati.toLowerCase().includes(term) ||
            (m.titleHindi && m.titleHindi.toLowerCase().includes(term))
        );
    }, [searchTerm]);
    
    const scrollToSection = (id: string) => {
        const element = document.getElementById(id);
        if (element) {
            const yOffset = -100;
            const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
            window.scrollTo({ top: y, behavior: 'smooth' });
        }
    };

    const generatePdf = useCallback((material: DiseaseInfo) => {
        try {
            const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
            addFontAndSet(doc); 
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 15;
            const textWidth = pageWidth - (margin * 2);
            let y = 20;

            const drawFrame = () => {
                doc.setDrawColor(30, 41, 59);
                doc.setLineWidth(0.5);
                doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
                doc.setLineWidth(0.1);
                doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
            };

            drawFrame();
            doc.setFontSize(18).setTextColor(30, 41, 59);
            doc.text(settings.aamCentreName?.toUpperCase() || "AAM CENTRE", pageWidth / 2, y, { align: 'center' });
            y += 8;
            doc.setFontSize(10).setTextColor(100);
            doc.text("Official Medical Manual & Resource Record", pageWidth / 2, y, { align: 'center' });
            y += 12;

            doc.setFontSize(20).setTextColor(0);
            const titleText = `${material.titleGujarati} (${material.titleEnglish})`;
            const splitTitle = doc.splitTextToSize(titleText, textWidth);
            doc.text(splitTitle, pageWidth / 2, y, { align: 'center' });
            y += (splitTitle.length * 8) + 10;

            doc.setDrawColor(200);
            doc.line(margin, y, pageWidth - margin, y);
            y += 10;

            const renderSection = (title: string, items: string[] | undefined) => {
                if (!items || items.length === 0) return;
                doc.setFontSize(14).setTextColor(30, 41, 59);
                doc.text(title, margin, y);
                y += 8;
                doc.setFontSize(11).setTextColor(60);
                items.forEach((item) => {
                    const wrappedText = doc.splitTextToSize("• " + item, textWidth - 5);
                    if (y + (wrappedText.length * 6) > pageHeight - 20) {
                        doc.addPage();
                        drawFrame();
                        y = 20;
                    }
                    doc.text(wrappedText, margin + 2, y);
                    y += (wrappedText.length * 6) + 2;
                });
                y += 5;
            };

            if (material.history) renderSection("ઈતિહાસ અને શોધ (History)", material.history);
            renderSection("ચેપનું કારણ (Infection Source)", [`કારક: ${material.transmissionAgent} (${material.agentType})`]);
            renderSection("લક્ષણો (Signs & Symptoms)", material.symptoms);
            renderSection("સારવાર (Treatment & Medicine)", material.treatment);
            renderSection("અટકાવવાના ઉપાયો (Prevention)", material.prevention);

            doc.save(`IEC_MANUAL_${material.id.toUpperCase()}.pdf`);
            toast({ title: 'PDF Manual Exported' });
        } catch (error) {
            console.error("PDF Generation failed:", error);
            toast({ variant: 'destructive', title: 'Export Failed' });
        }
    }, [settings.aamCentreName, toast]);

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-white dark:bg-slate-950 min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg text-left" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6 text-left" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 dark:text-white leading-none text-left">આરોગ્ય ડિક્શનરી</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">IEC MEDICAL ENCYCLOPEDIA v8.5</p>
                    </div>
                </div>
                <div className="relative w-full md:w-96 text-left">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <Input
                        placeholder="બીમારી અથવા લક્ષણો શોધો..."
                        className="pl-12 h-14 font-black text-lg border-2 border-slate-100 rounded-2xl focus:border-primary transition-all text-left"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <Separator className="opacity-50" />

            <div className="max-w-6xl mx-auto space-y-12 py-4 text-left">
                {/* SMART QUICK INDEX */}
                <Card className="border-none shadow-xl rounded-[2rem] bg-slate-50 dark:bg-slate-900/50 p-6 text-left">
                    <CardHeader className="p-0 mb-6 text-left">
                        <div className="flex items-center gap-3 text-left">
                            <ListChecks className="h-6 w-6 text-primary" />
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-white leading-none">Quick Navigation Index</CardTitle>
                        </div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Jump to specific medical profile</p>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {filteredMaterials.map(m => (
                                <Button 
                                    key={m.id} 
                                    variant="outline" 
                                    className="h-auto py-3 flex flex-col gap-1 border-2 border-white dark:border-slate-800 rounded-2xl hover:border-primary hover:bg-primary/5 hover:scale-105 transition-all shadow-sm bg-white dark:bg-slate-900"
                                    onClick={() => scrollToSection(m.id)}
                                >
                                    <span className="text-[10px] font-black uppercase text-slate-800 dark:text-slate-200 truncate w-full text-center">{m.titleGujarati}</span>
                                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter truncate w-full opacity-60 text-center">{m.titleEnglish}</span>
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* DISEASE SECTIONS */}
                {filteredMaterials.length > 0 ? filteredMaterials.map((material) => (
                    <section key={material.id} id={material.id} className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pt-16 first:pt-0 scroll-mt-24 text-left">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b-4 border-slate-900 dark:border-slate-100 pb-4 text-left">
                            <div className="space-y-2 text-left">
                                <h3 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none text-left">
                                    {material.titleGujarati}
                                </h3>
                                <div className="flex items-center gap-3 text-left">
                                    <Badge className="font-black text-[10px] uppercase h-6 px-4 border-none shadow-md">{material.category === 'Communicable' ? 'ચેપી રોગ' : 'બિન-ચેપી રોગ'}</Badge>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{material.titleEnglish}</span>
                                </div>
                            </div>
                            <Button variant="outline" className="font-black text-[10px] uppercase border-2 h-10 px-6 rounded-xl hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-950 transition-all shadow-sm bg-white dark:bg-slate-900" onClick={() => generatePdf(material)}>
                                <Download className="mr-2 h-4 w-4" /> Export Gujarati Manual
                            </Button>
                        </div>

                        <div className="grid grid-cols-1 gap-12 text-left">
                            {/* History Section */}
                            {material.history && (
                                <div className="space-y-4 text-left">
                                    <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2 text-left">
                                        <History className="h-4 w-4 text-primary"/> ઈતિહાસ અને શોધ (History)
                                    </h4>
                                    <div className="space-y-2 ml-1 text-left">
                                        {material.history.map((h, i) => (
                                            <p key={i} className="text-base font-medium text-slate-600 dark:text-slate-400 leading-relaxed text-left">• {h}</p>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Agent Section */}
                            <div className="space-y-4 text-left">
                                <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2 text-left">
                                    <Microscope className="h-4 w-4 text-primary"/> ચેપનું કારણ (Infection Source)
                                </h4>
                                <div className="p-6 bg-slate-50 dark:bg-slate-900 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-inner text-left">
                                    <p className="text-lg font-bold text-slate-800 dark:text-slate-200 text-left">
                                        પ્રકાર: <span className="text-primary">{material.agentType}</span>
                                    </p>
                                    <p className="text-base font-medium text-slate-600 dark:text-slate-400 mt-2 text-left">
                                        કારક: <span className="underline decoration-primary decoration-2 underline-offset-4">{material.transmissionAgent}</span>
                                    </p>
                                </div>
                            </div>

                            {/* Symptoms Section */}
                            <div className="space-y-4 text-left">
                                <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2 text-left">
                                    <Info className="h-4 w-4 text-primary"/> લક્ષણો (Signs & Symptoms)
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                    {material.symptoms.map((s, i) => (
                                        <div key={i} className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-sm group hover:border-primary/20 transition-all text-left">
                                            <span className="h-2 w-2 rounded-full bg-primary flex-shrink-0 group-hover:scale-125 transition-transform" />
                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase leading-none">{s}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Treatment Section */}
                            <div className="space-y-4 text-left">
                                <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2 text-left">
                                    <Stethoscope className="h-4 w-4 text-primary"/> સારવાર અને દવાઓ (Treatment)
                                </h4>
                                <div className="space-y-3 text-left">
                                    {material.treatment?.map((t, i) => (
                                        <p key={i} className="text-base font-bold text-slate-700 dark:text-slate-200 leading-relaxed text-left">• {t}</p>
                                    ))}
                                </div>
                                <Alert className="bg-primary/5 border-primary/20 rounded-2xl mt-4">
                                    <Activity className="h-4 w-4 text-primary" />
                                    <AlertTitle className="font-black text-[10px] uppercase tracking-widest text-primary text-left leading-none">ડોક્ટરની સલાહ (Medical Protocol)</AlertTitle>
                                    <AlertDescription className="text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed italic text-left">
                                        આ માહિતી માત્ર જનજાગૃતિ માટે છે. કોઈપણ બીમારીના કિસ્સામાં રજિસ્ટર્ડ મેડિકલ ઓફિસર અથવા ડોક્ટરની સલાહ મુજબ જ સારવાર લેવી.
                                    </AlertDescription>
                                </Alert>
                            </div>

                            {/* Prevention Section */}
                            <div className="space-y-4 text-left">
                                <h4 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2 text-left">
                                    <ShieldCheck className="h-4 w-4 text-primary"/> અટકાવવાના ઉપાયો (Prevention)
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                    {material.prevention.map((p, i) => (
                                        <div key={i} className="flex items-start gap-3 p-5 bg-green-50 dark:bg-green-950/20 border-2 border-green-100 dark:border-green-900/30 rounded-[2rem] text-left shadow-sm">
                                            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200 text-left">{p}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <Separator className="opacity-30 mt-16" />
                    </section>
                )) : (
                    <div className="flex flex-col items-center justify-center py-40 opacity-20 text-center text-left">
                        <Search className="h-20 w-20 mb-4" />
                        <p className="text-2xl font-black uppercase tracking-tighter text-center">કોઈ મેચિંગ રેકોર્ડ મળ્યો નથી</p>
                    </div>
                )}
            </div>
            
            <div className="text-center py-20 opacity-20 text-left">
                <p className="text-[10px] font-black uppercase tracking-[0.8em] leading-none text-center">AAM official gujarati medical manual v8.5</p>
            </div>
        </div>
    );
}
