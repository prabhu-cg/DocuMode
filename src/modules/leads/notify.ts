import "server-only";
import { logError } from "@/lib/errors/log";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { CONTACT_TOPICS } from "@/content/forms";

/**
 * Opens a GitHub issue saying that a contact message arrived.
 *
 * THE REPOSITORY IS PUBLIC. Only the topic and the record id may be sent: never the name,
 * email address or message. The parameter type is deliberately that narrow.
 *
 * Best effort: the message is already stored, so a failure here is logged and swallowed.
 */
export async function notifyContactMessage(record: {
  id: string;
  topic: keyof typeof CONTACT_TOPICS;
}): Promise<void> {
  const token = process.env.GITHUB_ISSUES_TOKEN;
  const repo = process.env.GITHUB_ISSUES_REPO;
  if (!token || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return;

  try {
    // One ceiling for everyone, so form spam cannot flood the issue tracker.
    await enforceRateLimit("contactIssue", "all");
    const response = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "documode-website",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        title: `Contact message: ${CONTACT_TOPICS[record.topic]}`,
        body: [
          "A message arrived through the website contact form.",
          "",
          `Reference: \`${record.id}\``,
          "",
          "Read it in Supabase, Table Editor, `contact_messages`. Do not copy personal details into this issue.",
        ].join("\n"),
        labels: ["contact"],
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) logError("contact.issue_failed", { status: response.status });
  } catch (error) {
    logError("contact.issue_failed", { error });
  }
}
