// Sets the plan of every workspace a person OWNS. For internal use (testing, support): it writes to
// the Supabase project named in .env.local with the service role, so there is no sign-in or role check.
//
//   node --env-file=.env.local scripts/admin/set-plan.mjs <email> <plan>
//   node --env-file=.env.local scripts/admin/set-plan.mjs you@example.com unlimited
//   node --env-file=.env.local scripts/admin/set-plan.mjs you@example.com free      (undo)
//
// Plans are defined in src/modules/billing/plans.ts. A workspace created later starts on Free again.
import { createClient } from "@supabase/supabase-js";
import { PLAN_IDS } from "../../src/modules/billing/plans.ts";

const [email, plan] = process.argv.slice(2);
if (!email || !PLAN_IDS.includes(plan)) {
  console.error(`Usage: set-plan.mjs <email> <${PLAN_IDS.join("|")}>`);
  process.exit(1);
}
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});

let user = null;
for (let page = 1; !user; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
  if (data.users.length < 200) break;
}
if (!user) {
  console.error(`No account with that email.`);
  process.exit(1);
}

const owned = await admin
  .from("workspace_members")
  .select("workspaces(id, name)")
  .eq("user_id", user.id)
  .eq("role", "owner");
if (owned.error) throw owned.error;
for (const { workspaces: workspace } of owned.data) {
  const { error } = await admin
    .from("subscriptions")
    .update({ plan })
    .eq("workspace_id", workspace.id);
  if (error) throw error;
  console.log(`${workspace.name}: now on the ${plan} plan`);
}
if (owned.data.length === 0) console.log("That account owns no workspaces.");
