"use client";

import { AiHelpView } from "@/components/AiHelpView";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export default function AiHelpPage() {
  return (
    <WorkspaceShell>
      {({ profile, sprint }) => <AiHelpView profile={profile} sprint={sprint} />}
    </WorkspaceShell>
  );
}
