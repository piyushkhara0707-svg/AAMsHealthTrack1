'use client';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { Sidebar, SidebarContent, SidebarGroup, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarInset, useSidebar, SidebarGroupLabel, SidebarSeparator, SidebarFooter } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { NotebookPen, Bug, Settings, Archive, BookOpen, ClipboardPen, Users, Microscope, Beaker, Store, Edit, School, FileHeart, Trash2, Truck, Accessibility, Presentation, Eye, Briefcase, IdCard, Sparkles, MapPin, CalendarDays, UserCog, Users2, Home, Skull, MessageSquareWarning, Droplet, TestTube, Download, HeartPulse, LogIn, Activity, QrCode, ClipboardCheck, Package, CalendarClock, PlusCircle, MapPinned, ListChecks, Map, ScrollText, Factory, Trash, FileSpreadsheet, UserCheck, CheckCheck, PanelLeft, Pill, Waves, ShieldCheck, Heart, Presentation as PptIcon, FileStack, SearchCheck, ScanLine } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import AppHeader from '@/components/header';
import { AppProvider, useAppContext } from '@/context/app-context';
import { MosquitoIcon } from '@/components/icons';
import { AppLoader } from '@/components/app-loader';
import SetupScreen from './setup-screen';
import LoginPage from './login/page';
import { useEffect } from 'react';
import { WelcomeGuide } from '@/components/welcome-guide';
import { cn } from '@/lib/utils';

function AppLayout({ children }: { children: React.ReactNode }) {
  const { isLoading, isInitialSetup, isAuthenticated, showWelcomeGuide, setShowWelcomeGuide, settings } = useAppContext();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && pathname !== '/login') {
      router.push('/login');
    }
    if (!isLoading && isAuthenticated && pathname === '/login') {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.theme]);

  if (isLoading) {
    return <AppLoader />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }
  
  if (isInitialSetup) {
    return <SetupScreen />;
  }
  
  return (
    <SidebarProvider defaultOpen={true}>
        <Sidebar className="border-r border-slate-200 dark:border-slate-800 shadow-xl">
            <SidebarContent className="bg-white dark:bg-slate-950 px-2 py-4">
                <div className="px-4 mb-6 flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <span className="font-black text-sm uppercase tracking-tighter text-slate-800 dark:text-white">TRACK PRO</span>
                    </div>
                </div>
                <SidebarGroup className="p-0">
                    <SidebarLinks />
                </SidebarGroup>
            </SidebarContent>
            <SidebarFooter className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-3">
                    <div className="flex flex-col gap-1">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none text-left">ACTIVE CENTRE</p>
                        <p className="text-[10px] font-black text-primary uppercase truncate leading-none mt-1 text-left">{settings.aamCentreName}</p>
                    </div>
                    <div className="p-2.5 bg-slate-900 rounded-xl flex items-center gap-2 shadow-inner border border-slate-800">
                        <span className="text-[8px] font-mono font-bold text-blue-100 uppercase leading-none">Local Storage Active</span>
                    </div>
                </div>
            </SidebarFooter>
        </Sidebar>
        <SidebarInset className="min-h-screen flex flex-col bg-slate-50/50 dark:bg-background">
            <AppHeader />
            <main className="flex-1 overflow-auto relative w-full scroll-smooth">
              <div className="w-full min-h-full min-w-[1024px] p-2">
                {children}
              </div>
            </main>
            <WelcomeGuide open={showWelcomeGuide} onClose={() => setShowWelcomeGuide(false)} />
            <Toaster />
        </SidebarInset>
    </SidebarProvider>
  )
}

function SidebarLinks() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    setOpenMobile(false);
  }

  const baseStyle = "mb-1 rounded-xl font-black transition-all active:scale-[0.97] px-3 h-10 flex items-center gap-3 w-full border-2 border-transparent";
  
  const themes = {
    dashboard: "bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800",
    services: "text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100",
    programs: "text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-100",
    registers: "text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-100",
    reports: "text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-100",
    management: "text-slate-600 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-100",
    tools: "text-slate-600 hover:bg-fuchsia-50 hover:text-fuchsia-600 hover:border-fuchsia-100",
    app: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    active: "bg-primary text-white border-primary shadow-lg shadow-primary/20 hover:bg-primary/90"
  };
  
  const registers = [
    { href: '/dengue-register', label: 'Dengue Register', icon: NotebookPen },
    { href: '/dengue-case-investigation', label: 'Dengue Case Record Details', icon: SearchCheck },
    { href: '/malaria-register', label: 'Malaria Register', icon: Bug },
    { href: '/filaria-register', label: 'Filaria Case Register', icon: Beaker },
    { href: '/gambusia-register', label: 'Gambusia Fish Register', icon: Waves },
    { href: '/leprosy-register', label: 'Leprosy Register', icon: FileHeart },
    { href: '/tb-register', label: 'TB Register', icon: FileHeart },
    { href: '/x-ray-management', label: 'X-ray Data Management', icon: ScanLine },
    { href: '/sickle-cell-register', label: 'Sickle Cell Register', icon: FileHeart },
    { href: '/hepatitis-b-register', label: 'Hepatitis B Register', icon: HeartPulse },
    { href: '/animal-bite-register', label: 'Animal Bite Register', icon: Bug },
    { href: '/palliative-care-register', label: 'Palliative Care Register', icon: Pill },
    { href: '/death-register', label: 'Death Register', icon: Skull },
    { href: '/ncd', label: 'Non-Communicable Diseases (NCD)', icon: Eye },
    { href: '/stock-register', label: 'Stock Register', icon: Package },
  ];

  const reports = [
     { href: '/nvbdcp-reports', label: 'NVBDCP All Report', icon: MosquitoIcon },
     { href: '/blood-slide-collection-reports', label: 'Blood Slide Collection Reports', icon: Microscope },
     { href: '/monthly-breeding-site-report', label: 'Breeding Site Report', icon: ClipboardPen },
     { href: '/breeding-site-destroyed', label: 'Breeding Site Destroyed', icon: Trash },
     { href: '/iodine-salt-testing', label: 'Iodine Salt Testing Report', icon: Beaker },
     { href: '/iodine-salt-list', label: 'Saved Salt Records', icon: ListChecks },
     { href: '/screening-at-aam', label: 'Screening at AAM', icon: ClipboardCheck },
     { href: '/monthly-opd-summary', label: 'Monthly OPD & Screening Summary', icon: Activity },
  ];

  const management = [
     { href: '/panchayat-workers', label: 'Panchayat Worker Register', icon: UserCheck },
     { href: '/atp-all-staff', label: 'ATP Planning', icon: CalendarDays },
     { href: '/atp-list', label: 'Saved ATP Records', icon: ListChecks },
     { href: '/order-copies', label: 'Order Copy Register', icon: ScrollText },
     { href: '/area-assignment', label: 'Area Assignment', icon: MapPinned },
     { href: '/faliya-management', label: 'Faliya Management', icon: Map },
     { href: '/industry-population-summary', label: 'Industry Workforce Summary', icon: Factory },
     { href: '/family-health-register', label: 'Family Health Register', icon: Users },
     { href: '/team-members-information', label: 'Team Members Information', icon: Users },
     { href: '/staff-biodata', label: 'Staff Biodata', icon: UserCog },
     { href: '/handicapped-people', label: 'Handicapped People Records', icon: Accessibility },
     { href: '/iec-activity', label: 'IEC Activity at AAM', icon: Presentation },
     { href: '/special-visit', label: 'Special Visit at AAM', icon: Briefcase },
     { href: '/industries-chawls', label: 'Industry & Chawl Information', icon: Store },
     { href: '/shop-information', label: 'Shop Information', icon: Store },
     { href: '/village-places', label: 'AAM Village Places', icon: MapPin },
     { href: '/nearby-aam-phc-info', label: 'Nearby AAM & PHC Info', icon: Home },
     { href: '/wells-and-tanks', label: 'Wells & Tanks', icon: Droplet },
     { href: '/water-samples', label: 'Water Samples & Cleaning', icon: TestTube },
     { href: '/school-anganwadi-information', label: 'School & Anganwadi Information', icon: School },
     { href: '/complaint-box', label: 'Complaint Box', icon: MessageSquareWarning },
     { href: '/distribution', label: 'Distribution', icon: Truck },
  ];

  const services = [
     { href: '/aam-12-services', label: 'AAM 12 Services', icon: HeartPulse },
     { href: '/aam-profile', label: 'AAM Centre Profile', icon: UserCog },
  ];

  const tools = [
      { href: '/notes', label: 'Notes', icon: NotebookPen },
      { href: '/sheets', label: 'Master Sheets', icon: FileSpreadsheet },
      { href: '/presentation-generator', label: 'Stats PPT Generator', icon: PptIcon },
      { href: '/name-list-ppt-generator', label: 'Name List PPT', icon: FileStack },
      { href: '/generate-forms-tools', label: 'Generated Forms & Tools', icon: Edit },
      { href: '/patient-id-cards', label: 'Patient ID Cards', icon: IdCard },
      { href: '/qr-generator', label: 'QR Code Generator', icon: QrCode },
      { href: '/iec-material', label: 'IEC Material', icon: BookOpen },
      { href: '/ai-assistant', label: 'AI Assistant', icon: Sparkles },
  ];

  const appManagement = [
      { href: '/user-management', label: 'User Management', icon: Users2 },
      { href: '/master-download', label: 'Master Download', icon: Download },
      { href: '/archive', label: 'Data Archive', icon: Archive },
      { href: '/settings', label: 'System Setting', icon: Settings },
      { href: '/trash', label: 'Trash / Recovery Hub', icon: Trash2 },
  ];

  const NavItem = ({ item, iconColor, textColor, boxClass }: { item: any, iconColor: string, textColor: string, boxClass: string }) => {
    const isActive = pathname === item.href;
    return (
        <SidebarMenuItem key={item.href}>
            <Link href={item.href} passHref className="w-full">
                <SidebarMenuButton 
                    isActive={isActive} 
                    onClick={handleLinkClick}
                    className={cn(
                        "mb-2.5 rounded-2xl font-black transition-all active:scale-[0.97] px-4 h-12 flex items-center justify-between w-full border-2 shadow-md",
                        isActive ? "bg-gradient-to-r from-slate-900 via-primary to-slate-900 text-white border-primary shadow-2xl ring-4 ring-primary/30 scale-[1.02]" : boxClass
                    )}
                >
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className={cn("p-2.5 rounded-xl transition-transform shadow-sm shrink-0", isActive ? "bg-white text-primary font-bold shadow-md" : iconColor)}>
                            <item.icon className="h-4 w-4 shrink-0" />
                        </div>
                        <span className={cn("truncate text-xs uppercase tracking-tight leading-tight font-black transition-colors", isActive ? "text-white font-black" : textColor)}>
                            {item.label}
                        </span>
                    </div>
                    {isActive && (
                        <span className="shrink-0 bg-white/20 text-white text-[9px] px-2 py-0.5 rounded-full uppercase tracking-widest font-black animate-pulse">
                            ACTIVE
                        </span>
                    )}
                </SidebarMenuButton>
            </Link>
        </SidebarMenuItem>
    );
  };

  const colorPalette = [
    { box: "bg-emerald-200/90 border-emerald-400 hover:bg-emerald-300", icon: "text-emerald-950 bg-emerald-400", text: "text-emerald-950 font-black" },
    { box: "bg-cyan-200/90 border-cyan-400 hover:bg-cyan-300", icon: "text-cyan-950 bg-cyan-400", text: "text-cyan-950 font-black" },
    { box: "bg-amber-200/90 border-amber-400 hover:bg-amber-300", icon: "text-amber-950 bg-amber-400", text: "text-amber-950 font-black" },
    { box: "bg-rose-200/90 border-rose-400 hover:bg-rose-300", icon: "text-rose-950 bg-rose-400", text: "text-rose-950 font-black" },
    { box: "bg-violet-200/90 border-violet-400 hover:bg-violet-300", icon: "text-violet-950 bg-violet-400", text: "text-violet-950 font-black" },
    { box: "bg-teal-200/90 border-teal-400 hover:bg-teal-300", icon: "text-teal-950 bg-teal-400", text: "text-teal-950 font-black" },
    { box: "bg-orange-200/90 border-orange-400 hover:bg-orange-300", icon: "text-orange-950 bg-orange-400", text: "text-orange-950 font-black" },
    { box: "bg-indigo-200/90 border-indigo-400 hover:bg-indigo-300", icon: "text-indigo-950 bg-indigo-400", text: "text-indigo-950 font-black" },
  ];

  return (
      <SidebarMenu className="gap-0">
          <NavItem item={{ href: '/', label: 'DASHBOARD', icon: Home }} iconColor="text-sky-700 bg-sky-200" textColor="text-black font-black" boxClass="bg-sky-100/90 border-sky-300 hover:bg-sky-200" />
          <NavItem item={{ href: '/user-manual', label: 'માર્ગદર્શિકા પુસ્તક', icon: BookOpen }} iconColor="text-indigo-700 bg-indigo-200" textColor="text-black font-black" boxClass="bg-indigo-100/90 border-indigo-300 hover:bg-indigo-200" />
          
          <div className="my-4 px-3 flex items-center gap-2 opacity-40">
            <Separator className="flex-1" />
            <span className="text-[8px] font-black uppercase tracking-[0.3em] whitespace-nowrap text-slate-400">Clinical Pipeline</span>
            <Separator className="flex-1" />
          </div>

          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-rose-600 mb-1 px-3">OFFICIAL SERVICES</SidebarGroupLabel>
          {services.map((item, idx) => {
            const pal = colorPalette[idx % colorPalette.length];
            return <NavItem key={item.href} item={item} iconColor={pal.icon} textColor={pal.text} boxClass={pal.box} />;
          })}
          
          <SidebarSeparator className="my-3 opacity-10" />

          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-indigo-600 mb-1 px-3">OPERATIONAL TASKS</SidebarGroupLabel>
          <NavItem item={{ href: '/upcoming-events', label: 'SCHEDULING HUB', icon: CalendarClock }} iconColor="text-indigo-700 bg-indigo-200" textColor="text-indigo-950 font-black" boxClass="bg-indigo-50/80 border-indigo-300 hover:bg-indigo-100/90" />
          
          <SidebarSeparator className="my-3 opacity-10" />

          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-blue-600 mb-1 px-3">DISEASE REGISTERS</SidebarGroupLabel>
          {registers.map((item, idx) => {
            const pal = colorPalette[idx % colorPalette.length];
            return <NavItem key={item.href} item={item} iconColor={pal.icon} textColor={pal.text} boxClass={pal.box} />;
          })}
          
          <SidebarSeparator className="my-3 opacity-10" />

          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-emerald-600 mb-1 px-3">FIELD REPORTS</SidebarGroupLabel>
          {reports.map((item, idx) => {
            const pal = colorPalette[(idx + 3) % colorPalette.length];
            return <NavItem key={item.href} item={item} iconColor={pal.icon} textColor={pal.text} boxClass={pal.box} />;
          })}
          
          <SidebarSeparator className="my-3 opacity-10" />
          
          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-amber-600 mb-1 px-3">REGIONAL ASSET MGMT</SidebarGroupLabel>
          {management.map((item, idx) => {
            const pal = colorPalette[(idx + 2) % colorPalette.length];
            return <NavItem key={item.href} item={item} iconColor={pal.icon} textColor={pal.text} boxClass={pal.box} />;
          })}
          
          <SidebarSeparator className="my-3 opacity-10" />

          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-fuchsia-600 mb-1 px-3">REGISTER TOOLS</SidebarGroupLabel>
          {tools.map((item, idx) => {
            const pal = colorPalette[(idx + 4) % colorPalette.length];
            return <NavItem key={item.href} item={item} iconColor={pal.icon} textColor={pal.text} boxClass={pal.box} />;
          })}
          
          <SidebarSeparator className="my-3 opacity-10" />
          
          <SidebarGroupLabel className="font-black text-[9px] uppercase tracking-[0.2em] text-slate-600 mb-1 px-3">SYSTEM PARAMETERS</SidebarGroupLabel>
          {appManagement.map((item, idx) => {
            const pal = colorPalette[(idx + 1) % colorPalette.length];
            return <NavItem key={item.href} item={item} iconColor={pal.icon} textColor={pal.text} boxClass={pal.box} />;
          })}
      </SidebarMenu>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Gujarati:wght@400;700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="h-full antialiased bg-white dark:bg-slate-950">
          <AppProvider>
            <AppLayout>
              {children}
            </AppLayout>
          </AppProvider>
      </body>
    </html>
  );
}
