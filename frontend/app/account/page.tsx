import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
export default async function Page() {
  const jar = await cookies();
  if (!jar.has("sg_access") && !jar.has("sg_refresh")) redirect("/auth/login");
  return <Dashboard />;
}
