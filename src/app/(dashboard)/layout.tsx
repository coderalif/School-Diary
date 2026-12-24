import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoadingState } from "@/components/ui/states";
import { getOptionalSession } from "@/modules/identity/policy";

async function AuthGate({ children }: { children: React.ReactNode }) {
  const session = await getOptionalSession();
  if (!session) {
    redirect("/login");
  }
  return <>{children}</>;
}

/**
 * Server Component layout guard protecting all routes under (dashboard)/* by default.
 */
export default function ProtectedDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6">
          <LoadingState message="Checking authentication..." />
        </div>
      }
    >
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
