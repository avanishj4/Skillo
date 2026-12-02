import { describe, it, expect } from "vitest";
import nextConfig from "../../next.config";

describe("project scaffolding", () => {
  it("configures Next.js standalone output for Cloud Run", () => {
    expect(nextConfig.output).toBe("standalone");
  });
});
