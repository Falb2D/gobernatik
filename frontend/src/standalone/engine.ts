import rawCatalog from "./cobitCatalog.json";
import type {
  AlignmentGoal,
  ApplicationGuide,
  AssessmentAnalytics,
  CapabilityLevel,
  CobitObjective,
  CobitObjectiveDetail,
  DashboardPayload,
  DemoSessionResponse,
  DesignFactorSchema,
  DesignFactorsResponse,
  DomainInfo,
  DomainSummaryRow,
  EnterpriseGoal,
  EvidenceItem,
  GlossaryConcept,
  GobernapediaPayload,
  ImprovementActionItem,
  ObjectiveEvaluationRow,
  PracticeRating,
  PrioritizedObjective,
  RatingScaleItem,
  ReportSummaryPayload,
} from "../services/cobit";
import type {
  Account,
  Assessment,
  Organization,
  OrganizationInput,
  Session,
} from "../services/workspace";

type DesignFactorsMap = Record<string, Record<string, number> | string>;

interface CatalogShape {
  domains: DomainInfo[];
  capability_levels: CapabilityLevel[];
  rating_scale: RatingScaleItem[];
  enterprise_goals: Omit<EnterpriseGoal, "mapped_alignment_goals">[];
  alignment_goals: AlignmentGoal[];
  eg_to_ag: Record<string, string[]>;
  objectives: CobitObjective[];
  design_factors_schema: DesignFactorSchema[];
  concepts: GlossaryConcept[];
  guides: ApplicationGuide[];
  demo: {
    username: string;
    design_factors: DesignFactorsMap;
    scores: Record<
      string,
      {
        target: number;
        ratings: Record<string, ["N" | "P" | "L" | "F", number]>;
        notes: string;
      }
    >;
    evidences: {
      objective_code: string;
      title: string;
      evidence_type: EvidenceItem["evidence_type"];
      reference_url: string;
      notes: string;
    }[];
    actions: {
      objective_code: string;
      finding_title: string;
      finding_detail: string;
      action_title: string;
      action_description: string;
      priority: ImprovementActionItem["priority"];
      status: ImprovementActionItem["status"];
      responsible: string;
      due_date: string | null;
      progress: number;
      gap_at_creation: number;
    }[];
  };
}

const CATALOG = rawCatalog as unknown as CatalogShape;
const OBJECTIVES_BY_CODE: Record<string, CobitObjective> = Object.fromEntries(
  CATALOG.objectives.map((o) => [o.code, o]),
);

const STORAGE_KEY = "gobernatik_standalone_v1";
const RATING_WEIGHTS: Record<"N" | "P" | "L" | "F", number> = {
  N: 0.0,
  P: 0.35,
  L: 0.72,
  F: 1.0,
};

interface StoredUser {
  id: number;
  username: string;
  password: string;
}

interface StoredOrganization extends Organization {
  owner_id: number;
  design_factors: DesignFactorsMap;
  design_updated_at: string;
}

interface StoredObjectiveEval {
  id: number;
  objective_code: string;
  in_scope: boolean;
  priority_score: number;
  target_level: number;
  current_level: number;
  practice_ratings: Record<string, PracticeRating>;
  auditor_notes: string;
  updated_at: string;
}

interface StoredAssessment {
  id: number;
  organization_id: number;
  title: string;
  status: "draft" | "in_progress" | "completed";
  notes: string;
  created_at: string;
  updated_at: string;
  objectives: StoredObjectiveEval[];
}

interface StoredEvidence extends EvidenceItem {
  file_data_url?: string;
}

interface StandaloneDB {
  nextId: number;
  currentUserId: number | null;
  users: StoredUser[];
  organizations: StoredOrganization[];
  assessments: StoredAssessment[];
  evidences: StoredEvidence[];
  actions: ImprovementActionItem[];
}

function normText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

function defaultDesignFactors(): DesignFactorsMap {
  const result: DesignFactorsMap = {};
  for (const df of CATALOG.design_factors_schema) {
    if (df.type === "choice") {
      result[df.code] = df.default ?? "";
    } else {
      result[df.code] = { ...(df.defaults ?? {}) };
    }
  }
  return result;
}

function addImpact(
  scores: Record<string, number>,
  drivers: Record<string, string[]>,
  codes: string[],
  delta: number,
  label: string,
) {
  if (!delta) return;
  for (const code of codes) {
    if (code in scores) {
      scores[code] += delta;
      if (delta >= 4 && !drivers[code].includes(label)) {
        drivers[code].push(label);
      }
    }
  }
}

export function computeCobitPrioritization(rawFactors?: DesignFactorsMap) {
  const factors = defaultDesignFactors();
  if (rawFactors && typeof rawFactors === "object") {
    for (const [k, v] of Object.entries(rawFactors)) {
      if (k in factors) {
        if (
          typeof factors[k] === "object" &&
          typeof v === "object" &&
          v !== null
        ) {
          factors[k] = {
            ...(factors[k] as Record<string, number>),
            ...(v as Record<string, number>),
          };
        } else {
          factors[k] = v;
        }
      }
    }
  }

  const scores: Record<string, number> = {};
  const drivers: Record<string, string[]> = {};
  for (const obj of CATALOG.objectives) {
    scores[obj.code] = 0;
    drivers[obj.code] = [];
  }

  // 1. Cascada de Metas (DF2)
  const df2 = (factors.DF2 as Record<string, number>) ?? {};
  const agWeights: Record<string, number> = {};
  const agSources: Record<string, string[]> = {};
  for (const ag of CATALOG.alignment_goals) {
    agWeights[ag.code] = 0;
    agSources[ag.code] = [];
  }

  for (const eg of CATALOG.enterprise_goals) {
    const w = Number(df2[eg.code] ?? 3);
    if (w <= 0) continue;
    for (const agCode of CATALOG.eg_to_ag[eg.code] ?? []) {
      agWeights[agCode] = (agWeights[agCode] ?? 0) + w;
      if (w >= 4) agSources[agCode].push(eg.code);
    }
  }

  const maxAg = Math.max(...Object.values(agWeights), 1);
  const cascadeAlignment: AlignmentGoal[] = CATALOG.alignment_goals
    .map((ag) => ({
      ...ag,
      weight: Math.round(agWeights[ag.code] * 10) / 10,
      relative_score: Math.round((agWeights[ag.code] / maxAg) * 100),
      driven_by_enterprise_goals: agSources[ag.code],
    }))
    .sort(
      (a, b) =>
        (b.relative_score ?? 0) - (a.relative_score ?? 0) ||
        a.code.localeCompare(b.code),
    );

  for (const obj of CATALOG.objectives) {
    for (const agCode of obj.alignment_goals) {
      scores[obj.code] += ((agWeights[agCode] ?? 0) / maxAg) * 14;
    }
    if (scores[obj.code] >= 22) {
      drivers[obj.code].push("Cascada de Metas (DF2)");
    }
  }

  // 2. DF1 Estrategia Empresarial
  const df1 = (factors.DF1 as Record<string, number>) ?? {};
  if (Number(df1.innovation ?? 3) >= 4) {
    addImpact(
      scores,
      drivers,
      ["APO02", "APO04", "BAI02", "BAI03", "BAI05", "EDM02"],
      12,
      "DF1: Innovación",
    );
  }
  if (Number(df1.client_service ?? 3) >= 4) {
    addImpact(
      scores,
      drivers,
      ["APO08", "APO09", "APO11", "DSS01", "DSS02", "DSS04"],
      11,
      "DF1: Servicio al cliente",
    );
  }
  if (Number(df1.growth ?? 3) >= 4) {
    addImpact(
      scores,
      drivers,
      ["APO02", "APO03", "APO05", "BAI01", "BAI11", "EDM02"],
      10,
      "DF1: Crecimiento",
    );
  }
  if (Number(df1.cost_leadership ?? 3) >= 4) {
    addImpact(
      scores,
      drivers,
      ["APO06", "APO10", "BAI09", "EDM04", "MEA01"],
      10,
      "DF1: Liderazgo en costos",
    );
  }

  // 3. DF3 Perfil de Riesgo
  const df3 = (factors.DF3 as Record<string, number>) ?? {};
  const secRisk = Number(df3.security_cyber ?? 3);
  if (secRisk >= 4) {
    addImpact(
      scores,
      drivers,
      ["APO12", "APO13", "DSS05", "EDM03", "BAI10"],
      (secRisk - 2) * 9,
      "DF3: Riesgo cibernético",
    );
  }
  const contRisk = Number(df3.service_disruption ?? 3);
  if (contRisk >= 4) {
    addImpact(
      scores,
      drivers,
      ["DSS04", "BAI04", "DSS01", "DSS02", "DSS03"],
      (contRisk - 2) * 8,
      "DF3: Riesgo de continuidad",
    );
  }
  const chgRisk = Number(df3.change_failure ?? 3);
  if (chgRisk >= 4) {
    addImpact(
      scores,
      drivers,
      ["BAI06", "BAI07", "BAI10", "BAI03", "APO11"],
      (chgRisk - 2) * 8,
      "DF3: Riesgo de cambios",
    );
  }
  const regRisk = Number(df3.regulatory_noncompliance ?? 3);
  if (regRisk >= 4) {
    addImpact(
      scores,
      drivers,
      ["MEA03", "MEA02", "MEA04", "EDM01", "APO01", "DSS06"],
      (regRisk - 2) * 8,
      "DF3: Riesgo regulatorio",
    );
  }
  const tpRisk = Number(df3.third_party ?? 3);
  if (tpRisk >= 4) {
    addImpact(
      scores,
      drivers,
      ["APO10", "APO09", "DSS01", "APO12"],
      (tpRisk - 2) * 7,
      "DF3: Riesgo de proveedores",
    );
  }

  // 4. DF4 Problemas I&T
  const df4 = (factors.DF4 as Record<string, number>) ?? {};
  const pSec = Number(df4.security_incidents ?? 1);
  if (pSec >= 2) {
    addImpact(
      scores,
      drivers,
      ["APO13", "DSS05", "APO12", "MEA02"],
      pSec === 2 ? 10 : 20,
      "DF4: Incidentes de seguridad",
    );
  }
  const pChg = Number(df4.failed_changes ?? 1);
  if (pChg >= 2) {
    addImpact(
      scores,
      drivers,
      ["BAI06", "BAI07", "BAI10", "BAI03"],
      pChg === 2 ? 10 : 20,
      "DF4: Cambios fallidos",
    );
  }
  const pOut = Number(df4.service_outages ?? 1);
  if (pOut >= 2) {
    addImpact(
      scores,
      drivers,
      ["DSS04", "DSS01", "DSS02", "DSS03", "BAI04"],
      pOut === 2 ? 10 : 20,
      "DF4: Interrupciones de servicio",
    );
  }
  const pAud = Number(df4.audit_findings ?? 1);
  if (pAud >= 2) {
    addImpact(
      scores,
      drivers,
      ["MEA03", "MEA02", "MEA04", "APO01", "EDM01"],
      pAud === 2 ? 9 : 18,
      "DF4: Hallazgos de auditoría",
    );
  }
  const pSha = Number(df4.shadow_it ?? 1);
  if (pSha >= 2) {
    addImpact(
      scores,
      drivers,
      ["APO02", "APO05", "APO08", "EDM01", "EDM05"],
      pSha === 2 ? 8 : 15,
      "DF4: Desalineamiento TI-Negocio",
    );
  }

  // 5-10 Choices
  if (factors.DF5 === "high") {
    addImpact(
      scores,
      drivers,
      ["APO13", "DSS05", "DSS04", "APO12", "EDM03", "BAI10"],
      14,
      "DF5: Amenazas altas",
    );
  }
  if (factors.DF6 === "high") {
    addImpact(
      scores,
      drivers,
      [
        "MEA03",
        "MEA02",
        "MEA04",
        "APO01",
        "APO12",
        "APO13",
        "DSS06",
        "EDM01",
        "EDM03",
      ],
      15,
      "DF6: Cumplimiento alto",
    );
  } else if (factors.DF6 === "low") {
    addImpact(
      scores,
      drivers,
      ["MEA03", "MEA04"],
      -8,
      "DF6: Cumplimiento bajo",
    );
  }
  if (factors.DF7 === "strategic") {
    addImpact(
      scores,
      drivers,
      [
        "EDM01",
        "EDM02",
        "EDM03",
        "APO02",
        "APO03",
        "APO05",
        "BAI02",
        "DSS04",
        "MEA01",
      ],
      10,
      "DF7: TI Estratégica",
    );
  } else if (factors.DF7 === "turnaround") {
    addImpact(
      scores,
      drivers,
      ["APO02", "APO04", "BAI01", "BAI02", "BAI05", "BAI11"],
      10,
      "DF7: TI en Transformación",
    );
  } else if (factors.DF7 === "factory") {
    addImpact(
      scores,
      drivers,
      ["DSS01", "DSS02", "DSS03", "DSS04", "BAI04", "BAI06"],
      10,
      "DF7: TI Fábrica",
    );
  }
  if (factors.DF8 === "hybrid" || factors.DF8 === "outsourced") {
    addImpact(
      scores,
      drivers,
      ["APO09", "APO10", "DSS01", "MEA01"],
      factors.DF8 === "hybrid" ? 8 : 16,
      "DF8: Abastecimiento con terceros/nube",
    );
  }
  if (factors.DF9 === "agile_devops") {
    addImpact(
      scores,
      drivers,
      ["BAI02", "BAI03", "BAI06", "BAI07", "BAI10", "APO04"],
      11,
      "DF9: Ágil / DevOps",
    );
  } else if (factors.DF9 === "hybrid") {
    addImpact(
      scores,
      drivers,
      ["BAI01", "BAI06", "BAI07", "BAI11"],
      6,
      "DF9: Implementación Híbrida",
    );
  }
  if (factors.DF10 === "first_mover") {
    addImpact(
      scores,
      drivers,
      ["APO02", "APO04", "APO03", "BAI02", "BAI03"],
      10,
      "DF10: Pionero tecnológico",
    );
  }

  const vals = Object.values(scores);
  const minS = Math.min(...vals);
  const maxS = Math.max(...vals);
  const span = Math.max(maxS - minS, 1);

  const prioritized: PrioritizedObjective[] = CATALOG.objectives.map((obj) => {
    const raw = scores[obj.code];
    const normalized = Math.round(((raw - minS) / span) * 100);
    const rel = Math.max(
      -100,
      Math.min(
        100,
        Math.round(((raw - (minS + span * 0.35)) / (span * 0.65)) * 100),
      ),
    );
    let targetLevel = 2;
    let priorityLabel: PrioritizedObjective["priority_level"] = "Básica";
    if (normalized >= 78) {
      targetLevel = 4;
      priorityLabel = "Crítica";
    } else if (normalized >= 55) {
      targetLevel = 3;
      priorityLabel = "Alta";
    } else if (normalized >= 32) {
      targetLevel = 2;
      priorityLabel = "Media";
    }

    return {
      code: obj.code,
      domain: obj.domain,
      area: obj.area,
      name: obj.name,
      score: normalized,
      relative_index: rel,
      priority_level: priorityLabel,
      suggested_target_level: targetLevel,
      alignment_goals: obj.alignment_goals,
      top_drivers: drivers[obj.code].slice(0, 4),
    };
  });

  prioritized.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));

  return {
    design_factors: factors,
    cascade: {
      enterprise_goals: CATALOG.enterprise_goals.map((eg) => ({
        ...eg,
        priority: Number(df2[eg.code] ?? 3),
        mapped_alignment_goals: CATALOG.eg_to_ag[eg.code] ?? [],
      })),
      alignment_goals: cascadeAlignment,
    },
    prioritized_objectives: prioritized,
    recommended_scope: prioritized.slice(0, 15).map((o) => o.code),
  };
}

function computeCurrentLevelFromPractices(
  objectiveCode: string,
  practiceRatings: Record<string, PracticeRating>,
  explicitLevel?: number,
): number {
  const obj = OBJECTIVES_BY_CODE[objectiveCode.toUpperCase()];
  if (!obj) return Math.round((explicitLevel ?? 0) * 100) / 100;
  if (!practiceRatings || Object.keys(practiceRatings).length === 0) {
    return explicitLevel !== undefined
      ? Math.round(Math.max(0, Math.min(5, explicitLevel)) * 100) / 100
      : 0;
  }

  const scored: number[] = [];
  for (const practice of obj.practices) {
    const entry = practiceRatings[practice.code];
    if (!entry) continue;
    const rating = entry.rating;
    const weight = RATING_WEIGHTS[rating] ?? 0;
    if (entry.level !== undefined && entry.level !== null) {
      const lvl = Math.max(0, Math.min(5, Number(entry.level)));
      if (rating === "N") scored.push(Math.min(lvl, 0.5));
      else if (rating === "P") scored.push(Math.round(lvl * 0.65 * 100) / 100);
      else if (rating === "L") scored.push(Math.round(lvl * 0.9 * 100) / 100);
      else scored.push(lvl);
    } else {
      scored.push(Math.round(weight * 4 * 100) / 100);
    }
  }

  if (scored.length === 0) {
    return explicitLevel !== undefined
      ? Math.round(Math.max(0, Math.min(5, explicitLevel)) * 100) / 100
      : 0;
  }
  const avg = scored.reduce((a, b) => a + b, 0) / scored.length;
  return Math.round(Math.max(0, Math.min(5, avg)) * 100) / 100;
}

function buildInitialSeedDB(): StandaloneDB {
  let seq = 1;
  const next = () => seq++;
  const now = new Date().toISOString();

  const demoUserId = next();
  const demoOrgId = next();
  const demoAssessmentId = next();

  const prio = computeCobitPrioritization(CATALOG.demo.design_factors);
  const prioMap = Object.fromEntries(
    prio.prioritized_objectives.map((p) => [p.code, p]),
  );

  const objectives: StoredObjectiveEval[] = CATALOG.objectives.map((obj) => {
    const cfg = CATALOG.demo.scores[obj.code];
    if (cfg) {
      const practiceRatings: Record<string, PracticeRating> = {};
      for (const [pCode, [rating, level]] of Object.entries(cfg.ratings)) {
        practiceRatings[pCode] = { rating, level, notes: "" };
      }
      const cur = computeCurrentLevelFromPractices(obj.code, practiceRatings);
      return {
        id: next(),
        objective_code: obj.code,
        in_scope: true,
        priority_score: prioMap[obj.code].score,
        target_level: cfg.target,
        current_level: cur,
        practice_ratings: practiceRatings,
        auditor_notes: cfg.notes,
        updated_at: now,
      };
    }
    return {
      id: next(),
      objective_code: obj.code,
      in_scope: false,
      priority_score: prioMap[obj.code].score,
      target_level: prioMap[obj.code].suggested_target_level,
      current_level: 0,
      practice_ratings: {},
      auditor_notes: "",
      updated_at: now,
    };
  });

  const evidences: StoredEvidence[] = CATALOG.demo.evidences.map((e) => ({
    id: next(),
    assessment: demoAssessmentId,
    objective_code: e.objective_code,
    title: e.title,
    evidence_type: e.evidence_type,
    reference_url: e.reference_url,
    original_filename: "",
    notes: e.notes,
    verified: true,
    has_file: false,
    download_url: null,
    created_at: now,
  }));

  const actions: ImprovementActionItem[] = CATALOG.demo.actions.map((a) => {
    const meta = OBJECTIVES_BY_CODE[a.objective_code];
    return {
      id: next(),
      assessment: demoAssessmentId,
      objective_code: a.objective_code,
      objective_name: meta?.name ?? a.objective_code,
      objective_domain: meta?.domain ?? "",
      finding_title: a.finding_title,
      finding_detail: a.finding_detail,
      action_title: a.action_title,
      action_description: a.action_description,
      priority: a.priority,
      status: a.status,
      responsible: a.responsible,
      due_date: a.due_date,
      progress: a.progress,
      gap_at_creation: a.gap_at_creation,
      created_at: now,
      updated_at: now,
    };
  });

  return {
    nextId: seq,
    currentUserId: null,
    users: [
      {
        id: demoUserId,
        username: CATALOG.demo.username,
        password: "GobernaTIK2026!",
      },
    ],
    organizations: [
      {
        id: demoOrgId,
        owner_id: demoUserId,
        name: "Financiera Amazónica S.A.",
        sector: "Sector Financiero / Microfinanzas (Perú)",
        scope:
          "Gerencia de Tecnologías de la Información, Banca Digital y Seguridad de la Información",
        context:
          "Entidad financiera regulada por la SBS en Perú con alta exigencia normativa y de ciberseguridad, en proceso de modernización de canales digitales (banca móvil, billetera y pasarela de pagos), priorizando el cierre de brechas en gestión de cambios (BAI06), continuidad del servicio (DSS04) y seguridad de la información (APO13 / DSS05).",
        design_factors: structuredClone(CATALOG.demo.design_factors),
        design_updated_at: now,
      },
    ],
    assessments: [
      {
        id: demoAssessmentId,
        organization_id: demoOrgId,
        title: "Evaluación Integral de Gobierno y Gestión de TI — 2026",
        status: "in_progress",
        notes:
          "Evaluación basada en COBIT 2019 enfocada en los 16 objetivos prioritarios derivados de la Cascada de Metas y Factores de Diseño (DF1–DF10) para la Gerencia de TI, Banca Digital y Seguridad de la Información.",
        created_at: now,
        updated_at: now,
        objectives,
      },
    ],
    evidences,
    actions,
  };
}

function loadDB(): StandaloneDB {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StandaloneDB;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.organizations)
      ) {
        return parsed;
      }
    }
  } catch {
    // fallback to fresh seed
  }
  const fresh = buildInitialSeedDB();
  saveDB(fresh);
  return fresh;
}

function saveDB(db: StandaloneDB) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors gracefully
  }
}

function requireCurrentUser(db: StandaloneDB): StoredUser {
  const user = db.users.find((u) => u.id === db.currentUserId);
  if (!user)
    throw new Error("Debes iniciar sesión para realizar esta operación.");
  return user;
}

function buildAnalytics(
  db: StandaloneDB,
  assessment: StoredAssessment,
): AssessmentAnalytics {
  const org = db.organizations.find((o) => o.id === assessment.organization_id);
  const evidences = db.evidences.filter((e) => e.assessment === assessment.id);
  const actions = db.actions.filter((a) => a.assessment === assessment.id);

  const evCount: Record<string, number> = {};
  for (const e of evidences) {
    evCount[e.objective_code] = (evCount[e.objective_code] ?? 0) + 1;
  }
  const actCount: Record<string, number> = {};
  for (const a of actions) {
    actCount[a.objective_code] = (actCount[a.objective_code] ?? 0) + 1;
  }

  const serialized: ObjectiveEvaluationRow[] = assessment.objectives
    .map((item) => {
      const meta = OBJECTIVES_BY_CODE[item.objective_code];
      const gap =
        Math.round((item.target_level - item.current_level) * 100) / 100;
      const gapStatus: ObjectiveEvaluationRow["gap_status"] =
        gap >= 1.5 ? "critical" : gap > 0.25 ? "warning" : "achieved";
      return {
        id: item.id,
        objective_code: item.objective_code,
        domain: meta?.domain ?? "",
        area: meta?.area ?? "",
        name: meta?.name ?? item.objective_code,
        purpose: meta?.purpose ?? "",
        practices: meta?.practices ?? [],
        in_scope: item.in_scope,
        priority_score: item.priority_score,
        target_level: item.target_level,
        current_level: Math.round(item.current_level * 100) / 100,
        gap,
        gap_status: gapStatus,
        practice_ratings: item.practice_ratings,
        evaluated_practices: Object.keys(item.practice_ratings ?? {}).length,
        total_practices: meta?.practices.length ?? 0,
        auditor_notes: item.auditor_notes,
        evidence_count: evCount[item.objective_code] ?? 0,
        action_count: actCount[item.objective_code] ?? 0,
        updated_at: item.updated_at,
      };
    })
    .sort(
      (a, b) =>
        b.priority_score - a.priority_score ||
        a.objective_code.localeCompare(b.objective_code),
    );

  const inScope = serialized.filter((o) => o.in_scope);
  const domainSummary: DomainSummaryRow[] = CATALOG.domains.map((d) => {
    const domItems = inScope.filter((o) => o.domain === d.code);
    const avgCur = domItems.length
      ? Math.round(
          (domItems.reduce((s, r) => s + r.current_level, 0) /
            domItems.length) *
            100,
        ) / 100
      : 0;
    const avgTgt = domItems.length
      ? Math.round(
          (domItems.reduce((s, r) => s + r.target_level, 0) / domItems.length) *
            100,
        ) / 100
      : 0;
    return {
      code: d.code,
      name: d.name,
      area: d.area,
      in_scope_count: domItems.length,
      average_current: avgCur,
      average_target: avgTgt,
      average_gap: Math.round((avgTgt - avgCur) * 100) / 100,
    };
  });

  const evaluatedInScope = inScope.filter(
    (r) => r.evaluated_practices > 0 || r.current_level > 0,
  );
  const overallCurrent = inScope.length
    ? Math.round(
        (inScope.reduce((s, r) => s + r.current_level, 0) / inScope.length) *
          100,
      ) / 100
    : 0;
  const overallTarget = inScope.length
    ? Math.round(
        (inScope.reduce((s, r) => s + r.target_level, 0) / inScope.length) *
          100,
      ) / 100
    : 0;
  const overallGap = Math.round((overallTarget - overallCurrent) * 100) / 100;
  const criticalGaps = inScope
    .filter((r) => r.gap > 0.25)
    .sort((a, b) => b.gap - a.gap || b.priority_score - a.priority_score);
  const completedActions = actions.filter(
    (a) => a.status === "completed",
  ).length;
  const avgActionProgress = actions.length
    ? Math.round(actions.reduce((s, a) => s + a.progress, 0) / actions.length)
    : 0;

  return {
    id: assessment.id,
    organization_id: assessment.organization_id,
    organization_name: org?.name ?? "Organización",
    organization_sector: org?.sector ?? "",
    title: assessment.title,
    status: assessment.status,
    notes: assessment.notes,
    created_at: assessment.created_at,
    updated_at: assessment.updated_at,
    kpis: {
      total_objectives: CATALOG.objectives.length,
      in_scope_count: inScope.length,
      evaluated_count: evaluatedInScope.length,
      completion_pct: inScope.length
        ? Math.round((evaluatedInScope.length / inScope.length) * 100)
        : 0,
      overall_current_level: overallCurrent,
      overall_target_level: overallTarget,
      overall_gap: overallGap,
      critical_gaps_count: inScope.filter((r) => r.gap >= 1.5).length,
      total_gaps_count: criticalGaps.length,
      total_evidences: evidences.length,
      total_actions: actions.length,
      completed_actions: completedActions,
      improvement_progress_pct: avgActionProgress,
    },
    domain_summary: domainSummary,
    top_gaps: criticalGaps.slice(0, 8),
    objectives: serialized,
  };
}

// ======= Public API mirrors =======

export const standaloneEngine = {
  getSession(): Session {
    const db = loadDB();
    const user = db.users.find((u) => u.id === db.currentUserId);
    const account: Account | null = user
      ? { id: user.id, username: user.username }
      : null;
    return { user: account, csrfToken: "standalone-local-token" };
  },

  signIn(credentials: Record<string, string>, register: boolean): Session {
    const db = loadDB();
    const username = (credentials.username ?? "").trim();
    if (!username) throw new Error("Ingresa un nombre de usuario válido.");

    if (register) {
      const p1 = credentials.password1 ?? "";
      const p2 = credentials.password2 ?? "";
      if (p1.length < 8) {
        throw new Error("Contraseña: debe tener al menos 8 caracteres.");
      }
      if (p1 !== p2) {
        throw new Error("Confirmar contraseña: las contraseñas no coinciden.");
      }
      if (
        db.users.some(
          (u) => u.username.toLowerCase() === username.toLowerCase(),
        )
      ) {
        throw new Error("Usuario: este nombre de usuario ya está en uso.");
      }
      const user: StoredUser = { id: db.nextId++, username, password: p1 };
      db.users.push(user);
      db.currentUserId = user.id;
      saveDB(db);
      return {
        user: { id: user.id, username: user.username },
        csrfToken: "standalone-local-token",
      };
    }

    const password = credentials.password ?? "";
    const found = db.users.find(
      (u) => u.username === username && u.password === password,
    );
    if (!found) {
      throw new Error("Usuario o contraseña incorrectos.");
    }
    db.currentUserId = found.id;
    saveDB(db);
    return {
      user: { id: found.id, username: found.username },
      csrfToken: "standalone-local-token",
    };
  },

  signOut(): Session {
    const db = loadDB();
    db.currentUserId = null;
    saveDB(db);
    return { user: null, csrfToken: "standalone-local-token" };
  },

  demoAccess(): DemoSessionResponse {
    const db = loadDB();
    let demoUser = db.users.find((u) => u.username === CATALOG.demo.username);
    if (!demoUser) {
      const fresh = buildInitialSeedDB();
      demoUser = fresh.users[0];
      db.users.push(demoUser);
      db.organizations.push(...fresh.organizations);
      db.assessments.push(...fresh.assessments);
      db.evidences.push(...fresh.evidences);
      db.actions.push(...fresh.actions);
      db.nextId = Math.max(db.nextId, fresh.nextId + 10);
    }
    db.currentUserId = demoUser.id;
    saveDB(db);

    const org = db.organizations.find((o) => o.owner_id === demoUser.id)!;
    const assessment = db.assessments.find(
      (a) => a.organization_id === org.id,
    )!;

    return {
      user: { id: demoUser.id, username: demoUser.username },
      csrfToken: "standalone-local-token",
      demo: {
        organization_id: org.id,
        organization_name: org.name,
        assessment_id: assessment.id,
        assessment_title: assessment.title,
      },
    };
  },

  getDashboard(): DashboardPayload {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const orgs = db.organizations.filter((o) => o.owner_id === user.id);
    const orgIds = new Set(orgs.map((o) => o.id));
    const assessments = db.assessments
      .filter((a) => orgIds.has(a.organization_id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const active = assessments[0] ? buildAnalytics(db, assessments[0]) : null;

    return {
      organizations_count: orgs.length,
      assessments_count: assessments.length,
      organizations: orgs.map((o) => ({
        id: o.id,
        name: o.name,
        sector: o.sector,
      })),
      recent_assessments: assessments.slice(0, 6).map((a) => ({
        id: a.id,
        title: a.title,
        status: a.status,
        organization_id: a.organization_id,
        organization_name:
          orgs.find((o) => o.id === a.organization_id)?.name ?? "",
        created_at: a.created_at,
      })),
      active_assessment: active,
    };
  },

  getGobernapedia(params?: {
    domain?: string;
    q?: string;
  }): GobernapediaPayload {
    const domain = (params?.domain ?? "").trim().toUpperCase();
    const query = normText((params?.q ?? "").trim());

    const filteredObjectives = CATALOG.objectives.filter((obj) => {
      if (domain && obj.domain !== domain) return false;
      if (!query) return true;
      const hay = normText(
        [
          obj.code,
          obj.name,
          obj.purpose,
          obj.description,
          ...obj.practices.map((p) => p.name),
        ].join(" "),
      );
      return hay.includes(query);
    });

    const filteredConcepts = CATALOG.concepts.filter((c) => {
      if (!query) return true;
      return normText(`${c.term} ${c.category} ${c.definition}`).includes(
        query,
      );
    });

    return {
      framework: "COBIT 2019",
      total_objectives: CATALOG.objectives.length,
      domains: CATALOG.domains,
      capability_levels: CATALOG.capability_levels,
      rating_scale: CATALOG.rating_scale,
      enterprise_goals: CATALOG.enterprise_goals.map((eg) => ({
        ...eg,
        mapped_alignment_goals: CATALOG.eg_to_ag[eg.code] ?? [],
      })),
      alignment_goals: CATALOG.alignment_goals,
      design_factors_schema: CATALOG.design_factors_schema,
      objectives: filteredObjectives,
      concepts: filteredConcepts,
      guides: CATALOG.guides,
    };
  },

  getObjectiveDetail(code: string): CobitObjectiveDetail {
    const obj = OBJECTIVES_BY_CODE[code.toUpperCase()];
    if (!obj) throw new Error(`Objetivo COBIT '${code}' no encontrado.`);
    const agMap = Object.fromEntries(
      CATALOG.alignment_goals.map((a) => [a.code, a]),
    );
    const egMap = Object.fromEntries(
      CATALOG.enterprise_goals.map((e) => [
        e.code,
        { ...e, mapped_alignment_goals: CATALOG.eg_to_ag[e.code] ?? [] },
      ]),
    );
    return {
      ...obj,
      domain_info: CATALOG.domains.find((d) => d.code === obj.domain) ?? null,
      related_alignment_goals: obj.alignment_goals
        .map((c) => agMap[c])
        .filter(Boolean),
      related_enterprise_goals: Object.entries(CATALOG.eg_to_ag)
        .filter(([, ags]) => ags.some((ag) => obj.alignment_goals.includes(ag)))
        .map(([egCode]) => egMap[egCode])
        .filter(Boolean),
      capability_levels: CATALOG.capability_levels,
    };
  },

  getOrganizations(): Organization[] {
    const db = loadDB();
    const user = requireCurrentUser(db);
    return db.organizations
      .filter((o) => o.owner_id === user.id)
      .map(({ id, name, sector, scope, context }) => ({
        id,
        name,
        sector,
        scope,
        context,
      }));
  },

  saveOrganization(input: OrganizationInput, id?: number): Organization {
    const db = loadDB();
    const user = requireCurrentUser(db);
    if (id !== undefined) {
      const existing = db.organizations.find(
        (o) => o.id === id && o.owner_id === user.id,
      );
      if (!existing) throw new Error("Organización no encontrada.");
      existing.name = input.name;
      existing.sector = input.sector;
      existing.scope = input.scope;
      existing.context = input.context;
      saveDB(db);
      return {
        id: existing.id,
        name: existing.name,
        sector: existing.sector,
        scope: existing.scope,
        context: existing.context,
      };
    }

    const now = new Date().toISOString();
    const created: StoredOrganization = {
      id: db.nextId++,
      owner_id: user.id,
      name: input.name,
      sector: input.sector,
      scope: input.scope,
      context: input.context,
      design_factors: defaultDesignFactors(),
      design_updated_at: now,
    };
    db.organizations.push(created);
    saveDB(db);
    return {
      id: created.id,
      name: created.name,
      sector: created.sector,
      scope: created.scope,
      context: created.context,
    };
  },

  getDesignFactors(orgId: number): DesignFactorsResponse {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const org = db.organizations.find(
      (o) => o.id === orgId && o.owner_id === user.id,
    );
    if (!org) throw new Error("Organización no encontrada.");
    const computed = computeCobitPrioritization(org.design_factors);
    return {
      organization_id: org.id,
      organization_name: org.name,
      updated_at: org.design_updated_at,
      schema: CATALOG.design_factors_schema,
      ...computed,
    };
  },

  saveDesignFactors(
    orgId: number,
    factors: DesignFactorsMap,
  ): DesignFactorsResponse {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const org = db.organizations.find(
      (o) => o.id === orgId && o.owner_id === user.id,
    );
    if (!org) throw new Error("Organización no encontrada.");
    const computed = computeCobitPrioritization(factors);
    org.design_factors = computed.design_factors;
    org.design_updated_at = new Date().toISOString();
    saveDB(db);
    return {
      organization_id: org.id,
      organization_name: org.name,
      updated_at: org.design_updated_at,
      schema: CATALOG.design_factors_schema,
      ...computed,
    };
  },

  getAssessments(orgId: number): Assessment[] {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const org = db.organizations.find(
      (o) => o.id === orgId && o.owner_id === user.id,
    );
    if (!org) throw new Error("Organización no encontrada.");
    return db.assessments
      .filter((a) => a.organization_id === org.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(({ id, title, created_at }) => ({ id, title, created_at }));
  },

  createAssessment(orgId: number, title: string): Assessment {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const org = db.organizations.find(
      (o) => o.id === orgId && o.owner_id === user.id,
    );
    if (!org) throw new Error("Organización no encontrada.");

    const prio = computeCobitPrioritization(org.design_factors);
    const recSet = new Set(prio.recommended_scope);
    const now = new Date().toISOString();

    const assessment: StoredAssessment = {
      id: db.nextId++,
      organization_id: org.id,
      title,
      status: "draft",
      notes: "",
      created_at: now,
      updated_at: now,
      objectives: prio.prioritized_objectives.map((p) => ({
        id: db.nextId++,
        objective_code: p.code,
        in_scope: recSet.has(p.code),
        priority_score: p.score,
        target_level: p.suggested_target_level,
        current_level: 0,
        practice_ratings: {},
        auditor_notes: "",
        updated_at: now,
      })),
    };
    db.assessments.push(assessment);
    saveDB(db);
    return {
      id: assessment.id,
      title: assessment.title,
      created_at: assessment.created_at,
    };
  },

  getAssessmentDetail(id: number): AssessmentAnalytics {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const assessment = db.assessments.find((a) => a.id === id);
    if (!assessment) throw new Error("Evaluación no encontrada.");
    const org = db.organizations.find(
      (o) => o.id === assessment.organization_id && o.owner_id === user.id,
    );
    if (!org) throw new Error("No autorizado.");
    return buildAnalytics(db, assessment);
  },

  updateAssessmentMeta(
    id: number,
    data: Partial<{ title: string; status: string; notes: string }>,
  ): AssessmentAnalytics {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const assessment = db.assessments.find((a) => a.id === id);
    if (!assessment) throw new Error("Evaluación no encontrada.");
    const org = db.organizations.find(
      (o) => o.id === assessment.organization_id && o.owner_id === user.id,
    );
    if (!org) throw new Error("No autorizado.");

    if (data.title !== undefined) assessment.title = data.title;
    if (data.status !== undefined) {
      assessment.status = data.status as StoredAssessment["status"];
    }
    if (data.notes !== undefined) assessment.notes = data.notes;
    assessment.updated_at = new Date().toISOString();
    saveDB(db);
    return buildAnalytics(db, assessment);
  },

  initializeAssessmentScope(id: number, codes?: string[]): AssessmentAnalytics {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const assessment = db.assessments.find((a) => a.id === id);
    if (!assessment) throw new Error("Evaluación no encontrada.");
    const org = db.organizations.find(
      (o) => o.id === assessment.organization_id && o.owner_id === user.id,
    );
    if (!org) throw new Error("No autorizado.");

    const prio = computeCobitPrioritization(org.design_factors);
    const prioMap = Object.fromEntries(
      prio.prioritized_objectives.map((p) => [p.code, p]),
    );
    const targetSet = new Set(
      (codes ?? prio.recommended_scope).map((c) => c.toUpperCase()),
    );
    const now = new Date().toISOString();

    for (const ev of assessment.objectives) {
      ev.in_scope = targetSet.has(ev.objective_code);
      ev.priority_score =
        prioMap[ev.objective_code]?.score ?? ev.priority_score;
      ev.updated_at = now;
    }
    if (assessment.status === "draft") assessment.status = "in_progress";
    assessment.updated_at = now;
    saveDB(db);
    return buildAnalytics(db, assessment);
  },

  updateObjectiveEvaluation(
    assessmentId: number,
    code: string,
    data: Partial<{
      in_scope: boolean;
      target_level: number;
      current_level: number;
      practice_ratings: Record<string, PracticeRating>;
      auditor_notes: string;
    }>,
  ): AssessmentAnalytics {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const assessment = db.assessments.find((a) => a.id === assessmentId);
    if (!assessment) throw new Error("Evaluación no encontrada.");
    const org = db.organizations.find(
      (o) => o.id === assessment.organization_id && o.owner_id === user.id,
    );
    if (!org) throw new Error("No autorizado.");

    const ev = assessment.objectives.find(
      (o) => o.objective_code === code.toUpperCase(),
    );
    if (!ev) throw new Error("Objetivo no encontrado.");

    if (data.in_scope !== undefined) ev.in_scope = data.in_scope;
    if (data.target_level !== undefined) ev.target_level = data.target_level;
    if (data.auditor_notes !== undefined) ev.auditor_notes = data.auditor_notes;
    if (data.practice_ratings !== undefined) {
      ev.practice_ratings = data.practice_ratings;
      ev.current_level = computeCurrentLevelFromPractices(
        ev.objective_code,
        data.practice_ratings,
        data.current_level,
      );
    } else if (data.current_level !== undefined) {
      ev.current_level =
        Math.round(Math.max(0, Math.min(5, data.current_level)) * 100) / 100;
    }
    ev.updated_at = new Date().toISOString();
    if (assessment.status === "draft" && ev.current_level > 0) {
      assessment.status = "in_progress";
    }
    assessment.updated_at = ev.updated_at;
    saveDB(db);
    return buildAnalytics(db, assessment);
  },

  getEvidences(assessmentId: number, objCode?: string): EvidenceItem[] {
    const db = loadDB();
    requireCurrentUser(db);
    return db.evidences
      .filter(
        (e) =>
          e.assessment === assessmentId &&
          (!objCode || e.objective_code === objCode.toUpperCase()),
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async createEvidence(
    assessmentId: number,
    formData: FormData,
  ): Promise<EvidenceItem> {
    const db = loadDB();
    requireCurrentUser(db);
    const objCode = String(formData.get("objective_code") ?? "").toUpperCase();
    const title = String(formData.get("title") ?? "").trim();
    const evidenceType = String(
      formData.get("evidence_type") ?? "document",
    ) as EvidenceItem["evidence_type"];
    const referenceUrl = String(formData.get("reference_url") ?? "").trim();
    const notes = String(formData.get("notes") ?? "").trim();
    const file = formData.get("file");

    let fileDataUrl: string | undefined;
    let originalFilename = "";
    if (file instanceof File && file.size > 0) {
      originalFilename = file.name;
      if (file.size <= 1_500_000) {
        fileDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ""));
          reader.onerror = () => resolve("");
          reader.readAsDataURL(file);
        });
      }
    }

    const id = db.nextId++;
    const item: StoredEvidence = {
      id,
      assessment: assessmentId,
      objective_code: objCode,
      title,
      evidence_type: evidenceType,
      reference_url: referenceUrl,
      original_filename: originalFilename,
      notes,
      verified: true,
      has_file: Boolean(fileDataUrl),
      download_url: fileDataUrl || null,
      file_data_url: fileDataUrl,
      created_at: new Date().toISOString(),
    };
    db.evidences.push(item);
    saveDB(db);
    return item;
  },

  deleteEvidence(id: number): void {
    const db = loadDB();
    requireCurrentUser(db);
    db.evidences = db.evidences.filter((e) => e.id !== id);
    saveDB(db);
  },

  getActions(assessmentId: number): ImprovementActionItem[] {
    const db = loadDB();
    requireCurrentUser(db);
    return db.actions.filter((a) => a.assessment === assessmentId);
  },

  generateActions(assessmentId: number) {
    const db = loadDB();
    requireCurrentUser(db);
    const assessment = db.assessments.find((a) => a.id === assessmentId);
    if (!assessment) throw new Error("Evaluación no encontrada.");
    const analytics = buildAnalytics(db, assessment);
    const existingCodes = new Set(
      db.actions
        .filter((a) => a.assessment === assessmentId)
        .map((a) => a.objective_code),
    );

    let createdCount = 0;
    const now = new Date();
    for (const row of analytics.objectives) {
      if (
        !row.in_scope ||
        row.gap <= 0.25 ||
        existingCodes.has(row.objective_code)
      ) {
        continue;
      }
      const gap = row.gap;
      const priority: ImprovementActionItem["priority"] =
        gap >= 1.75
          ? "critical"
          : gap >= 1.0
            ? "high"
            : gap >= 0.5
              ? "medium"
              : "low";
      const days =
        priority === "critical"
          ? 45
          : priority === "high"
            ? 75
            : priority === "medium"
              ? 120
              : 150;
      const due = new Date(now.getTime() + days * 86_400_000)
        .toISOString()
        .slice(0, 10);
      const meta = OBJECTIVES_BY_CODE[row.objective_code];
      const practicesStr = (meta?.practices ?? [])
        .slice(0, 3)
        .map((p) => p.code)
        .join(", ");

      db.actions.push({
        id: db.nextId++,
        assessment: assessmentId,
        objective_code: row.objective_code,
        objective_name: row.name,
        objective_domain: row.domain,
        finding_title: `Brecha de capacidad en ${row.objective_code} (${row.current_level.toFixed(1)} vs. objetivo ${row.target_level})`,
        finding_detail: `El objetivo ${row.objective_code} — ${row.name} presenta una brecha de ${gap.toFixed(2)} niveles respecto a la capacidad objetivo.`,
        action_title: `Fortalecer controles y prácticas de ${row.objective_code}: ${row.name}`,
        action_description: `Formalizar procedimientos, controles verificables y métricas en las prácticas clave (${practicesStr}) para elevar la capacidad hasta el Nivel ${row.target_level}.`,
        priority,
        status: "pending",
        responsible: "Gerencia de TI / Oficial de Gobierno de TI",
        due_date: due,
        progress: 0,
        gap_at_creation: gap,
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
      });
      createdCount++;
    }
    saveDB(db);
    return {
      created_count: createdCount,
      actions: db.actions.filter((a) => a.assessment === assessmentId),
    };
  },

  createAction(
    assessmentId: number,
    data: Partial<ImprovementActionItem>,
  ): ImprovementActionItem {
    const db = loadDB();
    requireCurrentUser(db);
    const code = (data.objective_code ?? "APO01").toUpperCase();
    const meta = OBJECTIVES_BY_CODE[code];
    const now = new Date().toISOString();
    const item: ImprovementActionItem = {
      id: db.nextId++,
      assessment: assessmentId,
      objective_code: code,
      objective_name: meta?.name ?? code,
      objective_domain: meta?.domain ?? "",
      finding_title: data.finding_title ?? "",
      finding_detail: data.finding_detail ?? "",
      action_title: data.action_title ?? "",
      action_description: data.action_description ?? "",
      priority: data.priority ?? "high",
      status: data.status ?? "pending",
      responsible: data.responsible ?? "",
      due_date: data.due_date ?? null,
      progress: data.progress ?? 0,
      gap_at_creation: data.gap_at_creation ?? 0,
      created_at: now,
      updated_at: now,
    };
    db.actions.push(item);
    saveDB(db);
    return item;
  },

  updateAction(
    actionId: number,
    data: Partial<ImprovementActionItem>,
  ): ImprovementActionItem {
    const db = loadDB();
    requireCurrentUser(db);
    const item = db.actions.find((a) => a.id === actionId);
    if (!item) throw new Error("Acción no encontrada.");
    Object.assign(item, data, { updated_at: new Date().toISOString() });
    saveDB(db);
    return item;
  },

  deleteAction(actionId: number): void {
    const db = loadDB();
    requireCurrentUser(db);
    db.actions = db.actions.filter((a) => a.id !== actionId);
    saveDB(db);
  },

  getReportSummary(assessmentId: number): ReportSummaryPayload {
    const db = loadDB();
    const user = requireCurrentUser(db);
    const assessment = db.assessments.find((a) => a.id === assessmentId);
    if (!assessment) throw new Error("Evaluación no encontrada.");
    const org = db.organizations.find(
      (o) => o.id === assessment.organization_id && o.owner_id === user.id,
    );
    if (!org) throw new Error("No autorizado.");

    const prio = computeCobitPrioritization(org.design_factors);
    return {
      organization: {
        id: org.id,
        name: org.name,
        sector: org.sector,
        scope: org.scope,
        context: org.context,
      },
      design_prioritization: {
        top_alignment_goals: prio.cascade.alignment_goals.slice(0, 5),
        top_prioritized_objectives: prio.prioritized_objectives.slice(0, 10),
      },
      assessment: buildAnalytics(db, assessment),
      evidences: db.evidences.filter((e) => e.assessment === assessment.id),
      actions: db.actions.filter((a) => a.assessment === assessment.id),
    };
  },
};
