import { Suspense } from "react";
import { redirect } from "next/navigation";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app/app-sidebar";
import { AppHeader } from "@/components/app/app-header";
import { BreadcrumbLabelProvider } from "@/components/app/breadcrumb-context";
import { getUserProfile } from "@/lib/profile";

// The sidebar account block renders the authenticated user, a per-request read.
// Under `cacheComponents`, such reads must sit behind a Suspense boundary so the
// rest of the shell can still prerender — hence this dedicated async section.
async function AppSidebarSection() {
  const user = await getUserProfile();
  if (!user) {
    redirect("/auth/login");
  }
  return <AppSidebar user={user} />;
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <Suspense>
        <AppSidebarSection />
      </Suspense>
      <SidebarInset>
        <BreadcrumbLabelProvider>
          <AppHeader />
          <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            <Suspense>{children}</Suspense>
          </div>
        </BreadcrumbLabelProvider>
      </SidebarInset>
    </SidebarProvider>
  );
}
