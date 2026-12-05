
'use client';

import { useAppContext } from '@/context/app-context';

/**
 * @fileOverview Local Authentication Interface v6.2
 * Maps local session state to standard AppUser model.
 */

export type AppUser = {
  uid: string;
  email: string;
  role: 'admin' | 'user';
};

export const useAuth = () => {
  const { settings, isAuthenticated } = useAppContext();

  const user: AppUser | null = isAuthenticated && settings.adminProfile ? {
    uid: 'local-uid-' + settings.adminProfile.role.toLowerCase(),
    email: `${settings.adminProfile.role.toLowerCase()}@local.system`,
    role: settings.adminProfile.role.toLowerCase() as 'admin' | 'user',
  } : null;

  return { user, isAuthenticated };
};
