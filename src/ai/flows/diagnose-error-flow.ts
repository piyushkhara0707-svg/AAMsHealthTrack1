
'use server';
/**
 * @fileOverview An AI flow to diagnose errors from a screenshot.
 *
 * - diagnoseError - A function that analyzes an error screenshot and returns a diagnosis.
 * - DiagnoseErrorInput - The input type for the diagnoseError function.
 * - DiagnoseErrorOutput - The return type for the diagnoseError function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DiagnoseErrorInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A screenshot of the error, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  userDescription: z.string().optional().describe('Any additional description of the error provided by the user.'),
});
export type DiagnoseErrorInput = z.infer<typeof DiagnoseErrorInputSchema>;

const DiagnoseErrorOutputSchema = z.object({
  diagnosis: z.string().describe("A concise explanation of the error, its cause, and how to fix it."),
  filePath: z.string().describe("The absolute path to the file where the error is located. E.g., /src/app/page.tsx"),
});
export type DiagnoseErrorOutput = z.infer<typeof DiagnoseErrorOutputSchema>;

export async function diagnoseError(input: DiagnoseErrorInput): Promise<DiagnoseErrorOutput> {
  return diagnoseErrorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'diagnoseErrorPrompt',
  input: {schema: DiagnoseErrorInputSchema},
  output: {schema: DiagnoseErrorOutputSchema},
  prompt: `You are an expert software engineer specializing in debugging Next.js, React, and TypeScript applications. Your task is to analyze the provided screenshot of an error and an optional user description to identify the root cause of the bug.

You must identify the exact file path and line number causing the error.

Provide a concise diagnosis that explains what the error is, why it's happening, and the file path where it's located.

User's Description: {{{userDescription}}}
Error Screenshot: {{media url=photoDataUri}}
`,
});

const diagnoseErrorFlow = ai.defineFlow(
  {
    name: 'diagnoseErrorFlow',
    inputSchema: DiagnoseErrorInputSchema,
    outputSchema: DiagnoseErrorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
