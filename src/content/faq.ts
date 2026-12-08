export const FAQ = [
  {
    question: "Can I use DocuMode today?",
    answer:
      "Not yet. Workspaces, roles and design-system records are built, but sign-in is not open to the public and importing does not exist yet. Join the waitlist to hear when it does.",
  },
  {
    question: "Which design tools will it import from?",
    answer:
      "Figma comes first, by pasting a file link. Token files, Penpot and others are planned or being explored. None is available yet.",
  },
  {
    question: "Will importing again overwrite what I wrote?",
    answer:
      "It is designed not to. What the file said and what you wrote are stored apart, and changes wait for you to accept them. This is part of the planned import.",
  },
  {
    question: "What if my file does not contain something?",
    answer:
      "The planned import is designed to mark it unavailable, or unsupported if the source has no way to express it, instead of filling the gap with a guess.",
  },
  {
    question: "What will it cost?",
    answer:
      "Our current thinking is a free plan, Pro at £9 a month and Studio at £19 a month. These are provisional, and nothing is charged today.",
  },
  {
    question: "Where is my data kept?",
    answer:
      "In a Supabase database, with the website hosted on Vercel. The privacy notice is still a draft.",
  },
] as const;
