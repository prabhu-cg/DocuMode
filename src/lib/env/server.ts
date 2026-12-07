import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({ SUPABASE_SECRET_KEY: z.string().min(1) });

export function getServerEnv(): z.infer<typeof serverEnvSchema> {
  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error("Missing server environment variable SUPABASE_SECRET_KEY. See .env.example.");
  }
  return result.data;
}
