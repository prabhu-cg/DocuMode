import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DesignSystemFields({
  name,
  description,
}: {
  name?: string;
  description?: string | null;
}) {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required maxLength={160} defaultValue={name} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Input
          id="description"
          name="description"
          maxLength={2000}
          defaultValue={description ?? ""}
        />
      </div>
    </>
  );
}
