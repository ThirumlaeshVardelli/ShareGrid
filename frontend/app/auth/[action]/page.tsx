import { notFound } from "next/navigation";
import { AuthPanel } from "@/components/auth-panel";
export default async function Page({
  params,
}: {
  params: Promise<{ action: string }>;
}) {
  const { action } = await params;
  if (
    !["login", "register", "verify", "forgot", "reset", "resend"].includes(
      action,
    )
  )
    notFound();
  return <AuthPanel action={action} />;
}
