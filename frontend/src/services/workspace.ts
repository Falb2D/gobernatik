import axios from "axios";
import { standaloneEngine } from "../standalone/engine";
import { API_BASE_URL, IS_STANDALONE } from "./mode";

export interface Account {
  id: number;
  username: string;
}

export interface Session {
  user: Account | null;
  csrfToken: string;
}

export interface Organization {
  id: number;
  name: string;
  sector: string;
  scope: string;
  context: string;
}

export type OrganizationInput = Omit<Organization, "id">;

export interface Assessment {
  id: number;
  title: string;
  created_at: string;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
});

function csrfHeaders(token: string) {
  return { headers: { "X-CSRFToken": token } };
}

export async function fetchSession(signal: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getSession();
  return (await api.get<Session>("session/", { signal })).data;
}

export async function signIn(
  token: string,
  credentials: Record<string, string>,
  register: boolean,
) {
  if (IS_STANDALONE) return standaloneEngine.signIn(credentials, register);
  const path = register ? "registration/" : "session/";
  return (await api.post<Session>(path, credentials, csrfHeaders(token))).data;
}

export async function signOut(token: string) {
  if (IS_STANDALONE) return standaloneEngine.signOut();
  return (await api.delete<Session>("session/", csrfHeaders(token))).data;
}

export async function fetchOrganizations(signal: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getOrganizations();
  return (await api.get<Organization[]>("organizations/", { signal })).data;
}

export async function saveOrganization(
  token: string,
  input: OrganizationInput,
  id?: number,
) {
  if (IS_STANDALONE) return standaloneEngine.saveOrganization(input, id);
  const config = csrfHeaders(token);
  if (id !== undefined) {
    return (await api.put<Organization>(`organizations/${id}/`, input, config))
      .data;
  }
  return (await api.post<Organization>("organizations/", input, config)).data;
}

export async function fetchAssessments(id: number, signal: AbortSignal) {
  if (IS_STANDALONE) return standaloneEngine.getAssessments(id);
  return (
    await api.get<Assessment[]>(`organizations/${id}/assessments/`, { signal })
  ).data;
}

export async function createAssessment(
  token: string,
  id: number,
  title: string,
) {
  if (IS_STANDALONE) return standaloneEngine.createAssessment(id, title);
  return (
    await api.post<Assessment>(
      `organizations/${id}/assessments/`,
      { title },
      csrfHeaders(token),
    )
  ).data;
}

export function errorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) {
    if (error instanceof Error && error.message) return error.message;
    return fallback;
  }
  const body: unknown = error.response?.data;
  if (!body || typeof body !== "object") return fallback;
  const fieldNames: Record<string, string> = {
    username: "Usuario",
    password1: "Contraseña",
    password2: "Confirmar contraseña",
    name: "Nombre",
    sector: "Sector",
    scope: "Alcance de TI",
    context: "Contexto",
    title: "Título",
  };
  const messages = Object.entries(body).flatMap(([field, value]) => {
    const label = fieldNames[field];
    if (typeof value === "string") return [value];
    if (!Array.isArray(value)) return [];
    return value
      .filter((item): item is string => typeof item === "string")
      .map((message) => (label ? `${label}: ${message}` : message));
  });
  return messages.length ? messages.join(" ") : fallback;
}
