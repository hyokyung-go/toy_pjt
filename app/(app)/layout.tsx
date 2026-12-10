import { SiteHeader } from "@/components/site-header";

// Shell for the owner's app screens. The public resume at /resume lives
// outside this group so it never renders the auth header.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
