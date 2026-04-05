import { createClient } from "@supabase/supabase-js";

const supabaseUrl: string | undefined = process.env.SUPABASE_URL;
const supabaseServiceRoleKey: string | undefined =
  process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) {
  throw new Error("Missing SUPABASE_URL");
}

if (!supabaseServiceRoleKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
}

export const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);