import { z } from "zod";

/** Design-system management: the container that sources, data and documentation belong to. */
export const CreateDesignSystemInput = z.strictObject({
  workspaceId: z.uuid(),
  name: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional(),
});
export type CreateDesignSystemInput = z.infer<typeof CreateDesignSystemInput>;
