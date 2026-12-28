import { createFileRoute } from "@tanstack/react-router";
import { FULL_NAME } from "@/config/brand";
import { ProjectProvider } from "@/store";
import { Workspace } from "@/ui/workspace";

export interface TrySearchParams {
  focus?: boolean | undefined;
  demo?: boolean | undefined;
  sample?: string | undefined;
}

export const Route = createFileRoute("/try")({
  validateSearch: (search: Record<string, unknown>): TrySearchParams => {
    const focusVal = search["focus"];
    const demoVal = search["demo"];
    const sampleVal = search["sample"];
    return {
      focus:
        focusVal === true || focusVal === "true" || focusVal === 1 || focusVal === "1"
          ? true
          : undefined,
      demo:
        demoVal === true || demoVal === "true" || demoVal === 1 || demoVal === "1"
          ? true
          : undefined,
      sample: typeof sampleVal === "string" ? sampleVal : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: `${FULL_NAME} — Offline Sandbox` },
      {
        name: "description",
        content:
          "100% client-side, zero-network project brief sandbox with exact quote verification.",
      },
    ],
  }),
  component: TryRouteComponent,
});

function TryRouteComponent() {
  const search = Route.useSearch();
  return (
    <ProjectProvider>
      <Workspace
        autoFocusInput={Boolean(search.focus)}
        startDemo={Boolean(search.demo)}
        initialSampleId={search.sample}
      />
    </ProjectProvider>
  );
}
