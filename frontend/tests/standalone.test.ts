import { beforeEach, expect, test, vi } from "vitest";
import { standaloneEngine } from "../src/standalone/engine";

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
  });
});

test("motor standalone expone 40 objetivos en GOBERNAPEDIA y caso Financiera Amazónica", () => {
  const catalog = standaloneEngine.getGobernapedia();
  expect(catalog.total_objectives).toBe(40);
  expect(catalog.domains).toHaveLength(5);
  expect(catalog.enterprise_goals).toHaveLength(13);
  expect(catalog.alignment_goals).toHaveLength(13);

  const demo = standaloneEngine.demoAccess();
  expect(demo.user?.username).toBe("demo_financiera");
  expect(demo.demo?.organization_name).toBe("Financiera Amazónica S.A.");

  const dashboard = standaloneEngine.getDashboard();
  expect(dashboard.organizations_count).toBe(1);
  expect(dashboard.active_assessment?.kpis.in_scope_count).toBe(16);
  expect(dashboard.active_assessment?.kpis.total_actions).toBe(8);
  expect(dashboard.active_assessment?.kpis.total_evidences).toBe(10);

  const orgId = demo.demo!.organization_id;
  const assessmentId = demo.demo!.assessment_id;

  const df = standaloneEngine.getDesignFactors(orgId);
  expect(df.prioritized_objectives).toHaveLength(40);

  const updatedEval = standaloneEngine.updateObjectiveEvaluation(
    assessmentId,
    "BAI06",
    {
      target_level: 4,
      practice_ratings: {
        "BAI06.01": { rating: "F", level: 4 },
        "BAI06.02": { rating: "L", level: 3 },
        "BAI06.03": { rating: "F", level: 4 },
        "BAI06.04": { rating: "L", level: 3 },
      },
    },
  );
  const bai06 = updatedEval.objectives.find(
    (o) => o.objective_code === "BAI06",
  );
  expect(bai06!.current_level).toBeGreaterThan(3);

  const report = standaloneEngine.getReportSummary(assessmentId);
  expect(report.organization.name).toBe("Financiera Amazónica S.A.");
  expect(report.actions.length).toBeGreaterThanOrEqual(8);
});
