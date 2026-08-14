import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/i18n/get-lang";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { AdminSidebar } from "@/components/admin/sidebar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  const lang = await getLang();

  return (
    <LanguageProvider initialLang={lang}>
      <div className="flex min-h-screen flex-col bg-secondary/30 lg:flex-row">
        <AdminSidebar name={session.name} />
        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </LanguageProvider>
  );
}
