'use client';

import { NotebookPen, PanelLeft, Sparkles, Search as SearchIcon, Loader2, Home, ShieldPlus, LogOut, Sun, Moon, Bell, User } from 'lucide-react';
import Link from 'next/link';
import { SidebarTrigger } from './ui/sidebar';
import { useSidebar } from '@/hooks/use-app-sidebar';
import { Button } from './ui/button';
import { useAppContext } from '@/context/app-context';
import { useState, useEffect } from 'react';
import { Command, CommandDialog, CommandEmpty, CommandInput, CommandGroup, CommandItem, CommandList } from './ui/command';
import { useToast } from '@/hooks/use-toast';
import { generateFormFields, GenerateFormFieldsOutput } from '@/ai/flows/generate-form-fields';
import { useRouter, usePathname } from 'next/navigation';
import { NotificationBell } from './notification-bell';
import { cn } from '@/lib/utils';
import { AdminProfileCard } from './admin-profile-card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Separator } from './ui/separator';


export const AskGeminiSearch = ({ isHomePage = false }: { isHomePage?: boolean }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [response, setResponse] = useState<GenerateFormFieldsOutput['fields']>([]);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setIsOpen((open) => !open)
            }
        }
        document.addEventListener("keydown", down)
        return () => document.removeEventListener("keydown", down)
    }, [])

    const handleSearch = async (newQuery: string) => {
        if (newQuery === query) return;
        setQuery(newQuery);
        
        if (!newQuery || newQuery.length < 3) {
            setResponse([]);
            return;
        }

        setIsLoading(true);
        const debounceTimer = setTimeout(async () => {
            try {
                const result = await generateFormFields({ description: newQuery });
                setResponse(result.fields);
            } catch (error: any) {
                console.error("AI Fetch Error:", error);
                if (error.message?.includes('429')) {
                    toast({ 
                        variant: 'destructive', 
                        title: 'Quota Limit Exceeded', 
                        description: 'Please wait a moment before searching again.' 
                    });
                }
            } finally {
                setIsLoading(false);
            }
        }, 1000); // 1s debounce to save quota

        return () => clearTimeout(debounceTimer);
    };
    
    const handleSelect = (link: string) => {
        setIsOpen(false);
        setQuery('');
        setResponse([]);
        router.push(link);
    }

    return (
        <>
            <Button 
                variant={isHomePage ? "outline" : "ghost"} 
                size={isHomePage ? "default" : "icon"}
                onClick={() => setIsOpen(true)} 
                className={cn(
                    "text-muted-foreground transition-all duration-300",
                    isHomePage ? "w-full justify-between h-14 text-base border-2 shadow-sm rounded-2xl bg-white dark:bg-slate-950 px-6" : "h-10 w-10 rounded-full hover:bg-primary/10"
                )}
            >
                {isHomePage ? (
                    <>
                        <div className="flex items-center gap-3">
                            <Sparkles className="h-5 w-5 text-primary" />
                            <span className="font-bold">Ask Gemini anything...</span>
                        </div>
                        <kbd className="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
                            <span className="text-xs">⌘</span>K
                        </kbd>
                    </>
                ) : (
                    <SearchIcon className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                )}
            </Button>
            <CommandDialog open={isOpen} onOpenChange={setIsOpen}>
                <CommandInput 
                    placeholder="Type a command or search..." 
                    value={query}
                    onValueChange={handleSearch}
                />
                <CommandList className="scrollbar-hide">
                    {isLoading && <div className="p-4 text-sm flex items-center justify-center"><Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />Thinking...</div>}
                    {!isLoading && response.length === 0 && query.length > 2 && <CommandEmpty>No results found.</CommandEmpty>}
                    <CommandGroup heading="Intelligent Suggestions">
                        {response.map((item) => (
                           <CommandItem key={item.link} onSelect={() => handleSelect(item.link)} value={item.text} className="cursor-pointer py-3">
                             <SearchIcon className="mr-3 h-4 w-4 text-primary" />
                             <span className="font-medium">{item.text}</span>
                           </CommandItem>
                        ))}
                    </CommandGroup>
                </CommandList>
            </CommandDialog>
        </>
    )
}


const AppHeader = () => {
    const { isMobile } = useSidebar();
    const { settings, updateSettings } = useAppContext();
    const router = useRouter();
    const pathname = usePathname();

    const toggleTheme = () => {
        const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
        updateSettings(prev => ({ ...prev, theme: newTheme }));
    };

  return (
    <header className="border-b bg-background/95 backdrop-blur-sm h-16 flex items-center justify-between px-4 md:px-8 sticky top-0 z-40 w-full shadow-sm border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
            {isMobile && (
              <SidebarTrigger>
                <PanelLeft className="h-5 w-5" />
              </SidebarTrigger>
            )}
            {!isMobile && (
                <Link href="/" className="flex items-center gap-2 font-bold tracking-tight font-headline mr-2">
                    <ShieldPlus className="h-6 w-6 text-primary" />
                    <span className="hidden sm:inline text-slate-800 dark:text-white uppercase tracking-tighter">Health Track Pro</span>
                </Link>
            )}
            <Button 
                variant="ghost" 
                size="icon" 
                className={cn("h-10 w-10 rounded-full transition-colors", pathname === '/' ? "bg-primary/10 text-primary" : "text-slate-500")}
                onClick={() => router.push('/')}
                title="Go to Dashboard"
            >
                <Home className="h-5 w-5" />
            </Button>
        </div>

        <div className="flex items-center gap-1 md:gap-3">
            <AskGeminiSearch />
            
            <Separator orientation="vertical" className="h-6 mx-1 bg-slate-200 dark:bg-slate-700" />
            
            <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleTheme}
                className="h-10 w-10 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                title={settings.theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
                {settings.theme === 'dark' ? (
                    <Sun className="h-5 w-5 text-amber-400" />
                ) : (
                    <Moon className="h-5 w-5 text-slate-600" />
                )}
            </Button>

            <NotificationBell />
            
            <div className="pl-1">
                <AdminProfileCard />
            </div>
        </div>
    </header>
  );
};

export default AppHeader;