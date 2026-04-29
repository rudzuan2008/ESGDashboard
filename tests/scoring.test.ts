import { describe, expect, it } from "vitest";
import { questions } from "@/lib/esg-data";
import { calculateEsgResult, defaultAnswers, getMaturityLevel, getRiskSignal, getScoreStatus } from "@/lib/scoring";

describe("ESG scoring", () => {
  it("matches the workbook cached baseline", () => {
    const result = calculateEsgResult(defaultAnswers());

    expect(questions).toHaveLength(65);
    expect(result.pillarScores).toEqual([
      { pillar: "Environment", score: 1, status: "Immediate Focus" },
      { pillar: "Social", score: 3, status: "Stable" },
      { pillar: "Governance", score: 1, status: "Immediate Focus" }
    ]);
    expect(result.overallScore).toBeCloseTo(1.6667, 4);
    expect(result.maturityLevel).toBe("Developing");
    expect(result.riskSignal).toBe("Critical Control Gap Detected");
  });

  it("implements maturity boundaries", () => {
    expect(getMaturityLevel(1)).toBe("Beginner");
    expect(getMaturityLevel(2)).toBe("Developing");
    expect(getMaturityLevel(3)).toBe("Managed");
    expect(getMaturityLevel(3.01)).toBe("Advanced");
  });

  it("implements status boundaries", () => {
    expect(getScoreStatus(1.5)).toBe("Immediate Focus");
    expect(getScoreStatus(2.5)).toBe("Needs Improvement");
    expect(getScoreStatus(3.5)).toBe("Stable");
    expect(getScoreStatus(4)).toBe("Strong");
  });

  it("implements risk signal boundaries", () => {
    expect(getRiskSignal(1.5)).toBe("Critical Control Gap Detected");
    expect(getRiskSignal(2.5)).toBe("Improvement Required");
    expect(getRiskSignal(2.51)).toBe("Business Systems Stable");
  });
});
