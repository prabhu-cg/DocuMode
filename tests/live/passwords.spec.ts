import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, options);
/** What any outsider holds: the publishable key. */
const outsider = () =>
  createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);

test("a password registered by someone else never grants access", async () => {
  const email = `e2e-${crypto.randomUUID().slice(0, 8)}-victim@example.com`;
  const password = `${crypto.randomUUID()}Aa1!`;
  // Same state as a public sign-up, without sending the email.
  const signup = await admin.auth.admin.generateLink({ type: "signup", email, password });
  expect(signup.error).toBeNull();

  try {
    // The owner clicks the confirmation that the attacker's sign-up sent them.
    const owner = outsider();
    const confirmed = await owner.auth.verifyOtp({
      type: "signup",
      token_hash: signup.data.properties!.hashed_token,
    });
    expect(confirmed.data.session).not.toBeNull();

    const attack = await outsider().auth.signInWithPassword({ email, password });
    expect(attack.data.session).toBeNull();

    // Nor can a signed-in session add one.
    await owner.auth.updateUser({ password: `${password}x` });
    const later = await outsider().auth.signInWithPassword({ email, password: `${password}x` });
    expect(later.data.session).toBeNull();
  } finally {
    await admin.auth.admin.deleteUser(signup.data.user!.id);
  }
});
