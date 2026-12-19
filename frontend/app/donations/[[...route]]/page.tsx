import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { DonationPage } from "@/components/donations/page";
export const metadata = { title: "Donations | ShareGrid" };
export default async function Page({
  params,
}: {
  params: Promise<{ route?: string[] }>;
}) {
  const { route = [] } = await params;
  const [view = "discover", id] = route;
  if (
    route.length > 2 ||
    !["discover", "mine", "new", "food", "edit", "manage"].includes(view) ||
    ["manage", "edit"].includes(view) !== !!id ||
    (id && !/^[a-f0-9-]{36}$/.test(id))
  )
    notFound();
  const jar = await cookies();
  if (view !== "discover" && !jar.has("sg_access") && !jar.has("sg_refresh"))
    redirect("/auth/login");
  return <DonationPage view={view} id={id} />;
}
