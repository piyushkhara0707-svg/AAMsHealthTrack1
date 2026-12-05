
"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
    ArrowLeft, BookOpen, LayoutDashboard, 
    Bug, ClipboardList, Presentation as PptIcon, 
    Sparkles, Info, Beaker, MapPinned, ListChecks, FileDown, FileText, Loader2, Download, ChevronRight,
    AlertCircle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { useAppContext } from '@/context/app-context';
import { useToast } from '@/hooks/use-toast';
import PptxGenJS from 'pptxgenjs';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { format, parseISO } from 'date-fns';
import { addFontAndSet } from '@/lib/fonts/PTSans-Regular-normal';

const manualSections = [
    {
        id: "abbreviations",
        title: "૧. ઓફિશિયલ શબ્દકોશ (Full Form Dictionary)",
        icon: Info,
        content: [
            "**મેડિકલ અને પ્રોગ્રામ ટર્મ્સ (Official Terms):**",
            "- **AAM**: Ayushman Arogya Mandir (આયુષ્માન આરોગ્ય મંદિર)",
            "- **CHO**: Community Health Officer (કમ્યુનિટી હેલ્થ ઓફિસર)",
            "- **ANM**: Auxiliary Nurse Midwife (ઓક્ઝિલરી નર્સ મિડવાઇફ)",
            "- **MPHW**: Multi-Purpose Health Worker (મલ્ટી-પર્પઝ હેલ્થ વર્કર)",
            "- **ASHA**: Accredited Social Health Activist (આશા વર્કર)",
            "- **NVBDCP**: National Vector Borne Disease Control Programme",
            "- **NTEP**: National Tuberculosis Elimination Programme",
            "- **NLEP**: National Leprosy Elimination Programme",
            "- **NBS**: Night Blood Slide (રાત્રિ રક્ત નમૂના)",
            "- **TPT**: Tuberculosis Preventive Therapy (ટીબી નિવારક સારવાર)",
            "- **LPEP**: Leprosy Post-Exposure Prophylaxis (લેપ્રોસી નિવારક સારવાર)",
            "- **ABHA**: Ayushman Bharat Health Account (ડિજિટલ હેલ્થ આઈડી)",
            "- **OPD**: Out Patient Department (બહારના દર્દીઓનો વિભાગ)",
            "- **ICT**: Immunochromatographic Test (ફાઈલેરિયા તપાસ માટેની કિટ)",
            "- **RDT**: Rapid Diagnostic Test (મેલેરિયા/ડેન્ગ્યુ તપાસ માટે)",
            "- **LLIN**: Long Lasting Insecticidal Nets (મચ્છરદાની)",
            "- **ATP**: Advance Tour Programme (એડવાન્સ ટૂર પ્રોગ્રામ)"
        ]
    },
    {
        id: "header-guide",
        title: "૨. હેડર અને સ્માર્ટ સર્ચ (Header & AI Intelligence)",
        icon: Sparkles,
        content: [
            "**સિસ્ટમ નેવિગેશન (Navigation):**",
            "- **Ask Gemini (⌘K)**: આ સર્ચ બારમાં તમે કોઈ પણ પેજનું નામ લખી શકો છો. AI તમને સીધી તે પેજ પર લઈ જશે.",
            "- **Notification Bell (🔔)**: પેશન્ટના બાકી રહેલા ફોલો-અપ અને માસિક મસ્ટર ફાઈનલ કરવાની સૂચના અહીં દેખાશે.",
            "- **Admin Profile**: અહીં તમારું નામ, શોર્ટ નામ (Short Name) અને ઓફિશિયલ ફોટો અપડેટ કરી શકાય છે.",
            "- **Theme Switch**: સૂર્ય અને ચંદ્રના આઇકોન દ્વારા લાઈટ અથવા ડાર્ક મોડ બદલી શકાય છે."
        ]
    },
    { 
        id: "dashboard", 
        title: "૩. ડેશબોર્ડ અને એનાલિટિક્સ (Dashboard & Summary)", 
        icon: LayoutDashboard,
        content: [
            "**લાઇવ સ્ટેટિસ્ટિક્સ (Live Stats):**",
            "- **Population Grid**: ફળિયા વાઈઝ કુલ વસ્તી અને સેક્સ રેશિયો (Sex Ratio) લાઈવ જોઈ શકાય છે.",
            "- **Register Cards**: ડેન્ગ્યુ, મેલેરિયા, ટીબી વગેરેના કુલ એક્ટિવ કેસની સંખ્યા રિયલ-ટાઇમમાં બતાવે છે.",
            "- **Leprosy Prevalence Chart**: વર્ષ વાઈઝ લેપ્રોસીના નવા કેસ અને રેટનું આલેખ દ્વારા વિશ્લેષણ.",
            "- **Schedule Queue**: એક્ટિવ અને આગામી પ્રોગ્રામ્સ (કેમ્પ, સર્વે) ની યાદી."
        ]
    },
    { 
        id: "clinical-registers", 
        title: "૪. ક્લિનિકલ રોગ રજિસ્ટર (Clinical Disease Registers)", 
        icon: Bug,
        content: [
            "**Dengue Register**: પેશન્ટના લક્ષણો અને ફોલો-અપ ટ્રેકર. તપાસ (Investigation) બાકી હોય તો લાલ બેજ દેખાશે.",
            "**Dengue Case Investigation**: દરેક પોઝિટિવ કેસની ફિલ્ડ તપાસ માટેનું અનિવાર્ય ફોર્મ. આ ફોર્મ ભર્યા પછી જ કેસ ઓડિટ પૂર્ણ ગણાય.",
            "**Malaria Register**: બ્લડ સ્લાઇડના રિપોર્ટ (RDT/Microscopy) અને ૧૪ દિવસના સારવાર ફોલો-અપની નોંધણી.",
            "**Filaria Register**: હાથીપગાના કેસ, રાત્રિ રક્ત નમૂના (NBS) અને ટેબલ-૭ (મોબિલિટી હિસ્ટ્રી) ફોર્મ.",
            "**Gambusia Register**: પોરા નાશ માટે ગમ્બુસિયા માછલીના રિલીઝ પોઈન્ટ્સ અને માસિક ચેક-અપ.",
            "**Leprosy Register**: નવા કેસ, L0 કેસ, LPEP (Rifampicin ડોઝ) અને શંકાસ્પદ કેસની યાદી.",
            "**TB Register**: નિક્ષય આઈડી (Nikshay ID), TPT (નિવારક સારવાર) અને જૂના પેશન્ટનો ડેટાબેઝ.",
            "**Sickle Cell Register**: AA/AS/SS જીનોટાઇપ મુજબ વર્ગીકરણ અને લોહી ચઢાવવાની (Blood Transfusion) વિગત.",
            "**Hepatitis B Register**: હાઈ-રિસ્ક કોન્ટેક્ટ અને વેક્સિનેશન પાસ (Vaccination Pass) જનરેશન.",
            "**Animal Bite Register**: કૂતરા (Dog), સાપ (Snake) કરડવાના કેસ અને ARV/ASV ડોઝ ટ્રેકર.",
            "**Palliative Care**: ઘરે રહેલા ગંભીર પેશન્ટની સારવાર અને ફોટા દ્વારા પુરાવાની નોંધણી.",
            "**NCD Hub**: બ્લડ પ્રેશર (HTN), ડાયાબિટીસ (DM) અને મોતિયા (Cataract) ની માસિક તપાસ.",
            "**Stock Register**: દવાઓનો જથ્થો, બેચ નંબર અને એક્સપાયરી ડેટ (Expiry Date) નું મેનેજમેન્ટ."
        ]
    },
    { 
        id: "field-reports", 
        title: "૫. ફિલ્ડ રિપોર્ટ્સ અને ઓપરેશન્સ (Field Reports)", 
        icon: ClipboardList,
        content: [
            "**ઓફિશિયલ રિપોર્ટિંગ (Reporting):**",
            "- **NVBDCP All Report**: નોટિસ ઇશ્યુ કરવા અને નિરીક્ષણના ફોટા અપલોડ કરવાનું પ્લેટફોર્મ.",
            "- **Blood Slide Reports**: સ્ટાફ વાઈઝ માસિક બ્લડ સ્લાઇડ કલેક્શન (Active/Passive) ની સમરી.",
            "- **Breeding Site Report**: હાઉસ ઇન્સ્પેક્શન અને કન્ટેનર સર્વેક્ષણનો ડેટા.",
            "- **Breeding Site Destroyed**: નષ્ટ કરેલા સ્ત્રોતો અને વસૂલ કરેલા દંડની માસિક એન્ટ્રી.",
            "- **Iodine Salt Testing**: દર મહિને ૫૦ ઘરોમાં મીઠાની શુદ્ધતા તપાસી ઓટો-ફિલ કરવાની સુવિધા.",
            "- **Monthly OPD Summary**: મહિનાના અંતે કુલ પેશન્ટ લોડ અને ઇ-સંજીવની (Tele-consultation) ના આંકડા."
        ]
    },
    { 
        id: "regional-mgmt", 
        title: "૬. રિજીયોનલ એસેટ મેનેજમેન્ટ (Asset Management)", 
        icon: MapPinned,
        content: [
            "**ઇન્ફ્રાસ્ટ્રક્ચર ઇન્ડેક્સ (Infrastructure):**",
            "- **Panchayat Worker Register**: ફિલ્ડ વર્કર્સનું હાજરી રજિસ્ટર (Muster Roll) અને માસિક ફાઇનલાઇઝેશન.",
            "- **ATP Planning**: સ્ટાફનો એડવાન્સ ટૂર પ્રોગ્રામ, ડ્યુટી ટાઈિંગ અને એરિયા એસાઇનમેન્ટ.",
            "- **Faliya Management**: ફળિયા વાઈઝ વસ્તી ગણતરી અને પ્રોગ્રેસ બાર.",
            "- **Family Health Register**: ફળિયા મુજબ 'કુટુંબના વડા' (Head of Family) ની ડિરેક્ટરી.",
            "- **Staff Biodata**: સ્ટાફના આધાર, આભા (ABHA) અને ડિજિટલ ડોક્યુમેન્ટ્સનું સુરક્ષિત લોકર.",
            "- **Handicapped Records**: દિવ્યાંગ વ્યક્તિઓના સર્ટિફિકેટ અને ટકાવારી સાથેનો ડેટાબેઝ.",
            "- **Industry's & Chawls**: કારખાના અને ચાલમાં કામ કરતા કામદારોની ગણતરી.",
            "- **School & Anganwadi**: શાળાઓ અને આંગણવાડીમાં બાળકોની ઉંમર મુજબ હાજરી (Enrollment).",
            "- **Wells & Tanks**: પાણીના સ્ત્રોત, લોકેશન (GPS) અને સફાઈના પત્રો (Cleaning Letters)."
        ]
    }
];

export default function UserManualBookPage() {
    const router = useRouter();
    const { settings } = useAppContext();
    const { toast } = useToast();
    const [isGenerating, setIsGenerating] = useState(false);

    const handleDownloadPPT = async () => {
        setIsGenerating(true);
        try {
            const pres = new PptxGenJS();
            pres.layout = 'LAYOUT_WIDE';
            
            const titleSlide = pres.addSlide();
            titleSlide.background = { color: '0F172A' };
            titleSlide.addText("HEALTH TRACK PRO", { 
                x: 0.5, y: 1.5, w: '90%', fontSize: 44, bold: true, color: '3B82F6', align: 'center' 
            });
            titleSlide.addText("OFFICIAL USER MANUAL & SYSTEM STRUCTURE v8.5", { 
                x: 0.5, y: 2.5, w: '90%', fontSize: 24, color: 'FFFFFF', align: 'center' 
            });

            manualSections.forEach(section => {
                const slide = pres.addSlide();
                slide.addText(section.title, { 
                    x: 0.5, y: 0.4, w: '90%', fontSize: 24, bold: true, color: '1E293B' 
                });
                
                let yPos = 1.2;
                section.content.forEach(line => {
                    const isBold = line.startsWith('**');
                    const cleanLine = line.replace(/\*\*/g, '');
                    slide.addText(cleanLine, { 
                        x: 0.7, y: yPos, w: '85%', fontSize: isBold ? 14 : 12, 
                        bold: isBold, color: isBold ? '0F172A' : '475569'
                    });
                    yPos += line.length > 80 ? 0.8 : 0.5;
                });
            });

            await pres.writeFile({ fileName: `AAM_Master_Manual_${settings.aamCentreName}.pptx` });
            toast({ title: "PPTX Downloaded" });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Export Error' });
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownloadWord = () => {
        try {
            let htmlContent = `<html><head><meta charset='utf-8'></head><body><h1>Health Track Pro Manual</h1>`;
            manualSections.forEach(s => {
                htmlContent += `<h2>${s.title}</h2><ul>`;
                s.content.forEach(c => htmlContent += `<li>${c.replace(/\*\*/g, '')}</li>`);
                htmlContent += `</ul>`;
            });
            htmlContent += `</body></html>`;
            const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `AAM_Manual_${settings.aamCentreName}.doc`;
            link.click();
            toast({ title: "Word Document Downloaded" });
        } catch (e) { toast({ variant: 'destructive', title: 'Export Failed' }); }
    };

    return (
        <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 bg-slate-50/30 overflow-x-hidden max-w-full min-h-screen text-left">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-4 text-left">
                    <Button variant="default" size="lg" className="h-12 w-12 p-0 shadow-lg" onClick={() => router.back()}>
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div className="flex flex-col text-left">
                        <h2 className="text-3xl font-black tracking-tighter uppercase text-slate-800 leading-none text-left">માર્ગદર્શિકા પુસ્તક</h2>
                        <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.3em] opacity-60 mt-1 leading-none text-left">STRUCTURE & USER MANUAL v8.5</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <Button 
                        onClick={handleDownloadPPT} 
                        disabled={isGenerating}
                        variant="outline" 
                        className="font-black uppercase tracking-widest border-2 h-12 px-8 bg-white border-primary/20 text-primary hover:bg-primary/5 shadow-sm"
                    >
                        {isGenerating ? <Loader2 className="mr-2 h-5 w-5 animate-spin"/> : <PptIcon className="mr-2 h-5 w-5 text-rose-500"/>} 
                        VISUAL PPTX
                    </Button>
                    <Button 
                        onClick={handleDownloadWord} 
                        className="font-black uppercase tracking-widest shadow-xl shadow-primary/30 h-12 px-10 rounded-2xl"
                    >
                        <Download className="mr-2 h-5 w-5"/> DOWNLOAD FULL BOOK
                    </Button>
                </div>
            </div>

            <div className="max-w-5xl mx-auto space-y-6 text-left">
                <Alert className="bg-slate-900 text-white border-none rounded-3xl p-6 shadow-2xl mb-8">
                    <Sparkles className="h-6 w-6 text-primary animate-pulse" />
                    <div className="ml-4 space-y-1 text-left">
                        <AlertTitle className="text-lg font-black uppercase tracking-tighter leading-none text-left">સિસ્ટમ આર્કિટેક્ચર ગાઈડ</AlertTitle>
                        <AlertDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest text-left">
                            આ પુસ્તકમાં એપ્લિકેશનના તમામ ૫૦+ પેજ અને તેની કાર્યપદ્ધતિ સમજાવવામાં આવી છે.
                        </AlertDescription>
                    </div>
                </Alert>

                <Accordion type="multiple" defaultValue={["abbreviations"]} className="w-full space-y-4 text-left">
                    {manualSections.map((section) => (
                        <Card key={section.id} className="border-none shadow-lg rounded-3xl overflow-hidden bg-white">
                            <AccordionItem value={section.id} className="border-none">
                                <AccordionTrigger className="p-6 hover:no-underline group text-left">
                                    <div className="flex items-center gap-4 text-left">
                                        <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-primary group-hover:text-white transition-all shadow-inner">
                                            <section.icon className="h-6 w-6" />
                                        </div>
                                        <div className="text-left">
                                            <h3 className="text-lg font-black uppercase tracking-tight text-slate-800">{section.title}</h3>
                                            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Full documentation ledger</p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-8 pb-8 pt-2 text-left">
                                    <Separator className="mb-6 opacity-50" />
                                    <div className="space-y-4 text-left">
                                        {section.content.map((line, idx) => {
                                            if (line.startsWith('**')) {
                                                return <p key={idx} className="font-black text-sm text-slate-800 uppercase tracking-tight mt-4 leading-none text-left">{line.replace(/\*\*/g, '')}</p>;
                                            }
                                            if (line.startsWith('- ')) {
                                                return <li key={idx} className="ml-4 list-disc text-slate-600 font-bold text-sm leading-relaxed text-left">{line.replace('- ', '')}</li>;
                                            }
                                            return <p key={idx} className="text-slate-600 font-medium leading-relaxed text-sm text-left">{line}</p>;
                                        })}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Card>
                    ))}
                </Accordion>
            </div>
        </div>
    );
}
