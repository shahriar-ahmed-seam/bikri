import { AppShell } from "@/components/shell/app-shell";
import { OrdersProvider } from "@/lib/order-store";
import { PitchHost } from "@/components/pitch/pitch-host";

// Single-tenant demo: the merchant id is fixed for this session. A real
// deployment would read it from the auth session / RLS claim.
const SESSION_USER_ID = "u_merchant_demo";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <OrdersProvider userId={SESSION_USER_ID}>
      <PitchHost>
        <AppShell>{children}</AppShell>
      </PitchHost>
    </OrdersProvider>
  );
}
