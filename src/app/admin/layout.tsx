// Passthrough layout for the /admin segment. The authenticated dashboard
// chrome lives in the (dashboard) route group so that /admin/login can render
// standalone without the sidebar or an auth redirect loop.
export default function AdminSegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
