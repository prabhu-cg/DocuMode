import { cn } from "@/lib/utils";

const NAV = [
  { group: "Foundations", items: ["Colour", "Typography", "Spacing"] },
  { group: "Components", items: ["Button", "Input", "Badge", "Card"] },
];

const PROPERTIES = [
  ["variant", "Primary, Outline, Ghost", "Primary"],
  ["size", "sm, md, lg", "md"],
  ["disabled", "true, false", "false"],
];

const TOKENS = [
  { name: "color.primary", use: "Fill", swatch: "bg-primary" },
  { name: "color.primary-foreground", use: "Label", swatch: "bg-primary-foreground" },
  { name: "color.border-strong", use: "Outline", swatch: "bg-border-strong" },
  { name: "radius.pill", use: "Shape", swatch: "rounded-pill" },
];

/** A static picture of the intended documentation layout, drawn with the real tokens. */
export function DocPreview() {
  return (
    <figure>
      <div className="overflow-hidden rounded-card border bg-card md:flex">
        <div aria-hidden="true" className="hidden w-52 shrink-0 border-r bg-surface p-5 md:block">
          <p className="text-title text-foreground">Acme system</p>
          {NAV.map((section) => (
            <div key={section.group} className="mt-5">
              <p className="px-3 text-label text-muted-foreground">{section.group}</p>
              <ul className="mt-1">
                {section.items.map((item) => (
                  <li
                    key={item}
                    className={
                      item === "Button"
                        ? "rounded-pill bg-accent px-3 py-1 font-semibold text-accent-foreground"
                        : "px-3 py-1 text-foreground"
                    }
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div aria-hidden="true" className="border-b bg-surface px-5 py-3 md:hidden">
          <p className="text-label text-muted-foreground">Acme system, Components</p>
          <ul className="mt-2 flex flex-wrap gap-1">
            {NAV[1]!.items.map((item) => (
              <li
                key={item}
                className={cn(
                  "rounded-pill px-3 py-1",
                  item === "Button"
                    ? "bg-accent font-semibold text-accent-foreground"
                    : "text-foreground",
                )}
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 flex-1 p-5 sm:p-8">
          <p className="font-display text-headline text-foreground">Button</p>
          <p className="mt-2 max-w-prose">
            Starts the main action on a screen. Use one primary button in a view and outline buttons
            for the rest.
          </p>
          <div aria-hidden="true" className="mt-5 flex flex-wrap gap-2 rounded-input border p-5">
            <span className="rounded-pill bg-primary px-5 py-2 font-semibold text-primary-foreground">
              Primary
            </span>
            <span className="rounded-pill border border-border-strong px-5 py-2 font-semibold text-foreground">
              Outline
            </span>
            <span className="px-5 py-2 font-semibold text-foreground">Ghost</span>
          </div>

          <p className="mt-6 text-title text-foreground">Properties</p>
          <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Properties">
            <table className="w-full min-w-80 text-left">
              <thead>
                <tr className="border-b text-label text-muted-foreground">
                  <th scope="col" className="py-2 pr-4">
                    Name
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    Values
                  </th>
                  <th scope="col" className="py-2">
                    Default
                  </th>
                </tr>
              </thead>
              <tbody>
                {PROPERTIES.map(([name, values, fallback]) => (
                  <tr key={name} className="border-b">
                    <th scope="row" className="py-2 pr-4 font-mono font-medium text-foreground">
                      {name}
                    </th>
                    <td className="py-2 pr-4">{values}</td>
                    <td className="py-2">{fallback}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-6 text-title text-foreground">Tokens used</p>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {TOKENS.map((token) => (
              <li key={token.name} className="flex items-center gap-3 border-b py-2">
                <span
                  aria-hidden="true"
                  className={cn("size-4 shrink-0 rounded-sm border", token.swatch)}
                />
                <code className="min-w-0 flex-1 truncate font-mono text-foreground">
                  {token.name}
                </code>
                <span className="text-muted-foreground">{token.use}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-3 text-muted-foreground">
        Product preview of a planned documentation page, with made-up content.
      </figcaption>
    </figure>
  );
}
