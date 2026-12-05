
import type { StaffMember, AshaWorker } from './types';

export const initialFaliyas = [
    { id: 'faliya1', name: 'Patel Faliya' },
    { id: 'faliya2', name: 'Desai Faliya' },
  ];
  
export const commonDiseases = [
    'Dengue',
    'Malaria',
    'Chikungunya',
    'Typhoid',
    'Common Cold',
    'Influenza',
];

export const initialStaff: StaffMember[] = [];

export const initialAshaWorkers: AshaWorker[] = [];

export const workOptionsByRole = {
    CHO: [
        { id: 'yoga', label: 'Yoga Session' },
        { id: 'opd', label: 'OPD (09:00 AM to 11:00 AM)' },
        { id: 'fieldVisit', label: 'Field Visit' },
        { id: 'ancClinic', label: 'ANC Clinic' },
        { id: 'ancHighRisk', label: 'ANC High Risk Follow up' },
        { id: 'followup', label: 'Follow up ( HTN, DM, Cancers, Palliative, Elderly, Mental )' },
        { id: 'tbFollowup', label: 'TB patient Follow up' },
        { id: 'leprosyFollowup', label: 'Leprosy Patient Follow up' },
        { id: 'eyeScreening', label: 'Eye Screening' },
        { id: 'entScreening', label: 'ENT Screening' },
        { id: 'oralScreening', label: 'Oral Screening' },
        { id: 'esanjivani', label: 'E Sanjivani Calls' },
        { id: 'wellness', label: 'Wellness Activity' },
        { id: 'jasMeeting', label: 'JAS Meeting' },
        { id: 'training', label: 'Staff & ASHA Training' },
        { id: 'vhnd', label: 'VHND' },
        { id: 'vhnsc', label: 'VHNSC' },
        { id: 'remarks', label: 'REMARKS' },
        { id: 'dataEntry', label: 'Data Entry' },
    ],
    ANM: [
        { id: 'yoga', label: 'Yoga Session' },
        { id: 'homeVisit', label: 'Home Visit' },
        { id: 'ancClinic', label: 'ANC Clinic' },
        { id: 'ancPncVisit', label: 'ANC Visit, PNC Visit' },
        { id: 'childVisit', label: '0-5 yr Child Visit' },
        { id: 'familyPlanning', label: 'Family Planning Education' },
        { id: 'routineImmunization', label: 'Routine Immunization' },
        { id: 'htnFollowup', label: 'HTN Patient Follow up' },
        { id: 'dmFollowup', label: 'DM Patient Follow up' },
        { id: 'ncdScreening', label: 'NCD Screening' },
        { id: 'leprosyScreening', label: 'Leprosy Screening & Follow up' },
        { id: 'tbScreening', label: 'TB Screening & Follow up' },
        { id: 'idspReporting', label: 'IDSP Surveillance & Reporting' },
        { id: 'malariaBsCollection', label: 'NVBDCP: Malaria Blood Slide collection' },
        { id: 'dengueActivities', label: 'NVBDCP: Dengue activities' },
        { id: 'filariaNbsCollection', label: 'NVBDCP: Filaria NBS Collection' },
        { id: 'vhnd', label: 'VHND' },
        { id: 'schoolHealth', label: 'School Health Programme' },
        { id: 'dataEntry', label: 'Data Entry/Reporting' },
    ],
    MPHW: [
        { id: 'yoga', label: 'Yoga Session' },
        { id: 'homeVisit', label: 'Home Visit' },
        { id: 'nvbdcp', label: 'NVBDCP Programme' },
        { id: 'survey', label: 'Survey Work' },
        { id: 'hbsagVisit', label: 'HBsAg Patients Visit' },
        { id: 'sickleCell', label: "Sickle cell Patient's Follow-up" },
        { id: 'tbVisit', label: 'TB Patients Visit' },
        { id: 'leprosyVisit', label: 'Leprosy Patients Visit' },
        { id: 'htnFollowup', label: 'HTN Follow up' },
        { id: 'dmFollowup', label: 'DM Follow-up screening' },
        { id: 'bsCollection', label: 'BS Collection' },
        { id: 'sFormEntry', label: 'S Form Entry' },
        { id: 'otherWork', label: 'Other Multi purpose Work' },
        { id: 'dataEntry', label: 'Data Entry' },
    ],
    ASHA: [
        { id: 'yoga', label: 'Yoga Session' },
        { id: 'homeVisit', label: 'Home Visit' },
        { id: 'coupleEducation', label: 'Couple Education' },
        { id: 'ancPncVisit', label: 'ANC Visit, PNC Visit' },
        { id: 'childVisit', label: '0-5 yr Child Visit' },
        { id: 'familyPlanning', label: 'Family Planning Education' },
        { id: 'samMamScreening', label: 'SAM-MAM Child Screening' },
        { id: 'hbsagVisit', label: 'HBsAg Patients Visit' },
        { id: 'sickleCell', label: "Sickle cell Patient's Follow-up & Education" },
        { id: 'tbVisit', label: 'TB Patients [ OLD / UT ] Visit' },
        { id: 'leprosyVisit', label: 'Leprosy Patients [ OLD / UT ] Visit' },
        { id: 'cataractFollowup', label: 'Cataract Followup' },
        { id: 'nvbdcp', label: 'NVBDCP Programme' },
        { id: 'routineImmunization', label: 'Routine Immunization' },
        { id: 'vhnd', label: 'VHND' },
        { id: 'dataEntry', label: 'Data Entry' },
    ],
    MTS: [
        { id: 'cleaning', label: 'Cleaning & Maintenance' },
        { id: 'support', label: 'Supportive Supervision' },
        { id: 'officeWork', label: 'Office Work' },
        { id: 'dataEntry', label: 'Data Entry' },
    ]
};
