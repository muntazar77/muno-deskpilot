import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth";

export default async function HomePage() {
  const ctx = await getAuthContext();
  if (ctx.userId && ctx.activeMembership && ctx.activeOrganization) {
    redirect("/dashboard");
  }
  if (ctx.userId) {
    redirect("/onboarding");
  }
  redirect("/login");
}
