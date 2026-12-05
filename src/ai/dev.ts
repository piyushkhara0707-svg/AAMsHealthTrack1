import { config } from 'dotenv';
config();

import '@/ai/flows/generate-form-fields.ts';
import '@/ai/flows/diagnose-error-flow.ts';
import '@/ai/flows/scan-project-flow.ts';
import '@/ai/flows/fix-issue-flow.ts';
