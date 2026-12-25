import { describe, expect, it } from "vitest";
import { runAllDiagnostics } from "@/lib/diagnostics/liveVerifier";

describe("Live 18-Assertion Diagnostics Verifier", () => {
  it("runs all 18 production checks and passes 100%", () => {
    const report = runAllDiagnostics();
    expect(report.results.length).toBeGreaterThanOrEqual(18);
    expect(report.failedCount).toBe(0);
    expect(report.passedCount).toBe(report.results.length);
  });
});
