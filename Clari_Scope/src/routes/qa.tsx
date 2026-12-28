import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { FULL_NAME } from "@/config/brand";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/qa")({
  head: () => ({
    meta: [
      { title: `${FULL_NAME} — QA` },
      { name: "description", content: "Reserved 25-case QA suite page." },
      { property: "og:title", content: `${FULL_NAME} — QA` },
      { property: "og:description", content: "Reserved 25-case QA suite page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <main className="workspace">
      <Button asChild variant="link" className="px-0">
        <Link to="/">
          <ArrowLeft />
          ClariScope workspace
        </Link>
      </Button>
      <div className="mt-8">
        <span className="status-badge mb-3">Round 3</span>
        <h1 className="page-title">25-Case Quality Assurance Suite</h1>
        <p className="mt-4 text-sm text-muted-foreground max-w-lg">
          This route is reserved for the Round 3 interactive 25-case QA runner. Deterministic Round
          2 unit tests are available via <code className="font-mono">npm test</code> and{" "}
          <Link to="/debug" className="underline text-primary">
            /debug
          </Link>
          .
        </p>
      </div>
    </main>
  ),
});
