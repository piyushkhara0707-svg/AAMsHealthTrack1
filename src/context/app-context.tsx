'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { 
  AppSettings, Faliya, StaffMember, AshaWorker, Patient, UpcomingProgram, 
  MalariaSlideReport, MalariaReport, DengueReport, LeprosyReport, 
  OPDMonthlySummary, ScreeningReport, Note, SheetRecord, IECActivity, AtpEntry, NvbdcpNotice, 
  NvbdcpNoticePhoto, LeprosySuspect, GeneratedForm, StockEntry, SavedServiceEntry, 
  OrderCopy, IodineSaltReport, SaltBrandSetting, TbSuspect, Industry, Chawl, Shop, 
  HandicappedPerson, CataractPatient, DeathRecord, BreedingSiteDestroyedEntry,
  School, Anganwadi, AnimalBiteReport, PanchayatWorker, BreedingSiteReport, BreedingSiteMuster,
  PalliativePatient, FishRelease, AamProfile, DengueCaseInvestigation, XraySessionRecord,
  TbReferralReport, MdaRecord, AdminProfile, Complaint, MedicalRecord
} from '@/lib/types';

/**
 * @fileOverview Local-First Application Context v6.2
 * Removed all Email-based Authentication and Cloud Sync.
 * Data resides 100% in Device Local Storage.
 */

export const CURRENT_DATA_VERSION = 6;

interface AppContextType {
  settings: AppSettings;
  isLoading: boolean;
  isInitialSetup: boolean;
  isAuthenticated: boolean;
  login: (userId: string, pass: string) => boolean;
  logout: () => void;
  updateSettings: (updater: React.SetStateAction<AppSettings>) => void;
  updateFaliyas: (updater: React.SetStateAction<Faliya[]>) => void;
  updateStaff: (updater: React.SetStateAction<StaffMember[]>) => void;
  updateAshaWorkers: (updater: React.SetStateAction<AshaWorker[]>) => void;
  updateDenguePatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateMalariaPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateLeprosyPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateTbPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateDeathRecords: (updater: React.SetStateAction<DeathRecord[]>) => void;
  updateDengueReports: (updater: React.SetStateAction<DengueReport[]>) => void;
  updateMalariaReports: (updater: React.SetStateAction<MalariaReport[]>) => void;
  updateLeprosyReports: (updater: React.SetStateAction<LeprosyReport[]>) => void;
  updateTbSuspects: (updater: React.SetStateAction<TbSuspect[]>) => void;
  updateIecActivities: (updater: React.SetStateAction<IECActivity[]>) => void;
  updateStockEntries: (updater: React.SetStateAction<StockEntry[]>) => void;
  updateNotes: (updater: React.SetStateAction<Note[]>) => void;
  updateUpcomingPrograms: (updater: React.SetStateAction<UpcomingProgram[]>) => void;
  updateAtpEntries: (updater: React.SetStateAction<AtpEntry[]>) => void;
  updateGeneratedForms: (updater: React.SetStateAction<GeneratedForm[]>) => void;
  updateSickleCellPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateHepatitisBPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateAnimalBitePatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateFilariaPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updateCataractPatients: (updater: React.SetStateAction<Patient[]>) => void;
  updatePalliativePatients: (updater: React.SetStateAction<PalliativePatient[]>) => void;
  updateMalariaSlides: (updater: React.SetStateAction<MalariaSlideReport[]>) => void;
  updateOpdSummaries: (updater: React.SetStateAction<OPDMonthlySummary[]>) => void;
  updateScreeningReports: (updater: React.SetStateAction<ScreeningReport[]>) => void;
  updateDengueCaseInvestigations: (updater: React.SetStateAction<DengueCaseInvestigation[]>) => void;
  updateMdaRecords: (updater: React.SetStateAction<MdaRecord[]>) => void;
  updateXraySessions: (updater: React.SetStateAction<XraySessionRecord[]>) => void;
  updateIodineSaltReports: (updater: React.SetStateAction<IodineSaltReport[]>) => void;
  updateSaltBrandSettings: (updater: React.SetStateAction<SaltBrandSetting[]>) => void;
  updateBreedingSiteDestroyedEntries: (updater: React.SetStateAction<BreedingSiteDestroyedEntry[]>) => void;
  updateBreedingSiteReports: (updater: React.SetStateAction<BreedingSiteReport[]>) => void;
  updateBreedingSiteMusters: (updater: React.SetStateAction<BreedingSiteMuster[]>) => void;
  updatePanchayatWorkersMaster: (updater: React.SetStateAction<PanchayatWorker[]>) => void;
  updateTbReferralReports: (updater: React.SetStateAction<TbReferralReport[]>) => void;
  updateFishReleases: (updater: React.SetStateAction<FishRelease[]>) => void;
  updateSheets: (updater: React.SetStateAction<SheetRecord[]>) => void;
  updateAam12Services: (updater: React.SetStateAction<SavedServiceEntry[]>) => void;
  updateAnimalBiteReports: (updater: React.SetStateAction<AnimalBiteReport[]>) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const defaultSettings: AppSettings = {
  dataVersion: CURRENT_DATA_VERSION,
  aamCentreId: null,
  aamCentreName: '',
  phcName: '',
  districtName: '',
  districtHospitalName: '',
  faliyas: [],
  staff: [],
  ashaWorkers: [],
  denguePatients: [],
  malariaPatients: [],
  leprosyPatients: [],
  tbPatients: [],
  sickleCellPatients: [],
  hepatitisBPatients: [],
  animalBitePatients: [],
  filariaPatients: [],
  palliativePatients: [],
  deathRecords: [],
  notes: [],
  malariaSlides: [],
  opdSummaries: [],
  screeningReports: [],
  iecActivities: [],
  upcomingPrograms: [],
  atpEntries: [],
  dengueReports: [],
  malariaReports: [],
  leprosyReports: [],
  tbSuspects: [],
  generatedForms: [],
  stockEntries: [],
  cataractPatients: [],
  dengueCaseInvestigations: [],
  mdaRecords: [],
  xraySessions: [],
  iodineSaltReports: [],
  saltBrandSettings: [],
  breedingSiteDestroyedEntries: [],
  breedingSiteReports: [],
  breedingSiteMusters: [],
  panchayatWorkersMaster: [],
  tbReferralReports: [],
  fishReleases: [],
  sheets: [],
  aam12Services: [],
  animalBiteReports: [],
};

const getInitialState = (): AppSettings => {
    if (typeof window === 'undefined') return defaultSettings;
    const savedCentreId = localStorage.getItem('active_centre_id');
    if (!savedCentreId) return defaultSettings;
    const cacheKey = `app_cache_${savedCentreId}`;
    const cachedData = localStorage.getItem(cacheKey);
    let initialSettings = { ...defaultSettings, aamCentreId: savedCentreId };
    if (cachedData) {
        try { initialSettings = { ...initialSettings, ...JSON.parse(cachedData) }; } catch (e) {}
    }
    return initialSettings;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(getInitialState);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const authStatus = localStorage.getItem('localIsAuthenticated');
    if (authStatus === 'true') {
        setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, []);
  
  useEffect(() => {
    if (settings.aamCentreId) {
        localStorage.setItem(`app_cache_${settings.aamCentreId}`, JSON.stringify(settings));
    }
  }, [settings]);

  const updateSettings = useCallback((updater: React.SetStateAction<AppSettings>) => {
    setSettings(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next.aamCentreId) {
        localStorage.setItem('active_centre_id', next.aamCentreId);
      }
      return next;
    });
  }, []);

  const createCollectionUpdater = <T extends { id: string }>(stateKey: keyof AppSettings) => useCallback(
    (updater: React.SetStateAction<T[]>) => {
      setSettings(prev => {
        const currentData = (prev[stateKey] as T[]) || [];
        const newData = typeof updater === 'function' ? (updater as (prevState: T[]) => T[])(currentData) : updater;
        return { ...prev, [stateKey]: newData };
      });
    },
    []
  );

  const login = (userId: string, pass: string) => {
    if ((userId === 'admin' && pass === 'admin') || (userId === 'user' && pass === 'user')) {
      const role = userId === 'admin' ? 'Admin' : 'User';
      const profile = { name: role, designation: role, role: role as 'Admin'|'User', photo: '' };
      localStorage.setItem('localIsAuthenticated', 'true');
      localStorage.setItem('admin_profile', JSON.stringify(profile));
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem('localIsAuthenticated');
    localStorage.removeItem('active_centre_id');
    localStorage.removeItem('admin_profile');
    setIsAuthenticated(false);
    setSettings(defaultSettings);
  };

  return (
    <AppContext.Provider value={{
      settings, isLoading, isInitialSetup: !settings.aamCentreId, isAuthenticated, login, logout, updateSettings,
      updateFaliyas: createCollectionUpdater<Faliya>('faliyas'),
      updateStaff: createCollectionUpdater<StaffMember>('staff'),
      updateAshaWorkers: createCollectionUpdater<AshaWorker>('ashaWorkers'),
      updateDenguePatients: createCollectionUpdater<Patient>('denguePatients'),
      updateMalariaPatients: createCollectionUpdater<Patient>('malariaPatients'),
      updateLeprosyPatients: createCollectionUpdater<Patient>('leprosyPatients'),
      updateTbPatients: createCollectionUpdater<Patient>('tbPatients'),
      updateDeathRecords: createCollectionUpdater<DeathRecord>('deathRecords'),
      updateDengueReports: createCollectionUpdater<DengueReport>('dengueReports'),
      updateMalariaReports: createCollectionUpdater<MalariaReport>('malariaReports'),
      updateLeprosyReports: createCollectionUpdater<LeprosyReport>('leprosyReports'),
      updateTbSuspects: createCollectionUpdater<TbSuspect>('tbSuspects'),
      updateIecActivities: createCollectionUpdater<IECActivity>('iecActivities'),
      updateStockEntries: createCollectionUpdater<StockEntry>('stockEntries'),
      updateNotes: createCollectionUpdater<Note>('notes'),
      updateUpcomingPrograms: createCollectionUpdater<UpcomingProgram>('upcomingPrograms'),
      updateAtpEntries: createCollectionUpdater<AtpEntry>('atpEntries'),
      updateGeneratedForms: createCollectionUpdater<GeneratedForm>('generatedForms'),
      updateSickleCellPatients: createCollectionUpdater<Patient>('sickleCellPatients'),
      updateHepatitisBPatients: createCollectionUpdater<Patient>('hepatitisBPatients'),
      updateAnimalBitePatients: createCollectionUpdater<Patient>('animalBitePatients'),
      updateFilariaPatients: createCollectionUpdater<Patient>('filariaPatients'),
      updateCataractPatients: createCollectionUpdater<Patient>('cataractPatients'),
      updatePalliativePatients: createCollectionUpdater<PalliativePatient>('palliativePatients'),
      updateMalariaSlides: createCollectionUpdater<MalariaSlideReport>('malariaSlides'),
      updateOpdSummaries: createCollectionUpdater<OPDMonthlySummary>('opdSummaries'),
      updateScreeningReports: createCollectionUpdater<ScreeningReport>('screeningReports'),
      updateDengueCaseInvestigations: createCollectionUpdater<DengueCaseInvestigation>('dengueCaseInvestigations'),
      updateMdaRecords: createCollectionUpdater<MdaRecord>('mdaRecords'),
      updateXraySessions: createCollectionUpdater<XraySessionRecord>('xraySessions'),
      updateIodineSaltReports: createCollectionUpdater<IodineSaltReport>('iodineSaltReports'),
      updateSaltBrandSettings: createCollectionUpdater<SaltBrandSetting>('saltBrandSettings'),
      updateBreedingSiteDestroyedEntries: createCollectionUpdater<BreedingSiteDestroyedEntry>('breedingSiteDestroyedEntries'),
      updateBreedingSiteReports: createCollectionUpdater<BreedingSiteReport>('breedingSiteReports'),
      updateBreedingSiteMusters: createCollectionUpdater<BreedingSiteMuster>('breedingSiteMusters'),
      updatePanchayatWorkersMaster: createCollectionUpdater<PanchayatWorker>('panchayatWorkersMaster'),
      updateTbReferralReports: createCollectionUpdater<TbReferralReport>('tbReferralReports'),
      updateFishReleases: createCollectionUpdater<FishRelease>('fishReleases'),
      updateSheets: createCollectionUpdater<SheetRecord>('sheets'),
      updateAam12Services: createCollectionUpdater<SavedServiceEntry>('aam12Services'),
      updateAnimalBiteReports: createCollectionUpdater<AnimalBiteReport>('animalBiteReports'),
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) throw new Error('useAppContext must be used within an AppProvider');
  return context;
}
