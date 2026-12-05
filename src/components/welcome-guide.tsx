
'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, Clock, ChevronRight, BookOpen } from 'lucide-react';

interface WelcomeGuideProps {
  open: boolean;
  onClose: () => void;
}

export function WelcomeGuide({ open, onClose }: WelcomeGuideProps) {
  const [timeLeft, setTimeLeft] = useState(90); // 1.5 minutes = 90 seconds
  const [canSkip, setCanSkip] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (timeLeft === 0) {
      onClose();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    
    if (timeLeft <= 60 && !canSkip) {
        setCanSkip(true);
    }

    return () => clearInterval(timer);
  }, [open, timeLeft, onClose, canSkip]);

  const progress = (timeLeft / 90) * 100;
  const secondsToSkip = timeLeft > 60 ? timeLeft - 60 : 0;

  return (
    <Dialog open={open} onOpenChange={(val) => {
      if (!val && canSkip) {
        onClose();
      }
    }}>
      <DialogContent className="max-w-3xl border-none shadow-2xl rounded-3xl overflow-hidden p-0 bg-slate-50 [&>button]:hidden">
        <DialogHeader className="bg-slate-800 text-white p-8">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <DialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-2">
                <Sparkles className="text-primary h-6 w-6 animate-pulse" /> Important Suggestion
              </DialogTitle>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">महत्वपूर्ण सुझाव | મહત્વપૂર્ણ સૂચન</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="relative h-12 w-12 flex items-center justify-center">
                <Clock className="h-8 w-8 text-primary opacity-20" />
                <span className="absolute font-black text-xs text-primary">{timeLeft}s</span>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="p-0 max-h-[65vh] overflow-y-auto scrollbar-hide">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x border-b">
            {/* English Section */}
            <div className="p-6 space-y-4">
              <Badge variant="outline" className="font-black text-[9px] uppercase tracking-widest border-primary/20 text-primary bg-primary/5">English Guide</Badge>
              <p className="text-[11px] font-bold text-slate-600 leading-relaxed uppercase tracking-tight">To use the application effectively, please add information in this order:</p>
              <ul className="space-y-2">
                <StepItem num="1" text="Staff Information" />
                <StepItem num="2" text="Faliya Information" />
                <StepItem num="3" text="Faliya wise Population (M/F)" />
                <StepItem num="4" text="Chawl Information" />
              </ul>
              <div className="pt-2 border-t border-dashed">
                <p className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                  <BookOpen className="h-3 w-3"/> For more information please visit User Manual page in sidebar
                </p>
              </div>
            </div>

            {/* Hindi Section */}
            <div className="p-6 space-y-4 bg-white/50">
              <Badge variant="outline" className="font-black text-[9px] uppercase tracking-widest border-accent/20 text-accent bg-accent/5">हिंदी गाइड</Badge>
              <p className="text-[11px] font-bold text-slate-600 leading-relaxed uppercase tracking-tight">एप्लिकेशन का कुशलतापूर्वक उपयोग करने के लिए, कृपया इस क्रम में जानकारी भरें:</p>
              <ul className="space-y-2">
                <StepItem num="1" text="स्टाफ की जानकारी" />
                <StepItem num="2" text="फलिया की जानकारी" />
                <StepItem num="3" text="फलिया वार पुरुष/महिला जनसंख्या" />
                <StepItem num="4" text="चॉल की जानकारी" />
              </ul>
              <div className="pt-2 border-t border-dashed">
                <p className="text-[10px] font-black text-accent uppercase flex items-center gap-1">
                  <BookOpen className="h-3 w-3"/> अधिक जानकारी के लिए कृपया साइडबार में यूजर मैनुअल पेज पर जाएं।
                </p>
              </div>
            </div>

            {/* Gujarati Section */}
            <div className="p-6 space-y-4">
              <Badge variant="outline" className="font-black text-[9px] uppercase tracking-widest border-blue-200 text-blue-600 bg-blue-50">ગુજરાતી માર્ગદર્શિકા</Badge>
              <p className="text-[11px] font-bold text-slate-600 leading-relaxed uppercase tracking-tight">એપ્લિકેશનનો અસરકારક ઉપયોગ કરવા માટે, કૃપા કરીને આ ક્રમમાં માહિતી ઉમેરો:</p>
              <ul className="space-y-2">
                <StepItem num="1" text="સ્ટાફની માહિતી" />
                <StepItem num="2" text="ફળિયાની માહિતી" />
                <StepItem num="3" text="ફળિયા મુજબ પુરુષ/સ્ત્રીની વસ્તી" />
                <StepItem num="4" text="ચાલની માહિતી" />
              </ul>
              <div className="pt-2 border-t border-dashed">
                <p className="text-[10px] font-black text-blue-600 uppercase flex items-center gap-1">
                  <BookOpen className="h-3 w-3"/> વધુ માહિતી માટે કૃપા કરીને સાઇડબારમાં યુઝર મેન્યુઅલ પેજની મુલાકાત લો.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-100 flex flex-col gap-2">
          <div className="flex justify-between items-center px-2 h-10">
            {canSkip ? (
              <>
                <span className="text-[9px] font-black uppercase text-green-600 tracking-widest flex items-center gap-1 animate-pulse">
                  <ChevronRight className="h-3 w-3"/> Skip is now available
                </span>
                <Button 
                  variant="default" 
                  size="sm" 
                  onClick={onClose} 
                  className="h-8 text-[10px] font-black uppercase shadow-lg shadow-primary/20 px-6 rounded-xl transition-all hover:scale-105 active:scale-95"
                >
                  SKIP / समझ गया
                </Button>
              </>
            ) : (
              <>
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                  Skip available in {secondsToSkip} seconds...
                </span>
                <Button disabled variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase opacity-20">
                  PLEASE WAIT...
                </Button>
              </>
            )}
          </div>
          <Progress value={progress} className="h-1.5 bg-slate-200" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StepItem({ num, text }: { num: string, text: string }) {
  return (
    <li className="flex items-start gap-2 group">
      <span className="flex-shrink-0 h-5 w-5 rounded-full bg-slate-800 text-white text-[10px] font-black flex items-center justify-center group-hover:bg-primary transition-colors">{num}</span>
      <span className="text-[11px] font-black text-slate-700 uppercase tracking-tighter leading-tight pt-0.5">{text}</span>
    </li>
  );
}

    