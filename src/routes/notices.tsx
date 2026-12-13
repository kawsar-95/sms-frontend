import { createFileRoute } from "@tanstack/react-router";
import publicSiteCss from "../styles/public-site.css?url";
import { NoticesListPage } from "@/components/public-site/notices-list-page";

export const Route = createFileRoute("/notices")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { q?: string | undefined; open?: string | undefined } => ({
    q: typeof search["q"] === "string" ? (search["q"] as string) : undefined,
    open: typeof search["open"] === "string" ? (search["open"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Notices — Agradoot Preparatory and High School" },
      { name: "description", content: "All notices and result announcements published by the school." },
    ],
    links: [{ rel: "stylesheet", href: publicSiteCss }],
  }),
  component: NoticesRoute,
});

function NoticesRoute() {
  const { q, open } = Route.useSearch();
  return <NoticesListPage initialQuery={q} openKey={open} />;
}
