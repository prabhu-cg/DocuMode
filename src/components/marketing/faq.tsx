import { FAQ } from "@/content/faq";
import styles from "./faq.module.css";

export function Faq() {
  return (
    <div className="border-t">
      {FAQ.map((item) => (
        <details key={item.question} className={`${styles.item} border-b`}>
          <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 rounded-input py-4 text-copy font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            {item.question}
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4 shrink-0 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </summary>
          <p className="max-w-prose pb-5">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
