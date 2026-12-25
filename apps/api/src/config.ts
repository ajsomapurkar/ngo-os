import { existsSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().url(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_JWT_SECRET: z.string().min(16).optional(),
  // Secret (service-role) key: lets the API create staff accounts. Server-side only.
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  PORT: z.coerce.number().default(4000),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
});

export type AppConfig = z.infer<typeof schema>;

let envLoaded = false;

/**
 * Loads apps/api/.env once (works from src/ and dist/). Variables already set in the
 * environment win, so production can inject real secrets without a file.
 * Uses Node's built-in loader (Node 20.12+), so no extra dependency is needed.
 */
function loadEnvFile() {
  if (envLoaded) return;
  envLoaded = true;
  const file = resolve(__dirname, '..', '.env');
  if (!existsSync(file)) return;
  const loader = (process as unknown as { loadEnvFile?: (path: string) => void }).loadEnvFile;
  if (!loader) {
    throw new Error('Node 20.12 or newer is needed to read apps/api/.env (run: node -v)');
  }
  loader(file);
}

export function loadConfig(env?: NodeJS.ProcessEnv): AppConfig {
  if (!env) {
    loadEnvFile();
    env = process.env;
  }
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    // Print variable names only, never values.
    const missing = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
    throw new Error(
      `Invalid configuration: ${missing}. Create apps/api/.env from .env.example and fill these in.`,
    );
  }
  return parsed.data;
}
