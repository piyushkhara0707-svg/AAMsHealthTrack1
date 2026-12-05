
export type UpcomingProgram = {
    id: string;
    name: string;
    startDate: string;
    endDate?: string;
    category: 'Active Program' | 'Upcoming Program';
    media?: MediaItem[];
};

export type Reminder = {
    id: string;
    name: string;
    remindDate: string;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
};

export type CellStyle = {
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    fontSize?: string;
    fontFamily?: string;
    align?: 'left' | 'center' | 'right';
    valign?: 'top' | 'middle' | 'bottom';
    color?: string;
    bg?: string;
    border?: boolean;
};

export type SheetRecord = {
    id: string;
    title: string;
    data: Record<number, Record<number, string | number>>;
    styles?: Record<string, CellStyle>; 
    colWidths?: Record<number, number>;
    rowHeights?: Record<number, number>;
    createdAt: string;
    updatedAt: string;
    aamCentreId: string;
};

export type AtpEntry = {
    id: string; 
    staffId: string;
    staffName: string; 
    staffRole: string; 
    date: string; 
    faliya?: string;
    work?: string[];
    workLabels?: string[]; 
    time?: string;
    remarks?: string;
};

export type MediaItem = {
    id: string;
    type: 'image' | 'video';
    dataUrl: string;
    caption?: string;
    updatedAt: string;
    progress?: number;
};

export type OrderCopy = {
    id: string;
    programName: string;
    date: string;
    photos: MediaItem[];
    remarks?: string;
    createdAt: string;
    aamCentreId: string;
};

export type MdaRecord = {
    id: string;
    date: string;
    faliyaName: string;
    decCount: number;
    albendazoleCount: number;
    totalBeneficiaries: number;
    photos: MediaItem[];
    remarks?: string;
    year: number;
    month: number;
    createdAt: string;
    aamCentreId: string;
};

export type ManualStaff = {
  id: string;
  name: string;
  designation: string;
  present: boolean;
};

export type AamStaff = {
  id: string;
  originalId: string; 
  name: string;
  shortName?: string;
  role: StaffRole;
  workingSince: string;
  profilePhoto?: string;
  contactNumbers?: string[];
}

export type MedicalOfficer = {
  id: string;
  name: string;
  shortName?: string;
  salutation: Salutation;
  photo?: string;
  contactNumber: string;
  serviceStartDate: string;
  serviceEndDate?: string;
};

export type AyushMedicalOfficer = MedicalOfficer;

export type Salutation = "Sir" | "Madam";

export type AdminProfile = {
    name: string;
    shortName?: string;
    designation: string;
    role: 'Admin' | 'User';
    photo: string;
};

export type SavedServiceEntry = {
    id: string;
    serviceId: number;
    serviceName: string;
    date: string;
    details: string;
    photos: string[];
};

export type HepatitisBContact = {
    id: string;
    primaryPatientId: string;
    name: string;
    relation: string;
    dateOfBirth: string;
    age: number;
    gender: Gender;
    mobile: string;
    vaccineTaken: 'Yes' | 'No';
    reasonNotTaken?: 'Under 5 Years' | 'ANC' | 'PNC' | 'Refused' | 'Out of Town' | string;
    firstDoseDate?: string;
    certificateUri?: string;
}

export type AamProfile = {
  id: string;
  name: string;
  aamCentreId: string;
  population: {
    male: number;
    female: number;
  };
  buildingPhotos: MediaItem[];
  teamPhotos: MediaItem[];
  mapPhotos: MediaItem[];
  location: { latitude: string; longitude: string };
  phc: { name: string; location: { latitude: string; longitude: string } };
  districtName: string;
  stateName: string;
  mapPdf: string;
  staff: AamStaff[];
  anganwadiCenters: AnganwadiCenter[];
  schools: School[];
  industries: Industry[];
  chawls: Chawl[];
  medicalOfficers: MedicalOfficer[];
  ayushMedicalOfficers: AyushMedicalOfficer[];
  faliyas: Faliya[];
};

export type StaffRole = 'MPHW' | 'ANM' | 'CHO' | 'MTS' | 'ASHA';


export type AnganwadiCenter = {
  id: string;
  name: string;
  worker: AnganwadiWorker;
  helper: AnganwadiWorker;
};

export type AnganwadiWorker = {
  id: string;
  name: string;
  contact: string;
};

export type Table7Form = {
  id: string;
  studentName: string;
  schoolName: string;
  schoolAddress?: string;
  fatherName?: string;
  age?: string;
  sex?: string;
  presentAddress?: string;
  permanentAddress?: string;
  ictDate: string;
  movementHistory?: {
    village?: string;
    districtState?: string;
    ageFrom?: string;
    ageTo?: string;
  }[];
  decConsumptionDates?: string[];
};

export type TASProgram = {
    year: number;
    schoolSurveys: TASSchoolSurvey[];
};

export type TASSchoolSurvey = {
    id: string;
    schoolName: string;
    surveyDate: string;
    totalChildren: number;
    standardWiseTotal: { standard: string; total: number }[];
    students: TASStudent[];
};

export type TASStudent = {
    id: string;
    name: string;
    age: number;
    gender: Gender;
    address: string;
    result: 'Positive' | 'Negative';
    photos?: MediaItem[];
    familyMembers?: TASSurveyFamilyMember[];
    filariaPositiveFormFilled?: boolean;
    table7FormFilled?: boolean;
    nbsCollected?: 'Yes' | 'No';
    nbsResult?: 'Positive' | 'Negative' | 'Pending';
};

export type TASSurveyFamilyMember = {
    id: string;
    name: string;
    age: number;
    gender: Gender;
    address: string;
    nbsCollected?: 'Yes' | 'No';
    nbsResult?: 'Positive' | 'Negative' | 'Pending';
};


export type IECActivity = {
    id: string;
    title: string;
    date: string;
    time: string;
    place: string;
    faliyaName: string;
    generatedAddress: string;
    participants: number;
    information: string;
    media?: MediaItem[];
    presentStaff?: {
        roles: string[];
        manualStaff: ManualStaff[];
    };
    createdAt: string;
    aamCentreId: string;
    aamCentreName: string;
};


export type DengueReport = {
  id: string; 
  year: number;
  month: number;
  casesFound: boolean;
  patientIds?: string[];
  aamCentreId: string;
  aamCentreName: string;
};

export type OPDCaseCount = {
  male: number;
  female: number;
};

export type OPDDiseaseSummary = {
  newCases: OPDCaseCount;
  followUp: OPDCaseCount;
};

export type NCDScreeningSummary = {
    screened: OPDCaseCount;
    cumulative: OPDCaseCount;
};

export type OPDMonthlySummary = {
    id: string;
    year: number;
    month: number;
    diseaseSummaries: {
        [disease: string]: OPDDiseaseSummary;
    };
    teleConsultation: OPDCaseCount;
    ncdScreening?: {
        [disease: string]: NCDScreeningSummary;
    };
};

export type ScreeningReport = {
    id: string;
    year: number;
    month: number;
    programData: {
        [program: string]: {
            screened: OPDCaseCount;
            cumulative: OPDCaseCount;
        }
    };
    aamCentreId: string;
    aamCentreName: string;
};

export type PatientStatus = 'New' | 'Cured' | 'In Treatment' | 'Under Treatment' | 'On Treatment' | 'Old' | 'Defaulted' | 'RFT' | 'Treatment On Hold' | 'Not Taken' | 'Death';

export type LPEPContact = {
    id: string;
    srNo: number;
    name: string;
    age: number;
    gender: Gender;
    doseStatus: 'Rifampicin 150 Mg' | 'Rifampicin 300 Mg' | 'Rifampicin 450 Mg' | 'Rifampicin 600 Mg' | 'Refuse' | 'Under 2 year' | 'ANC' | 'PNC' | 'Already Contact' | 'Out of Town' | 'Unknown' | 'Old Patient' | 'Other';
    oldPatientYear?: string;
    otherReason?: string;
};

export type AnimalBiteDetails = {
    animal: 'Dog' | 'Cat' | 'Monkey' | 'Snake' | 'Scorpion' | 'Other';
    otherAnimal?: string;
    incidentDate: string;
    injuryType: 'Category I' | 'Category II' | 'Category III';
    dogType?: 'Pet' | 'Stray' | 'Unknown';
    vaccinationStatus?: string;
    outcome?: {
        status: string;
        date?: string;
    };
};

export type StockEntry = {
  id: string;
  date: string;
  medicineName: string;
  receivedFrom: string;
  billNo: string;
  quantityReceived: number;
  batchNo: string;
  cost: number;
  mfdDate: string;
  expDate: string;
  mfgCompName: string;
  issuedTo: string;
  openingBalance: number;
  quantityIssued: number;
  closingBalance: number;
  receiverSignature?: string;
  remarks?: string;
  year: number;
  month: number;
  aamCentreId: string;
  aamCentreName: string;
};

export type TbSuspect = {
    id: string;
    srNoMonthly: number;
    srNoYearly: number;
    srNoFinancial: number;
    date: string; 
    name: string;
    age: number;
    gender: Gender;
    specimenName: string; 
    faliya: string;
    address: string;
    symptoms: string[]; 
    coughDays?: number;
    result: 'Positive' | 'Negative' | 'Pending';
    remarks?: string;
    aamCentreId: string;
    createdAt: string;
};

export type TbReferralReport = {
    id: string;
    year: number;
    month: number;
    sputumTotal: number;
    suspectsReferred: number;
    aamCentreId: string;
    updatedAt: string;
};

export type BreedingSiteDestroyedEntry = {
    id: string;
    year: number;
    month: number;
    containersScreened: number;
    positiveFound: number;
    noticesIssued: number;
    fineAmount: number;
    remarks?: string;
    aamCentreId: string;
    updatedAt: string;
};

export type BreedingSiteMuster = {
    id: string; 
    year: number;
    month: number;
    attendanceData: Record<string, Record<string, string>>; 
    workers: PanchayatWorker[];
    finalized: boolean;
    finalizedAt?: string;
};

export type PalliativeCondition = 'Cancer' | 'End-stage Organ Failure' | 'Neurological Condition' | 'HIV/AIDS' | 'Advanced Chronic Illness' | 'Other';

export type PalliativePatient = {
    id: string;
    name: string;
    dateOfBirth: string;
    age: number;
    gender: Gender;
    address: string;
    mobile: string;
    condition: PalliativeCondition;
    otherConditionDetails?: string;
    durationYears: number;
    durationMonths: number;
    treatmentStatus: 'On Treatment' | 'Not on Treatment';
    hasComorbidity: boolean;
    comorbidityDetails?: string;
    latitude?: string;
    longitude?: string;
    photo?: string;
    followUpPhotos?: MediaItem[];
    status: 'Active' | 'Death';
    deathDate?: string;
    records?: MedicalRecord[];
    aamCentreId: string;
    aamCentreName: string;
    createdAt: string;
};

export type FishFollowUp = {
    id: string;
    date: string;
    fishStatus: 'Alive' | 'Dead' | 'Washed Away' | 'Not Found';
    waterStatus: 'Available' | 'Dried Up' | 'Overflowing' | 'Muddy';
    inspectorName: string;
    remarks?: string;
};

export type FishRelease = {
    id: string;
    releaseDate: string;
    year: number;
    faliyaName: string;
    address: string;
    latitude?: string;
    longitude?: string;
    followUps: FishFollowUp[];
    isArchived: boolean;
    aamCentreId: string;
    aamCentreName: string;
    createdAt: string;
    photos?: MediaItem[];
};

export type XraySessionRecord = {
    id: string;
    year: number;
    month: number;
    date: string;
    placeName: string;
    negativeCount: number;
    suspectedCount: number;
    totalCount: number;
    machineNumber: string;
    nikshayIdDone: number;
    repeatXrayCount: number;
    newXrayCount: number;
    availableStaff: string[]; 
    photos?: MediaItem[];
    remarks?: string;
    createdAt: string;
    aamCentreId: string;
    aamCentreName: string;
};

export type DengueCaseInvestigation = {
    id: string;
    investigationDate: string;
    historyProvidedBy: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    dateOfBirth?: string;
    age: number;
    gender: 'Male' | 'Female';
    isPregnant: boolean;
    fullAddress: string;
    mobileNo: string;
    patientTraced: 'Yes' | 'No';
    govtId?: string;
    newAddressIfChanged?: string;
    travelFrom?: string;
    phcChc: string;
    hwcScWard: string;
    occupation: string;
    placeOfWorkAddress?: string;
    feverLast2to7Days: 'Yes' | 'No';
    firstSymptomDate: string;
    firstHospital?: string;
    firstVisitDate?: string;
    opdIpd: 'OPD' | 'IPD';
    hospitalizedName?: string;
    tests: { ns1: boolean; igm: boolean; igg: boolean };
    testMethod: 'Rapid' | 'ELISA';
    plateletsTested: 'Yes' | 'No';
    plateletCount?: string;
    plateletDate?: string;
    symptoms: string[];
    preExistingCondition: 'Yes' | 'No';
    preExistingDetails: string[];
    otherPreExisting?: string;
    careManagement: 'Hospital Based' | 'Home Based';
    severity?: 'Mild' | 'Moderate' | 'Severe';
    referredToHigher: 'Yes' | 'No';
    referredFacilityName?: string;
    referralDate?: string;
    provisionalOutcome: string;
    outcomeDate?: string;
    confirmationOutcome: string;
    breedingSitesFound: 'Yes' | 'No';
    breedingSiteName?: string;
    positiveBreedingSitesCount: number;
    noticeIssued: 'Yes' | 'No';
    dengueHistoryFamily: 'Yes' | 'No';
    investigatorName: string;
    investigatorSignature: string;
    aamCentreId: string;
    createdAt: string;
};

export type Patient = {
  id: string;
  patientId?: string; 
  caseId?: string; 
  abhaId?: string;
  aadharCardNumber?: string;
  photo?: string;
  disease: string;
  patientType?: 'New' | 'Old';
  name: string;
  dateOfBirth?: string;
  ageAtIdentification?: number;
  gender: 'Male' | 'Female' | 'Transgender' | 'Other';
  
  faliya: string;
  localityType?: 'Individual House' | 'Chawl' | 'Society' | 'Hostel' | 'Hotel' | 'Guest House' | 'Other';
  chawlRoomNo?: string;
  chawlName?: string;
  societyRoomNo?: string;
  societyName?: string;
  hostelType?: 'Government' | 'Private';
  hostelRoomNo?: string;
  hostelName?: string;
  hotelRoomNo?: string;
  hotelName?: string;
  guestHouseRoomNo?: string;
  guestHouseName?: string;
  otherLocality?: string;
  address: string;

  headOfFamily?: string;
  mobile: string;
  totalFamilyMembers?: number;
  
  hasChildrenUnder5?: 'yes' | 'no';
  totalChildren?: number;
  childrenWithSymptoms?: number;
  
  alcoholIntake?: 'yes' | 'no';
  natureOfWork?: string;
  placeOfWork?: string;
  
  residencyStatus?: 'Local' | 'Migrate';
  migrationDays?: number;
  migrationPlaceFrom?: string;
  latitude?: string;
  longitude?: string;
  generatedAddress?: string;

  symptoms?: string[];
  otherSymptom?: string;
  dateOfSampling?: string;
  dateOfResult: string;
  treatmentLocationType?: 'Home' | 'Hospital';
  hospitalType?: 'Private' | 'Government';
  hospitalName?: string;
  hospitalAddress?: string;
  dengueTest?: string;
  treatmentEndDate?: string;
  followUpDate?: string;
  followUpEmail?: string;
  remarks?: string;
  additionalFollowUps?: string[];

  status: PatientStatus;
  lifeStatus: 'Alive' | 'Dead';

  aamCentreId: string;
  aamCentreName: string;
  phc?: string;

  records?: MedicalRecord[];
  createdAt: string;
  
  animalBiteDetails?: AnimalBiteDetails;
  
  dengueCaseInvestigation?: DengueCaseInvestigation;
  malariaCaseInvestigation?: MalariaCaseInvestigation;

  malariaTestType?: 'RDT' | 'Microscopy' | 'Other';
  followUpType?: '3_day' | '7_day' | '14_day' | 'monthly';

  leprosyCaseType?: 'PB' | 'MB';
  registrationNumber?: string;
  dateOfDiagnosis?: string;
  dateOfFirstDose?: string;
  supervisionDoses?: { month: number; date: string }[];
  rftDate?: string;
  rftStatus?: 'Cured' | 'Defaulted';
  lpepContacts?: LPEPContact[];
  
  treatmentStartDate?: string;
  ageAtRegistration?: number;
  sickleCellGenotype?: 'AA' | 'AS' | 'SS';
  lastCrisisDate?: string;
  bloodTransfusionCount?: number;
  hydroxyureaTherapy?: boolean;
  folicAcidSupplement?: boolean;
  penicillinProphylaxis?: boolean;

  nikshayId?: string;
  ageAtIPStart?: number;
  ipStartDate?: string;
  cpStartDate?: string;
  extensionDates?: string[];
  
  followUp6mo?: string;
  followUp12mo?: string;
  followUp18mo?: string;
  followUp24mo?: string;
  
  finalStatus?: 'Cured' | 'Defaulted' | 'Married' | 'Migrate Out' | 'Death' | 'Unknown';
  tptFamilyMembers?: TptFamilyMember[];
  tbType?: 'DSTB' | 'DRTB';
  dstbType?: 'Pulmonary TB' | 'Extra Pulmonary';
  drtbType?: 'MDR' | 'TDR' | 'XDR';
  caseDetectionYear?: number;
  caseType?: 'Adult Case' | 'Child Case';
  
  govtIdType?: string;
  govtIdNumber?: string;
  nativeAddress?: string;
  stayDurationInDistrict?: string;
  dateOfNbsOrSurvey?: string;
  mdaConsumption?: 'Yes' | 'No';
  mdaConsumptionFrequency?: 'Once' | 'Twice' | 'More than two';
  mdaLastConsumptionYear?: string;
  surveyType?: 'MF Survey' | 'Pre-TAS' | 'TAS' | 'Filaria Unit Survey' | 'NBS Positive Survey';
  surveyMethodology?: 'NBS' | 'Only FTS' | 'FTS Followed by NBS';
  treatmentProvided?: 'Yes' | 'No';
  treatmentInitiationDate?: string;
  treatmentCompletionDate?: string;
  treatmentDetails?: 'Single dose of DA / IDA+12 Day DEC';
  followUp6Months?: 'Yes' | 'No' | 'Lost to follow up';
  followUp6MonthsDate?: string;
  followUp6MonthsStatus?: 'MF Positive' | 'MF Negative';
  followUp12Months?: 'Yes' | 'No' | 'Lost to follow up';
  followUp12MonthsDate?: string;
  followUp12MonthsStatus?: 'MF Positive' | 'MF Negative';
  filariaPositiveFormFilled?: boolean;
  table7FormFilled?: boolean;
  familyMembers?: TASSurveyFamilyMember[];

};

export type TptFamilyMember = {
    id: string;
    name: string;
    dateOfBirth: string;
    age: number;
    gender: 'Male' | 'Female' | 'Other';
    relation: 'Spouse' | 'Child' | 'Parent' | 'Sibling' | 'Other';
    tptStartDate: string;
    mobile?: string;
    address?: string;
    tptStatus?: 'Ongoing' | 'Completed' | 'Defaulted';
};

export type SavedIdCard = {
  id: string; 
  patientName: string;
  patientDisease: string;
  savedAt: string;
}

export type MedicalRecord = {
  id: string;
  date: string;
  notes: string;
  attachments?: string[];
  medicineGiven?: boolean;
  medicines?: {
    [key: string]: boolean | string;
  };
};

export type ComplaintStaffFeedback = {
  staffId: string;
  staffName: string;
  rating: number; 
  comment: string;
};

export type Complaint = {
  id: string;
  date: string;
  complainantName?: string; 
  staffFeedback: ComplaintStaffFeedback[];
  generalRemarks?: string;
  aamCentreId: string;
  aamCentreName: string;
};

export type HeadOfFamily = {
  id: string;
  srNo: number;
  name: string;
  status: 'Alive' | 'Dead';
};

export type Faliya = {
  id: string;
  name: string;
  headsOfFamily?: HeadOfFamily[];
  malePopulation?: number;
  femalePopulation?: number;
};

export type Industry = {
    id: string;
    srNo: number;
    name: string;
    address: string;
    area: string;
    generatedAddress: string;
    manufactures: string;
    contactPerson: string;
    contactNumber: string;
    contactPersonDesignation: string;
    maleWorkers: number;
    femaleWorkers: number;
    hasColony: boolean;
    colonyDetails?: {
        totalRooms: number;
        supervisorName: string;
        supervisorContact: string;
    };
    latitude?: string;
    longitude?: string;
};

export type Chawl = {
    id: string;
    srNo: number;
    name: string;
    address: string;
    area: string; 
    generatedAddress: string;
    totalRooms: number;
    latitude?: string;
    longitude?: string;
};

export type Shop = {
    id: string;
    srNo: number;
    name: string;
    ownerName: string;
    category: string;
    foodCategory?: string;
    otherCategory?: string;
    contactNumber: string;
    status: string;
    nearbyLandmark?: string;
    latitude?: string;
    longitude?: string;
    createdAt: string;
    aamCentreId: string;
    aamCentreName: string;
};

export type EnrollmentData = {
    standard: string;
    boys: number;
    girls: number;
};

export type NodalTeacher = {
    name: string;
    contact: string;
};

export type UnavailableSections = {
    upperPrimary?: boolean;
    secondary?: boolean;
    higherSecondary?: boolean;
};

export type SchoolType = 'Government' | 'Private';

export type School = {
    id: string;
    srNo: number;
    name: string;
    type: SchoolType;
    location: {
        latitude: string;
        longitude: string;
    };
    nodalTeacher?: NodalTeacher;
    enrollmentData: EnrollmentData[];
    unavailableSections?: UnavailableSections;
    aamCentreId: string;
    aamCentreName: string;
};

export type AnganwadiStaff = {
    name: string;
    mobile: string;
};

export type AnganwadiEnrollmentData = {
    ageGroup: string;
    boys: number;
    girls: number;
};

export type Anganwadi = {
    id: string;
    srNo: number;
    name: string;
    location: {
        latitude: string;
        longitude: string;
    };
    worker?: AnganwadiStaff;
    helper?: AnganwadiStaff;
    enrollmentData?: AnganwadiEnrollmentData[];
    unavailableAgeGroups?: {
        '4-5'?: boolean;
        '3-4'?: boolean;
    };
    aamCentreId: string;
    aamCentreName: string;
};

export type MosquitoNetBeneficiary = {
  id: string;
  srNo: number;
  name: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  faliya: string;
  mobile: string;
  category: 'ANC' | 'PNC' | string;
  distributionDate: string;
  distributionPhoto?: string;
};

export type SpectacleBeneficiary = {
  id: string;
  srNo: number;
  name: string;
  dateOfBirth: string;
  age?: number;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  faliya: string;
  mobile: string;
  category: string;
  distributionDate: string;
  distributionPhoto?: string;
};

export type Donation = {
  id: string;
  date: string;
  recipientName: string;
  csrName: string;
  itemDonated: string;
  remarks?: string;
  photo?: string;
};

export type NutritionKitBeneficiary = {
  id: string;
  monthlySrNo: number;
  distributionDate: string;
  name: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  mobile: string;
  csrName?: string;
  diseaseName: 'TB' | 'Leprosy';
  diseaseType: 'Communicable' | 'Non-Communicable';
  tbType?: 'DSTB' | 'DRTB';
  dstbType?: 'Pulmonary TB' | 'Extra Pulmonary';
  drtbType?: 'MDR' | 'TDR' | 'XDR';
  leprosyType?: 'Leprosy New Case' | 'Leprosy 0 Case';
  leprosyCaseType?: 'PB Leprosy' | 'MB Leprosy';
  caseType?: 'Adult Case' | 'Child Case';
  latitude?: string;
  longitude?: string;
  photo?: string;
  distributionPhoto?: string;
};

export type HandicappedPerson = {
    id: string;
    srNo: number;
    name: string;
    age: number;
    gender: Gender;
    address: string;
    area?: string;
    mobile: string;
    handicapType: string;
    handicapDetails: string;
    certificateAvailable: 'Yes' | 'No';
    handicapPercentage?: number;
    latitude?: string;
    longitude?: string;
    photo?: string;
    handicapPartPhoto?: string;
    remarks?: string;
    createdAt: string;
    aamCentreId: string;
    aamCentreName: string;
};

export type CataractStatus = 'Suspected' | 'ConfirmedNotWilling' | 'OTDone';

export type CataractPatient = {
  id: string;
  name: string;
  age: number;
  dateOfBirth: string;
  gender: Gender;
  mobile: string;
  address: string;
  photo?: string;
  status: CataractStatus;
  whichEye: 'Right Eye' | 'Left Eye' | 'Both Eye';
  coMorbidity: 'Yes' | 'No';
  otherDetails?: string;
  createdAt: string;
  aamCentreId: string;
  aamCentreName: string;
};

export type SpecialVisit = {
    id: string;
    srNo: number;
    year: number;
    date: string;
    visitorName: string;
    department: string;
    photos?: MediaItem[];
    remarks?: string;
    aamCentreId: string;
    aamCentreName: string;
};

export type Well = {
    id: string;
    name: string;
    ownership: 'Government' | 'Private';
    waterUsage: 'Drinking' | 'Farming' | 'Both';
    type: 'Kachha (without Border)' | 'Pukka (With Border)';
    status: 'Good Condition' | 'Abandoned';
    address: string;
    padaFaliya: string;
    nearbyHouseOwners: string[];
    location?: { latitude: string; longitude: string; };
    photo?: string;
    createdAt: string;
    aamCentreId: string;
    aamCentreName: string;
};

export type WaterTank = {
    id: string;
    name: string;
    capacityLiters: number;
    shape: 'Round' | 'Square' | 'Hexagon' | 'Other';
    otherShape?: string;
    status: 'Good Condition' | 'Abandoned';
    location?: { latitude: string; longitude: string; };
    photo?: string;
    createdAt: string;
    aamCentreId: string;
    aamCentreName: string;
};

export type DeathRecord = {
  id: string;
  srNo: number;
  year: number;
  name: string;
  age: number;
  deathDate: string;
  deathPlace: 'Home' | 'Hospital' | 'On the way';
  faliya: string;
  remarks?: string;
  aamCentreId: string;
  aamCentreName: string;
};

export type VillagePlace = {
  id: string;
  name: string;
  category: string;
  photo?: string;
  latitude?: string;
  longitude?: string;
  aamCentreId: string;
};

export type NearbyAamCentre = {
  id: string;
  name: string;
  choName: string;
  contactNumber: string;
  latitude?: string;
  longitude?: string;
};


export type MaritalStatus = 'Single' | 'Married' | 'Divorced' | 'Widowed';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type Certificate = { id: string; name: string; photo: string; };

export type WaterSample = {
    id: string;
    srNoYearly: number;
    srNoMonthly: number;
    sampleCollectionDate: string;
    sampleCollectorName: string;
    sampleCollectionTime: string;
    sampleType: string;
    otherSampleType?: string;
    locality: string;
    otherLocality?: string;
    area: string;
    ownerName?: string;
    headOfFamily?: string;
    waterSuppliedBy: string;
    waterSupplyTime: string;
    abnormalityInSource: 'Yes' | 'No';
    purificationMethod: string;
    storageType: string;
    waterAppearance: 'Good' | 'Bad';
    abnormalityNoticedByOwner: 'Yes' | 'No';
    chlorinationRegularly: 'Yes' | 'No';
    result: 'Pending' | 'Satisfactory' | 'Unsatisfactory';
    remarks?: string;
    collectorSignature?: string;
    choSignature?: string;
    phc: string;
    aamCentre: string;
    choName: string;
};

export type WaterTankCleaningLetter = {
    id: string;
    date: string;
    panchayatName: string;
    body: string;
    cleaners: { name: string; signature: string }[];
    issuerName: string;
    issuerDesignation: string;
    issuerSignature: string;
    aamName: string;
};

export type IodineSaltEntry = {
    id: string;
    srNo: number;
    hofName: string;
    faliya: string;
    saltType: 'Loose' | 'Packaged';
    brandName: string;
    iodineLevel: 0 | 7 | 15 | 30;
};

export type SaltBrandSetting = {
    id: string;
    name: string;
    saltForm: 'Table Salt' | 'Rock Salt';
    packageType: 'Loose' | 'Packaged';
    allowedLevels: (0 | 7 | 15 | 30)[];
};

export type IodineSaltReport = {
    id: string;
    year: number;
    month: number;
    staffId: string;
    staffName: string;
    staffRole: string;
    entries: IodineSaltEntry[];
    createdAt: string;
    aamCentreId: string;
};

export type DiseaseInfo = {
  id: string;
  titleEnglish: string;
  titleGujarati: string;
  titleHindi: string;
  category: 'Communicable' | 'Non-Communicable';
  history?: string[];
  transmissionAgent: string;
  agentType: string;
  symptoms: string[];
  diagnosis?: string[];
  treatment?: string[];
  medicationInfo?: {
    adultDose?: string;
    childDose?: string;
    dosageTableData?: { [key: string]: string }[];
    precautions?: string;
  };
  prevention: string[];
};

export type AppSettings = {
  dataVersion?: number;
  language?: 'en' | 'hi' | 'gu';
  theme?: 'light' | 'dark';
  aamCentreId: string | null;
  aamCentreName: string;
  phcName: string;
  districtName: string;
  districtHospitalName: string;
  adminProfile?: AdminProfile;
  faliyas: Faliya[];
  atpEntries?: AtpEntry[];
  staff?: StaffMember[];
  ashaWorkers?: AshaWorker[];
  panchayatWorkersMaster?: PanchayatWorker[];
  panchayatWorkerAvailability?: Record<string, boolean>; 
  denguePatients?: Patient[];
  malariaPatients?: Patient[];
  leprosyPatients?: Patient[];
  tbPatients?: Patient[];
  tbSuspects?: TbSuspect[];
  tbReferralReports?: TbReferralReport[];
  sickleCellPatients?: Patient[];
  hepatitisBPatients?: Patient[];
  animalBitePatients?: Patient[];
  filariaPatients?: Patient[];
  palliativePatients?: PalliativePatient[];
  fishReleases?: FishRelease[];
  notes?: Note[];
  sheets?: SheetRecord[];
  malariaSlides?: MalariaSlideReport[];
  opdSummaries?: OPDMonthlySummary[];
  screeningReports?: ScreeningReport[];
  iecActivities?: IECActivity[];
  upcomingPrograms?: UpcomingProgram[];
  dengueReports?: DengueReport[];
  malariaReports?: MalariaReport[];
  leprosyReports?: LeprosyReport[];
  animalBiteReports?: AnimalBiteReport[];
  notices?: NvbdcpNotice[];
  noticePhotos?: NvbdcpNoticePhoto[];
  leprosySuspects?: LeprosySuspect[];
  generatedForms?: GeneratedForm[];
  stockEntries?: StockEntry[];
  aam12Services?: SavedServiceEntry[];
  nearbyAamCentres?: NearbyAamCentre[];
  waterSamples?: WaterSample[];
  waterTankCleaningLetters?: WaterTankCleaningLetter[];
  tasPrograms?: TASProgram[];
  table7Forms?: Table7Form[];
  savedIdCards?: SavedIdCard[];
  reminders?: Reminder[];
  complaints?: Complaint[];
  donations?: Donation[];
  mosquitoNetBeneficiaries?: MosquitoNetBeneficiary[];
  spectacleBeneficiaries?: SpectacleBeneficiary[];
  nutritionKitBeneficiaries?: NutritionKitBeneficiary[];
  villagePlaces?: VillagePlace[];
  wells?: Well[];
  waterTanks?: WaterTank[];
  deathRecords?: DeathRecord[];
  industries?: Industry[];
  chawls?: Chawl[];
  shops?: Shop[];
  cataractPatients?: Patient[];
  orderCopies?: OrderCopy[];
  iodineSaltReports?: IodineSaltReport[];
  saltBrandSettings?: SaltBrandSetting[];
  breedingSiteDestroyedEntries?: BreedingSiteDestroyedEntry[];
  breedingSiteReports?: BreedingSiteReport[];
  breedingSiteMusters?: BreedingSiteMuster[];
  dengueCaseInvestigations?: DengueCaseInvestigation[];
  xraySessions?: XraySessionRecord[];
  mdaRecords?: MdaRecord[];
  [key: string]: any; 
};

export type ArchivedData = {
  id: string; 
  settings: AppSettings;
  dengueReports: DengueReport[];
  denguePatients: Patient[];
  breedingSiteReports?: BreedingSiteReport[];
};

export type YearlyArchivedData = {
    year: number;
    data: {
        [key: string]: any[]; 
    };
};
    
export type Gender = 'Male' | 'Female' | 'Other' | 'Transgender';

export type PanchayatWorker = {
    id: string;
    name: string;
    gender: Gender;
};

export type BreedingSiteReportEntry = {
    totalHouseScreening: number;
    totalHousePositive: number;
    industryScreening: number;
    industryPositive: number;
    constructionScreening: number;
    constructionPositive: number;
    scrapSiteScreening: number;
    scrapSitePositive: number;
    schoolScreening: number;
    schoolPositive: number;
    plasticContainerScreening: number;
    plasticContainerPositive: number;
    tinContainerScreening: number;
    tinContainerPositive: number;
    clayPotScreening: number;
    clayPotPositive: number;
    cementTankScreening: number;
    cementTankPositive: number;
    tyresScreening: number;
    tyresPositive: number;
    anyOthersScreening: number;
    anyOthersPositive: number;
    noticeIssued: number;
    fine: number;
    spreadLarvicide: string;
    panchayatWorkers: PanchayatWorker[];
};

export type NilReportReason = 'Nil Report' | 'Sunday' | 'Holiday' | 'CL Leave' | 'EL Leave' | 'Other';

export type BreedingSiteReport = {
    id: string;
    date: string;
    faliyaName: string;
    isNilReport: boolean;
    nilReportReason?: NilReportReason;
    otherNilReason?: string;
    entry?: BreedingSiteReportEntry;
    aamCentreId: string;
    aamCentreName: string;
};

export type StaffMember = {
    id: string;
    name: string;
    shortName?: string;
    role: 'MPHW' | 'ANM' | 'CHO' | 'MTS';
    mobile?: string[] | string;
    dateOfBirth?: string;
    address?: string;
    photo?: string;
    shashktPortalId?: string;
    abhaId?: string;
    aadharCardNumber?: string;
    panCardNumber?: string;
    votingCardNumber?: string;
    maritalStatus?: MaritalStatus;
    bloodGroup?: BloodGroup;
    firstJobJoinedDate?: string;
    thisAAMJoinedDate?: string;
    aadharCardPhotoFront?: string;
    aadharCardPhotoBack?: string;
    panCardPhoto?: string;
    votingCardPhoto?: string;
    abhaCardPhoto?: string;
    certificates?: Certificate[];
    trainingCertificates?: Certificate[];
    assignedAreas?: string[];
};
  
export type AshaWorker = {
    id: string;
    name: string;
    shortName?: string;
    role: 'ASHA';
    mobile?: string[] | string;
    dateOfBirth?: string;
    address?: string;
    assignedFaliyas?: string[];
    photo?: string;
    shashktPortalId?: string;
    abhaId?: string;
    aadharCardNumber?: string;
    panCardNumber?: string;
    votingCardNumber?: string;
    maritalStatus?: MaritalStatus;
    bloodGroup?: BloodGroup;
    firstJobJoinedDate?: string;
    thisAAMJoinedDate?: string;
    aadharCardPhotoFront?: string;
    aadharCardPhotoBack?: string;
    panCardPhoto?: string;
    votingCardPhoto?: string;
    abhaCardPhoto?: string;
    certificates?: Certificate[];
    trainingCertificates?: Certificate[];
    assignedAreas?: string[];
};

export type MalariaSlideReport = {
    id: string;
    year: number;
    month: number;
    fortnight: 1 | 2;
    staffId: string;
    staffName: string;
    activeSlides: number;
    passiveSlides: number;
    aamCentreId: string;
    aamCentreName: string;
};

export type MalariaReport = {
  id: string; 
  year: number;
  month: number;
  casesFound: boolean;
  patientIds?: string[];
  aamCentreId: string;
  aamCentreName: string;
};

export type FilariaNightBloodSlideCollection = {
  id: string;
  srNo: number;
  date: string;
  year: number;
  month: number;
  placeConduct: string;
  faliyaName?: string;
  generatedAddress?: string;
  teamMembers?: string; 
  startTime?: string;
  endTime?: string;
  populationCovered?: number;
  housesVisited?: number;
  localSlides: number;
  migrantSlides: number;
  totalSlides: number;
  positiveSlides: number;
  remarks?: string;
  presentStaff?: {
    roles: string[];
    manualStaff: ManualStaff[];
  };
  photos?: MediaItem[];
  aamCentreId: string;
  aamCentreName: string;
};

export type GeneratedForm = {
  id: string;
  name: string;
  disease: string;
  dataUri: string;
  createdAt: string;
  address?: string;
  registrationNumber?: string;
};

export type LeprosyReport = {
  id: string;
  year: number;
  month: number;
  casesFound: boolean;
  patientIds?: string[];
};
    
export type LeprosySuspect = {
  id: string;
  srNo: number;
  name: string;
  dateOfBirth: string;
  age: number;
  gender: Gender;
  address: string;
  pada: string;
  mobile: string;
  dateOfSuspect: string;
  year: number;
  month: number;
  source: 'Routine' | 'Survey';
  signs: string;
  diagnosedBy: string;
  dateOfDiagnosis: string;
  diagnosis: string;
  rifampicinTaken: 'Yes' | 'No';
  rifampicinDate?: string;
  rifampicinDose?: string;
  suspectedBy: string; 
  suspectDesignation: string;
  remarks: string;
  aamCentreId: string;
  aamCentreName: string;
};

export type NvbdcpNoticePhoto = {
    id: string;
    date: string;
    year: number;
    month: number;
    name: string;
    address: string;
    faliyaName?: string;
    generatedAddress?: string;
    remarks?: string;
    photo: string;
    isNilReport: boolean;
    positiveContainers?: number;
};

export type NvbdcpNotice = {
    id: string;
    srNo: number;
    year: number;
    date: string;
    name: string;
    address: string;
    faliyaName?: string;
    generatedAddress?: string;
    noticeNumber: string;
    remarks?: string;
    positiveContainers: number;
};

export type SicklecellReport = {
  id: string;
  year: number;
  month: number;
  casesFound: boolean;
  patientIds?: string[];
  aamCentreId: string;
  aamCentreName: string;
};

export type AnimalBiteReport = {
  id: string;
  year: number;
  month: number;
  casesFound: boolean;
  patientIds?: string[];
};

export type HepatitisBPatients = Patient[];

export type MalariaCaseInvestigation = {
  notificationDate?: string;
  historyDate?: string;
  historyProvider?: string;
  historyRelation?: 'Self' | 'Family Member' | 'Other';
  historyRelationOther?: string;
  patientName?: string;
  gender?: Gender;
  isPregnant?: 'Yes' | 'No';
  dob?: string;
  age?: number;
  presentAddress?: string;
  permanentAddress?: string;
  stayDuration?: string;
  phone?: string;
  idType?: string;
  idNumber?: string;
  nationality?: string;
  education?: string;
  occupation?: string;
  facilityType?: string;
  facilityName?: string;
  areaType?: 'Urban' | 'Rural';
  healthProvider?: string;
  isSymptomatic?: 'Yes' | 'No';
  symptomOnset?: string;
  symptoms?: string[];
  symptomOther?: string;
  illnessOnsetPlace?: string;
  travelFrom?: string;
  wasHospitalized?: 'Yes' | 'No';
  hadComplications?: 'Yes' | 'No';
  complications?: string[];
  complicationOther?: string;
  isDeceased?: 'Yes' | 'No';
  deathDate?: string;
  weight?: number;
  previousMalaria?: 'Yes' | 'No';
  previousMalariaDate?: string;
  previousMalariaLocality?: string;
  previousMalariaSpecies?: 'P. falciparum' | 'P. vivax' | 'P. ovale' | 'P. malariae' | 'Mixed';
  previousTreatmentPlace?: string;
  previousTreatmentCompleted?: 'Yes' | 'No';
  previousTreatmentIncompleteReason?: string;
  coMorbidities?: string[];
  coMorbiditiesOther?: string;
  bloodTransfusion?: 'Yes' | 'No';
  transfusionDate?: string;
  transfusionPlace?: string;
  travelHistoryIndia?: 'Yes' | 'No';
  indiaTravel?: { period?: string; from?: string; to?: string; village?: string; district?: string; state?: string; prevention?: string }[];
  indiaTravelContacts?: { name?: string; address?: string; phone?: string }[];
  travelHistoryOutside?: 'Yes' | 'No';
  outsideTravel?: { period?: string; travelDate?: string; country?: string; places?: string; returnDate?: string; prevention?: string }[];
  outsideTravelContacts?: { name?: string; address?: string; phone?: string }[];
  travelAfterSymptom?: 'Yes' | 'No';
  travelAfterSymptomPlaces?: string;
  surveillanceType?: 'Active' | 'Passive' | 'Contact Survey' | 'Population-Based Survey';
  rdtDate?: string;
  rdtResult?: 'Positive' | 'Negative';
  rdtSpecies?: 'Pv' | 'Pf' | 'Mixed';
  microscopyDate?: string;
  microscopyResult?: 'Positive' | 'Negative';
  microscopySpecies?: string;
  microscopyStages?: string;
  microscopyParasiteCount?: string;
  pcrDate?: string;
  pcrResult?: 'Positive' | 'Negative';
  pcrSpecies?: string;
  g6pdTest?: 'Normal' | 'G6PD deficient' | 'Not Done';
  drugsGiven?: string;
  treatmentStartDate?: string;
  treatmentEndDate?: string;
  treatmentOutcome?: 'Incomplete Treatment' | 'Cured' | 'Died';
  caseClassification?: 'Indigenous' | 'Introduced' | 'Imported' | 'Induced' | 'Relapsing' | 'Recrudescent';
  caseClassificationAdd?: string;
  classificationEvidence?: string;
  investigatedBy?: string;
  householdMembers?: number;
  membersScreened?: number;
  membersPositive?: number;
  sleepingPlaces?: number;
  llinsUsed?: number;
  llinAge?: string;
  sleptUnderNet?: number;
  hadMalariaPast3Months?: number;
  householdType?: 'Mud Plastered' | 'Cement plastered' | 'Wood' | 'Bamboo' | 'Other';
  irsDone?: 'Yes' | 'No';
  entomologicalInvestigationDate?: string;
  investigationDoneBy?: string;
  anophelesBreedingFound?: 'Yes' | 'No';
  anophelineSpecies?: string;
  anophelineDensity?: string;
  geoCoordinates?: string;
  anophelesBreedingHouses?: number;
  otherEntomologicalActivities?: string;
  entomologicalSummary?: string;
  feverSurveyHousesVisited?: number;
  feverCases?: number;
  suspectedMalariaCases?: number;
  bloodSlidesMade?: number;
  spotMap?: string;
  vectorControlMeasures?: string;
  larvicideUsed?: string;
  housesSprayed?: number;
  roomsSprayed?: number;
  sprayDate?: string;
  healthTalks?: number;
  groupDiscussions?: number;
  pamphletsDistributed?: number;
  postersDistributed?: number;
};
