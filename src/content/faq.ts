export const FAQ = [
  {
    question: "Can I use DocuMode today?",
    answer:
      "Not yet. The app is built and works from start to finish: sign in, import a Figma file with the plugin, review it, generate documentation, edit, publish and export. It is not open to the public yet, and it is still being tried on real files. Join the waitlist to hear when it opens.",
  },
  {
    question: "Which design tools will it import from?",
    answer:
      "Figma comes first, through a plugin that reads the file you have open and writes a file for you to upload. Token files, Penpot and others are planned or being explored. None of those is available yet.",
  },
  {
    question: "Will importing again overwrite what I wrote?",
    answer:
      "No. What the file said and what you wrote are stored apart. Importing again shows you what changed before anything is applied, and text you wrote or edited is never replaced.",
  },
  {
    question: "What if my file does not contain something?",
    answer:
      "It is marked unavailable, or unsupported if the source has no way to express it, instead of filling the gap with a guess. The plugin also lists what it could not read.",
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
