import axios from "axios";
import { standaloneEngine } from "../standalone/engine";
import {
  exportStandaloneDocx,
  exportStandalonePdf,
} from "../standalone/reportExport";
import { API_BASE_URL, IS_STANDALONE } from "./mode";
import type { Session } from "./workspace";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
});

function csrfHeaders(token: string) {
  return { headers: { "X-CSRFToken": token } };
}

export interface DomainInfo {
  code: string;
  name: string;
  area: string;
  description: string;
}

export interface CapabilityLevel {
  level: number;
  name: string;
  short: string;
  description: string;
}

export interface RatingScaleItem {
  code: "N" | "P" | "L" | "F";
  name: string;
  range: string;
  score: number;
  description: string;
}

export interface EnterpriseGoal {
  code: string;
  dimension: string;
  name: string;
  priority?: number;
  mapped_alignment_goals: string[];
}

export interface AlignmentGoal {
  code: string;
  dimension: string;
  name: string;
  weight?: number;
  relative_score?: number;
  driven_by_enterprise_goals?: string[];
}

export interface CobitPractice {
  code: string;
  name: string;
}

export interface CobitObjective {
  code: string;
  domain: string;
  area: string;
  name: string;
  purpose: string;
  description: string;
  alignment_goals: string[];
  practices: CobitPractice[];
  metrics: string[];
}

export interface CobitObjectiveDetail extends CobitObjective {
  domain_info: DomainInfo | null;
  related_alignment_goals: AlignmentGoal[];
  related_enterprise_goals: EnterpriseGoal[];
  capability_levels: CapabilityLevel[];
}

export interface GlossaryConcept {
  term: string;
  category: string;
  definition: string;
}

export interface ApplicationGuide {
  id: string;
  title: string;
  summary: string;
  steps: string[];
}

export interface DesignFactorItem {
  key: string;
  label: string;
}

export interface DesignFactorOption {
  value: string;
  label: string;
}

export interface DesignFactorSchema {
  code: string;
  name: string;
  description: string;
  type: "ratings" | "goals_link" | "severity" | "choice";
  items?: DesignFactorItem[];
  options?: DesignFactorOption[];
  defaults?: Record<string, number>;
  default?: string;
}

export interface GobernapediaPayload {
  framework: string;
  total_objectives: number;
  domains: DomainInfo[];
  capability_levels: CapabilityLevel[];
  rating_scale: RatingScaleItem[];
  enterprise_goals: EnterpriseGoal[];
  alignment_goals: AlignmentGoal[];
  design_factors_schema: DesignFactorSchema[];
  objectives: CobitObjective[];
  concepts: GlossaryConcept[];
  guides: ApplicationGuide[];
}

export interface PrioritizedObjective {
  code: string;
  domain: string;
  area: string;
  name: string;
  score: number;
  relative_index: number;
  priority_level: "Crítica" | "Alta" | "Media" | "Básica";
  suggested_target_level: number;
  alignment_goals: string[];
  top_drivers: string[];
}

export interface DesignFactorsResponse {
  organization_id: number;
  organization_name: string;
  updated_at: string;
  schema: DesignFactorSchema[];
  design_factors: Record<string, Record<string, number> | string>;
  cascade: {
    enterprise_goals: EnterpriseGoal[];
    alignment_goals: AlignmentGoal[];
  };
  prioritized_objectives: PrioritizedObjective[];
  recommended_scope: string[];
}

export interface PracticeRating {
  rating: "N" | "P" | "L" | "F";
  level: number;
  notes?: string;
}

export interface ObjectiveEvaluationRow {
  id: number;
  objective_code: string;
  domain: string;
  area: string;
  name: string;
  purpose: string;
  practices: CobitPractice[];
  in_scope: boolean;
  priority_score: number;
  target_level: number;
  current_level: number;
  gap: number;
  gap_status: "critical" | "warning" | "achieved";
  practice_ratings: Record<string, PracticeRating>;
  evaluated_practices: number;
  total_practices: number;
  auditor_notes: string;
  evidence_count: number;
  action_count: number;
  updated_at: string;
}

export interface DomainSummaryRow {
  code: string;
  name: string;
  area: string;
  in_scope_count: number;
  average_current: number;
  average_target: number;
  average_gap: number;
}

export interface AssessmentKpis {
  total_objectives: number;
  in_scope_count: number;
  evaluated_count: number;
  completion_pct: number;
  overall_current_level: number;
  overall_target_level: number;
  overall_gap: number;
  critical_gaps_count: number;
  total_gaps_count: number;
  total_evidences: number;
  total_actions: number;
  completed_actions: number;
  improvement_progress_pct: number;
}

export interface AssessmentAnalytics {
  id: number;
  organization_id: number;
  organization_name: string;
  organization_sector: string;
  title: string;
  status: "draft" | "in_progress" | "completed";
  notes: string;
  created_at: string;
  updated_at: string;
  kpis: AssessmentKpis;
  domain_summary: DomainSummaryRow[];
  top_gaps: ObjectiveEvaluationRow[];
  objectives: ObjectiveEvaluationRow[];
}

export interface EvidenceItem {
  id: number;
  assessment: number;
  objective_code: string;
  title: string;
  evidence_type:
    "document" | "policy" | "record" | "interview" | "system_log" | "link";
  reference_url: string;
  original_filename: string;
  notes: string;
  verified: boolean;
  has_file: boolean;
  download_url: string | null;
  created_at: string;
}

export interface ImprovementActionItem {
  id: number;
  assessment: number;
  objective_code: string;
  objective_name: string;
  objective_domain: string;
  finding_title: string;
  finding_detail: string;
  action_title: string;
  action_description: string;
  priority: "critical" | "high" | "medium" | "low";
  status: "pending" | "in_progress" | "completed";
  responsible: string;
  due_date: string | null;
  progress: number;
  gap_at_creation: number;
  created_at: string;
  updated_at: string;
}

export interface ReportSummaryPayload {
  organization: {
    id: number;
    name: string;
    sector: string;
    scope: string;
    context: string;
  };
  design_prioritization: {
    top_alignment_goals: AlignmentGoal[];
    top_prioritized_objectives: PrioritizedObjective[];
  };
  assessment: AssessmentAnalytics;
  evidences: EvidenceItem[];
  actions: ImprovementActionItem[];
}

export interface DashboardPayload {
  organizations_count: number;
  assessments_count: number;
  organizations: { id: number; name: string; sector: string }[];
  recent_assessments: {
    id: number;
    title: string;
    status: string;
    organization_id: number;
    organization_name: string;
    created_at: string;
  }[];
  active_assessment: AssessmentAnalytics | null;
}

export interface DemoSessionResponse extends Session {
  demo?: {
    organization_id: number;
    organization_name: string;
    assessment_id: number;
    assessment_title: string;
  };
}

export async function demoAccess(token: string) {
  if (IS_STANDALONE) return standaloneEngine.demoAccess();
  return (
    await api.post<DemoSessionResponse>("demo-access/", {}, csrfHeaders(token))
  ).data;
}

export async function fetchDashboard(signal?: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getDashboard();
  return (await api.get<DashboardPayload>("dashboard/", { signal })).data;
}

export async function fetchGobernapedia(
  params?: { domain?: string; q?: string },
  signal?: AbortSignal,
) {
  if (IS_STANDALONE) return standaloneEngine.getGobernapedia(params);
  return (
    await api.get<GobernapediaPayload>("gobernapedia/", { params, signal })
  ).data;
}

export async function fetchObjectiveDetail(code: string, signal?: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getObjectiveDetail(code);
  return (
    await api.get<CobitObjectiveDetail>(`gobernapedia/objectives/${code}/`, {
      signal,
    })
  ).data;
}

export async function fetchDesignFactors(orgId: number, signal?: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getDesignFactors(orgId);
  return (
    await api.get<DesignFactorsResponse>(
      `organizations/${orgId}/design-factors/`,
      { signal },
    )
  ).data;
}

export async function saveDesignFactors(
  orgId: number,
  token: string,
  designFactors: Record<string, Record<string, number> | string>,
) {
  if (IS_STANDALONE) {
    return standaloneEngine.saveDesignFactors(orgId, designFactors);
  }
  return (
    await api.put<DesignFactorsResponse>(
      `organizations/${orgId}/design-factors/`,
      { design_factors: designFactors },
      csrfHeaders(token),
    )
  ).data;
}

export async function fetchAssessmentDetail(id: number, signal?: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getAssessmentDetail(id);
  return (await api.get<AssessmentAnalytics>(`assessments/${id}/`, { signal }))
    .data;
}

export async function updateAssessmentMeta(
  id: number,
  token: string,
  data: Partial<{ title: string; status: string; notes: string }>,
) {
  if (IS_STANDALONE) return standaloneEngine.updateAssessmentMeta(id, data);
  return (
    await api.put<AssessmentAnalytics>(
      `assessments/${id}/`,
      data,
      csrfHeaders(token),
    )
  ).data;
}

export async function initializeAssessmentScope(
  id: number,
  token: string,
  objectiveCodes?: string[],
) {
  if (IS_STANDALONE) {
    return standaloneEngine.initializeAssessmentScope(id, objectiveCodes);
  }
  return (
    await api.post<AssessmentAnalytics>(
      `assessments/${id}/initialize-scope/`,
      objectiveCodes ? { objective_codes: objectiveCodes } : {},
      csrfHeaders(token),
    )
  ).data;
}

export async function updateObjectiveEvaluation(
  assessmentId: number,
  objectiveCode: string,
  token: string,
  data: Partial<{
    in_scope: boolean;
    target_level: number;
    current_level: number;
    practice_ratings: Record<string, PracticeRating>;
    auditor_notes: string;
  }>,
) {
  if (IS_STANDALONE) {
    return standaloneEngine.updateObjectiveEvaluation(
      assessmentId,
      objectiveCode,
      data,
    );
  }
  return (
    await api.put<AssessmentAnalytics>(
      `assessments/${assessmentId}/objectives/${objectiveCode}/`,
      data,
      csrfHeaders(token),
    )
  ).data;
}

export async function fetchEvidences(
  assessmentId: number,
  objectiveCode?: string,
  signal?: AbortSignal,
) {
  if (IS_STANDALONE) {
    return standaloneEngine.getEvidences(assessmentId, objectiveCode);
  }
  return (
    await api.get<EvidenceItem[]>(`assessments/${assessmentId}/evidences/`, {
      params: objectiveCode ? { objective_code: objectiveCode } : undefined,
      signal,
    })
  ).data;
}

export async function createEvidence(
  assessmentId: number,
  token: string,
  payload: FormData,
) {
  if (IS_STANDALONE) {
    return standaloneEngine.createEvidence(assessmentId, payload);
  }
  return (
    await api.post<EvidenceItem>(
      `assessments/${assessmentId}/evidences/`,
      payload,
      {
        headers: {
          "X-CSRFToken": token,
          "Content-Type": "multipart/form-data",
        },
      },
    )
  ).data;
}

export async function deleteEvidence(evidenceId: number, token: string) {
  if (IS_STANDALONE) {
    standaloneEngine.deleteEvidence(evidenceId);
    return;
  }
  await api.delete(`evidences/${evidenceId}/`, csrfHeaders(token));
}

export async function fetchActions(assessmentId: number, signal?: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getActions(assessmentId);
  return (
    await api.get<ImprovementActionItem[]>(
      `assessments/${assessmentId}/actions/`,
      { signal },
    )
  ).data;
}

export async function generateActions(assessmentId: number, token: string) {
  if (IS_STANDALONE) return standaloneEngine.generateActions(assessmentId);
  return (
    await api.post<{ created_count: number; actions: ImprovementActionItem[] }>(
      `assessments/${assessmentId}/actions/generate/`,
      {},
      csrfHeaders(token),
    )
  ).data;
}

export async function createAction(
  assessmentId: number,
  token: string,
  data: Partial<ImprovementActionItem>,
) {
  if (IS_STANDALONE) return standaloneEngine.createAction(assessmentId, data);
  return (
    await api.post<ImprovementActionItem>(
      `assessments/${assessmentId}/actions/`,
      data,
      csrfHeaders(token),
    )
  ).data;
}

export async function updateAction(
  actionId: number,
  token: string,
  data: Partial<ImprovementActionItem>,
) {
  if (IS_STANDALONE) return standaloneEngine.updateAction(actionId, data);
  return (
    await api.patch<ImprovementActionItem>(
      `actions/${actionId}/`,
      data,
      csrfHeaders(token),
    )
  ).data;
}

export async function deleteAction(actionId: number, token: string) {
  if (IS_STANDALONE) {
    standaloneEngine.deleteAction(actionId);
    return;
  }
  await api.delete(`actions/${actionId}/`, csrfHeaders(token));
}

export async function fetchReportSummary(
  assessmentId: number,
  signal?: AbortSignal,
) {
  if (IS_STANDALONE) return standaloneEngine.getReportSummary(assessmentId);
  return (
    await api.get<ReportSummaryPayload>(
      `assessments/${assessmentId}/report-summary/`,
      { signal },
    )
  ).data;
}

export function downloadDocxReport(
  assessmentId: number,
  payload?: ReportSummaryPayload,
) {
  if (IS_STANDALONE) {
    const data = payload ?? standaloneEngine.getReportSummary(assessmentId);
    exportStandaloneDocx(data);
    return;
  }
  window.location.assign(
    `${API_BASE_URL}assessments/${assessmentId}/export/docx/`,
  );
}

export function downloadPdfReport(
  assessmentId: number,
  payload?: ReportSummaryPayload,
) {
  if (IS_STANDALONE) {
    const data = payload ?? standaloneEngine.getReportSummary(assessmentId);
    exportStandalonePdf(data);
    return;
  }
  window.location.assign(
    `${API_BASE_URL}assessments/${assessmentId}/export/pdf/`,
  );
}
