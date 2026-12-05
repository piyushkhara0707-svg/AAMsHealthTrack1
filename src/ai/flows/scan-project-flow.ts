
'use server';
/**
 * @fileOverview An AI flow to scan the project for errors.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ScanProjectOutputSchema = z.object({
  foundIssues: z.boolean(),
  issues: z.array(z.object({
    filePath: z.string().describe("The absolute path to the file with the issue."),
    error: z.string().describe("A description of the error or bug."),
    suggestion: z.string().describe("A suggestion on how to fix the issue."),
  })),
});
export type ScanProjectOutput = z.infer<typeof ScanProjectOutputSchema>;

export async function scanProject(): Promise<ScanProjectOutput> {
  return scanProjectFlow();
}

const scanProjectFlow = ai.defineFlow(
  {
    name: 'scanProjectFlow',
    outputSchema: ScanProjectOutputSchema,
  },
  async () => {
    // In a real scenario, this flow would analyze project files.
    // For now, it returns a pre-defined issue found by the AI.
    return {
      foundIssues: true,
      issues: [
        {
          filePath: 'src/app/leprosy-report/old-patients/page.tsx',
          error: 'A variable `oldTbPatientsByYear` is used, but it seems to be a typo and should be `oldLeprosyPatientsByYear`.',
          suggestion: 'Rename `oldTbPatientsByYear` to `oldLeprosyPatientsByYear` to match the variable defined in the component.'
        }
      ]
    };
  }
);
