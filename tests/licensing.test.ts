import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

let tempDir = "";
const originalCwd = process.cwd();

async function loadStoreInTemp() {
  tempDir = await mkdtemp(path.join(tmpdir(), "fsc3-esg-test-"));
  process.chdir(tempDir);
  vi.resetModules();
  return import("@/lib/store");
}

afterEach(async () => {
  process.chdir(originalCwd);
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
  tempDir = "";
});

describe("licensing", () => {
  it("activates an available license and rejects reuse", async () => {
    const store = await loadStoreInTemp();
    const first = await store.activateLicense("Rudzuan", "FSC3-ESG-12M-DEMO01", "ABC123");
    expect(first.ok).toBe(true);

    const second = await store.activateLicense("Second User", "FSC3-ESG-12M-DEMO01");
    expect(second.ok).toBe(false);
    expect(second.message).toContain("used");
  });

  it("creates 3-month and 12-month licenses", async () => {
    const store = await loadStoreInTemp();
    const threeMonth = await store.createLicense({ durationMonths: 3, clientName: "Short" });
    const twelveMonth = await store.createLicense({ durationMonths: 12, clientName: "Long" });

    expect(threeMonth.key).toContain("FSC3-ESG-3M-");
    expect(threeMonth.durationMonths).toBe(3);
    expect(twelveMonth.key).toContain("FSC3-ESG-12M-");
    expect(twelveMonth.durationMonths).toBe(12);
  });
});
