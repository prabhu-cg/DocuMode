import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/* Small static pictures of intended and existing screens. Made-up data, drawn with real tokens. */

const frame = "overflow-hidden rounded-card border bg-card text-body";
const row = "flex items-center justify-between gap-3 border-t px-5 py-3";
const pill = "rounded-pill border border-border-strong px-3 py-1 text-label text-foreground";

export function LinkImportPreview() {
  return (
    <div className={frame}>
      <div className="p-5">
        <p className="text-label text-foreground">Figma file link</p>
        <p className="mt-2 truncate rounded-input border border-input px-3 py-2 font-mono text-foreground">
          figma.com/design/acme-core
        </p>
      </div>
      <ul>
        {[
          ["Button", "4 variants", "success", "Read"],
          ["Input", "3 variants", "success", "Read"],
          ["Tooltip", "No description", "warning", "Gap noted"],
        ].map(([name, detail, tone, state]) => (
          <li key={name} className={row}>
            <span className="text-title text-foreground">{name}</span>
            <span className="flex-1 text-muted-foreground">{detail}</span>
            <Badge variant={tone as "success" | "warning"}>{state}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReviewPreview() {
  return (
    <div className={frame}>
      <p className="px-5 py-4 text-title text-foreground">Changes since the last import</p>
      <ul>
        {[
          ["Button", "New variant: Destructive"],
          ["color.border", "Value changed"],
          ["Badge", "Removed from the file"],
        ].map(([name, change]) => (
          <li key={name} className={cn(row, "flex-wrap")}>
            <span>
              <span className="block font-mono text-foreground">{name}</span>
              <span className="block text-muted-foreground">{change}</span>
            </span>
            <span className="flex gap-2">
              <span className={pill}>Accept</span>
              <span className={pill}>Reject</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TeamPreview() {
  return (
    <div className={frame}>
      <p className="px-5 py-4 text-title text-foreground">Members</p>
      <ul>
        {[
          ["sam@example.com", "Owner"],
          ["priya@example.com", "Editor"],
          ["client@example.com", "Viewer"],
        ].map(([email, role]) => (
          <li key={email} className={row}>
            <span className="truncate text-foreground">{email}</span>
            <Badge variant="outline">{role}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
