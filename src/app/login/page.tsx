
"use client";

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { useAppContext } from '@/context/app-context';
import { ShieldCheck, LogIn, User, Lock, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';

const authSchema = z.object({
  userId: z.string().min(1, "User ID is required."),
  password: z.string().min(1, "Password is required."),
});

type AuthFormValues = z.infer<typeof authSchema>;

export default function LoginPage() {
  const { login } = useAppContext();
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleAuth = async (values: AuthFormValues) => {
    setIsLoading(true);
    const success = login(values.userId, values.password);

    if (success) {
        toast({ title: 'Access Granted', description: 'Initializing secure session...' });
        router.push('/');
    } else {
        toast({ 
            variant: 'destructive', 
            title: 'Access Denied', 
            description: 'Invalid credentials. Please contact Administrator.' 
        });
        setIsLoading(false);
    }
  };

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { userId: '', password: '' },
  });

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50/50 p-6 overflow-hidden relative">
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(circle, #000 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
      
      <div className="w-full max-w-sm space-y-6 relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="text-center space-y-3">
            <div className="mx-auto bg-slate-800 text-primary rounded-2xl h-16 w-16 flex items-center justify-center mb-4 shadow-2xl ring-4 ring-white">
                <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-black tracking-tighter uppercase text-slate-800">Health Track Pro</h1>
            <p className="text-[9px] font-black text-primary uppercase tracking-[0.3em] opacity-60">Secure Local Terminal v6.4</p>
        </div>

        <Card className="border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[2rem] overflow-hidden bg-white">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAuth)}>
              <CardHeader className="bg-slate-800 text-white p-6 pb-4">
                <CardTitle className="text-lg font-black uppercase tracking-tight">System Login</CardTitle>
                <CardDescription className="text-slate-400 font-bold uppercase text-[8px] tracking-widest mt-1">Official Registry Authentication</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <FormField
                  control={form.control}
                  name="userId"
                  render={({ field }) => (
                    <FormItem className="text-left">
                      <FormLabel className="text-[9px] font-black uppercase text-slate-500 ml-1">Terminal ID</FormLabel>
                      <FormControl>
                        <div className="relative">
                            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input placeholder="admin" {...field} className="h-11 pl-10 font-bold border-2 border-slate-100 focus:border-primary rounded-xl transition-all bg-slate-50/50" />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem className="text-left">
                      <FormLabel className="text-[9px] font-black uppercase text-slate-500 ml-1">Secure Passkey</FormLabel>
                      <FormControl>
                        <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input 
                                type={showPassword ? "text" : "password"} 
                                placeholder="••••••••" 
                                {...field} 
                                className="h-11 pl-10 pr-10 font-bold border-2 border-slate-100 focus:border-primary rounded-xl transition-all bg-slate-50/50" 
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 hover:bg-transparent"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <EyeOff className="h-3.5 w-3.5 text-slate-400" /> : <Eye className="h-3.5 w-3.5 text-slate-400" />}
                            </Button>
                        </div>
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold" />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="bg-slate-50 p-6 flex flex-col gap-4">
                <Button type="submit" className="w-full h-12 font-black uppercase tracking-widest shadow-xl shadow-primary/20 rounded-xl leading-none" disabled={isLoading}>
                   {isLoading ? 'SYNCING...' : 'INITIALIZE HUB'}
                   {!isLoading && <LogIn className="ml-2 h-4 w-4" />}
                </Button>
                <div className="flex items-center gap-3 opacity-20 justify-center w-full">
                    <Separator className="flex-1" />
                    <span className="text-[7px] font-black uppercase tracking-widest whitespace-nowrap">Local Encrypted Engine</span>
                    <Separator className="flex-1" />
                </div>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </div>
    </div>
  );
}
