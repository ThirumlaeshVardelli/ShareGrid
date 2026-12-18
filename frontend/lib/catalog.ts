import { z } from "zod";
const schema = z.array(
  z.object({
    id: z.string(),
    title: z.string(),
    groupName: z.string(),
    category: z.enum(["Food", "Education", "Clothing"]),
    quantity: z.string(),
    area: z.string(),
    details: z.string(),
  }),
);
export type Need = z.infer<typeof schema>[number];
export async function loadNeeds() {
  const response = await fetch("/api/v1/demo/needs", {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Catalog unavailable");
  return schema.parse(await response.json());
}
