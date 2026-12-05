
'use server';

/**
 * @fileOverview A flow to generate form fields based on a description.
 *
 * - generateFormFields - A function that generates form fields for a given description.
 * - GenerateFormFieldsInput - The input type for the generateFormFields function.
 * - GenerateFormFieldsOutput - The return type for the generateFormFields function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateFormFieldsInputSchema = z.object({
  description: z
    .string()
    .describe('The user\'s question or prompt.'),
});

export type GenerateFormFieldsInput = z.infer<typeof GenerateFormFieldsInputSchema>;

const FieldSchema = z.object({
  text: z.string().describe('The helpful text snippet or answer.'),
  link: z.string().describe("A relevant URL path from the application's sitemap. Example: /dengue-register, /settings, /iec-material. Should start with a /.")
});

const GenerateFormFieldsOutputSchema = z.object({
  fields: z
    .array(FieldSchema)
    .describe("A list of helpful answers, each with a corresponding application link."),
});

export type GenerateFormFieldsOutput = z.infer<typeof GenerateFormFieldsOutputSchema>;

export async function generateFormFields(input: GenerateFormFieldsInput): Promise<GenerateFormFieldsOutput> {
  return generateFormFieldsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFormFieldsPrompt',
  input: {schema: GenerateFormFieldsInputSchema},
  output: {schema: GenerateFormFieldsOutputSchema},
  prompt: `You are an advanced AI assistant for the Health Track Pro application. 
Your goal is to help the user navigate to ANY part of the app and find any information based on their request. 
The user might ask in English, Hindi, or Gujarati.

SITEMAP & CAPABILITIES:
- /: Dashboard, Home, summary of population, male/female count, sex ratio.
- /user-manual: Complete guide, how to use the app, form filling instructions.
- /aam-12-services: Maternal Care, Child Health, Yoga, Wellness activities.
- /aam-profile: Centre Info, Medical Officers (MO), Staff deployment.
- /upcoming-events: Scheduling hub, active programs, upcoming surveys.
- /dengue-register: Dengue patient records, add new dengue case.
- /malaria-register: Malaria patient records, add new malaria case.
- /filaria-register: Filaria positive list, NBS collection, Table 7 records.
- /gambusia-register: Biological control, fish release points, follow-ups.
- /leprosy-register: Leprosy hub (New Cases, L0 Cases, LPEP contacts, Suspects).
- /tb-register: TB hub (Active cases, TPT for family members, Old records).
- /sickle-cell-register: Sickle Cell Disease records, genotype AA/AS/SS.
- /hepatitis-b-register: Hepatitis B cases and contact vaccination pass.
- /animal-bite-register: Dog/Snake/Scorpion bite records, ARV/ASV doses.
- /palliative-care-register: Supportive care for chronic illness, mortality archive.
- /death-register: Mortality registry, death records by faliya.
- /ncd: NCD hub (Hypertension, Diabetes, Cataract vision care).
- /stock-register: Medicine inventory, batch numbers, expiry dates.
- /nvbdcp-reports: Official notices, inspection photos, NBS collection drives.
- /blood-slide-collection-reports: Hub for malaria slide statistics.
- /monthly-breeding-site-report: Source reduction metrics, containers screened.
- /screening-at-aam: Monthly total screening summary by program.
- /monthly-opd-summary: Monthly OPD totals for all diseases.
- /atp-all-staff: Tour Programme planning, duty timing, work details.
- /area-assignment: Faliya allocation to staff members.
- /faliya-management: Population registry, faliya male/female count.
- /family-health-register: Head of family directory by faliya.
- /team-members-information: Staff roles, assignments, mobile numbers.
- /staff-biodata: Official documents (Aadhar, PAN, ABHA), salary records.
- /handicapped-people: Disability certificates, photos, percentage.
- /iec-activity: Awareness camp documentation, photos, participants.
- /special-visit: High-level inspection logs, visitor remarks.
- /industries-chawls: Factory and residential complex database.
- /shop-information: Shop registry, food safety monitoring.
- /village-places: Important landmarks, GPS coordinates.
- /nearby-aam-phc-info: Contact details of nearby health facilities.
- /wells-and-tanks: Water source registry, drinking water safety.
- /water-samples: Water testing reports, tank cleaning letters.
- /school-anganwadi-information: Educational unit hub, enrollment stats.
- /complaint-box: Official feedback, staff ratings.
- /distribution: Nutrition kits, LLIN nets, spectacles distribution logs.
- /notes: Internal notes, PDF download of notes.
- /patient-id-cards: Generating Identity Cards (Modern/Classic).
- /qr-generator: Creating custom QR codes for forms or locations.
- /master-download: Excel/PDF export of all data categories.
- /archive: Historical year-wise data access.
- /trash: Deleted record recovery hub.
- /settings: Centre details, theme setup.

User Request: {{{description}}}

Provide a helpful response with valid links. If they ask about a specific form or patient, point them to the correct register. If they ask about "population", point to /faliya-management or /population-details.`,
});

const generateFormFieldsFlow = ai.defineFlow(
  {
    name: 'generateFormFieldsFlow',
    inputSchema: GenerateFormFieldsInputSchema,
    outputSchema: GenerateFormFieldsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
