"use client";

import dynamic from "next/dynamic";
import { useCompass } from "@/components/CompassProvider";
import { WorkspaceShell } from "@/components/WorkspaceShell";

const OpportunitiesView = dynamic(
  () => import("@/components/OpportunitiesView").then((m) => m.OpportunitiesView),
  {
    loading: () => (
      <div className="space-y-6">
        <div className="h-36 rounded-3xl bg-bg-surface animate-pulse" />
        <div className="h-[420px] rounded-3xl bg-bg-surface animate-pulse" />
      </div>
    ),
  }
);

export default function OpportunitiesPage() {
  const { logs } = useCompass();

  return (
    <WorkspaceShell>
      {({ profile, sprint }) => (
        <OpportunitiesView profile={profile} sprint={sprint} logs={logs} />
      )}
    </WorkspaceShell>
  );
}
