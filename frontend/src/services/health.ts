import axios from "axios";
import { API_BASE_URL, IS_STANDALONE } from "./mode";

export async function fetchHealth(
  signal?: AbortSignal,
): Promise<{ status: "ok" }> {
  if (IS_STANDALONE) {
    return { status: "ok" };
  }

  const { data } = await axios.get<{ status?: string }>(
    `${API_BASE_URL}health/`,
    {
      signal,
      timeout: 5000,
    },
  );

  if (data?.status !== "ok") {
    throw new Error("Respuesta de salud inesperada");
  }

  return { status: data.status };
}
