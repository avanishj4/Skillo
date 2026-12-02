import { describe, it, expect, beforeEach } from "vitest";
import {
  loadCompassState,
  saveCompassState,
  resetCompassState,
  applyRadarDelta,
  type StorageAdapter,
} from "@/lib/storage";
import { AARAV_DEMO_PROFILE, AARAV_DEMO_SPRINT } from "@/data/aarav-demo";

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("localStorage persistence & radar delta", () => {
  let mem: StorageAdapter;

  beforeEach(() => {
    mem = createMemoryStorage();
  });

  it("returns empty default state when storage is empty or corrupt", () => {
    expect(loadCompassState(mem)).toEqual({
      profile: null,
      sprint: null,
      logs: [],
    });

    mem.setItem("compass_profile", "{not valid json");
    mem.setItem("compass_sprint", "bad");
    mem.setItem("compass_logs", "bad");

    expect(loadCompassState(mem)).toEqual({
      profile: null,
      sprint: null,
      logs: [],
    });
  });

  it("round-trips profile, sprint, and logs, and resets cleanly", () => {
    saveCompassState(
      {
        profile: AARAV_DEMO_PROFILE,
        sprint: AARAV_DEMO_SPRINT,
        logs: [],
      },
      mem
    );

    const loaded = loadCompassState(mem);
    expect(loaded.profile?.name).toBe(AARAV_DEMO_PROFILE.name);
    expect(loaded.sprint?.weekNumber).toBe(1);
    expect(loaded.logs).toEqual([]);

    resetCompassState(mem);
    expect(loadCompassState(mem)).toEqual({
      profile: null,
      sprint: null,
      logs: [],
    });
  });

  it("applies radar delta and clamps each axis to [0, 100]", () => {
    const updated = applyRadarDelta(
      {
        logic: 95,
        mlFoundations: 32,
        projects: 28,
        shipping: 35,
        competition: 40,
      },
      { logic: 12, projects: 15, shipping: -50 }
    );

    expect(updated).toEqual({
      logic: 100,
      mlFoundations: 32,
      projects: 43,
      shipping: 0,
      competition: 40,
    });
  });
});
