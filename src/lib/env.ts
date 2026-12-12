/**
 * Runtime mode detection. "configured" means real Supabase + Postgres are
 * wired up. Otherwise the app runs in DEVICE/SANDBOX mode, which is refused
 * in production builds unless explicitly allowed for a staging preview.
 */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  databaseCaCert: process.env.DATABASE_CA_CERT ?? "",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? "",
  journalMasterKey: process.env.JOURNAL_MASTER_KEY ?? "",
  sessionSecret: process.env.SESSION_SECRET ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  devAdminEmails: (process.env.DEV_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  allowSandboxInProduction: process.env.ALLOW_SANDBOX_IN_PRODUCTION === "true",
};

export const isProduction = process.env.NODE_ENV === "production";
export const authMode: "supabase" | "dev" = env.supabaseUrl && env.supabaseAnonKey ? "supabase" : "dev";
export const dbMode: "postgres" | "memory" = env.databaseUrl ? "postgres" : "memory";
export const paymentsMode: "razorpay" | "sandbox" =
  env.razorpayKeyId && env.razorpayKeySecret ? "razorpay" : "sandbox";

export function assertProductionSafe() {
  if (!isProduction || env.allowSandboxInProduction) return;
  const problems: string[] = [];
  if (authMode !== "supabase") problems.push("Supabase auth is not configured");
  if (dbMode !== "postgres") problems.push("DATABASE_URL is not configured");
  if (paymentsMode !== "razorpay") problems.push("Razorpay keys are not configured");
  if (!env.razorpayWebhookSecret) problems.push("RAZORPAY_WEBHOOK_SECRET missing");
  if (env.journalMasterKey.length < 44) problems.push("JOURNAL_MASTER_KEY missing or too short");
  if (problems.length) {
    throw new Error(`Refusing to serve in production: ${problems.join("; ")}`);
  }
}
