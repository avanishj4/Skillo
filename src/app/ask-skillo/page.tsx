"use client";

import dynamic from "next/dynamic";
import { WorkspaceShell } from "@/components/WorkspaceShell";

const AiHelpView = dynamic(
  () => import("@/components/AiHelpView").then((m) => m.AiHelpView),
  {
    loading: () => (
      <div className="max-w-[820px] mx-auto w-full h-[calc(100dvh-12rem)] min-h-[460px] lg:h-[calc(100dvh-9rem)] rounded-3xl bg-bg-surface animate-pulse" />
    ),
  }
);

export default function AskSkilloPage() {
  return (
    <WorkspaceShell>
      {({ profile, sprint }) => <AiHelpView profile={profile} sprint={sprint} />}
    </WorkspaceShell>
  );
}
