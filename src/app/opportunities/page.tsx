"use client";

import { useCompass } from "@/components/CompassProvider";
import { OpportunitiesView } from "@/components/OpportunitiesView";
import { WorkspaceShell } from "@/components/WorkspaceShell";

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
