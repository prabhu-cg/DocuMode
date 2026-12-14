import { TokenValueText } from "@/components/token-value";
import { plural } from "@/lib/format";
import type { DesignToken } from "@/modules/design-systems";
import { TOKEN_TYPE_LABELS } from "@/modules/publishing";

const ORDER = [
  "color",
  "typography",
  "spacing",
  "dimension",
  "effect",
  "number",
  "string",
  "boolean",
  "unsupported",
];

/** The tokens read from a file, by kind, with every mode and how developers refer to each. */
export function TokensView({ tokens }: { tokens: DesignToken[] }) {
  const groups = ORDER.map((type) => ({
    type,
    tokens: tokens.filter((t) => t.type === type),
  })).filter((g) => g.tokens.length > 0);
  return (
    <div className="flex flex-col gap-8">
      <p className="text-muted-foreground">
        {plural(tokens.length, "token")} read from your Figma variables and styles.
      </p>
      {groups.map(({ type, tokens: list }) => (
        <section key={type} aria-labelledby={`t-${type}`}>
          <h2 id={`t-${type}`} className="mb-2 font-sans text-title">
            {TOKEN_TYPE_LABELS[type] ?? type}{" "}
            <span className="font-normal text-muted-foreground">({list.length})</span>
          </h2>
          <div className="overflow-x-auto rounded-card border bg-card">
            <table className="w-full min-w-120 text-left">
              <thead>
                <tr className="text-label font-normal text-muted-foreground">
                  <th className="p-3 font-semibold">Token</th>
                  <th className="p-3 font-semibold">Value</th>
                  <th className="p-3 font-semibold">In code</th>
                </tr>
              </thead>
              <tbody>
                {list.map((token) => (
                  <tr key={token.id} className="border-t align-top">
                    <th scope="row" className="p-3 font-normal break-words text-foreground">
                      {[...token.groupPath, token.name].join(" / ")}
                      {token.description && (
                        <span className="block text-label font-normal text-muted-foreground">
                          {token.description}
                        </span>
                      )}
                    </th>
                    <td className="p-3">
                      <ul className="flex flex-col gap-1">
                        {token.values.map((value, index) => (
                          <li key={index} className="flex flex-wrap items-center gap-2">
                            {token.values.length > 1 && (
                              <span className="text-label font-normal text-muted-foreground">
                                {value.mode}
                              </span>
                            )}
                            <TokenValueText
                              type={token.type}
                              entry={
                                value.kind === "alias"
                                  ? { kind: "alias", name: value.name }
                                  : { kind: "literal", value: value.value }
                              }
                            />
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-3 font-mono break-all">
                      {token.codeSyntax ? (
                        Object.entries(token.codeSyntax).map(([k, v]) => (
                          <span key={k} className="block">
                            {k}: {v}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
