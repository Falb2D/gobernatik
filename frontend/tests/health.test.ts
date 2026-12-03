import axios from "axios";
import { afterEach, expect, test, vi } from "vitest";
import { fetchHealth } from "../src/services/health";

afterEach(() => {
  vi.restoreAllMocks();
});

test("consulta la ruta de salud y acepta la respuesta esperada", async () => {
  const get = vi
    .spyOn(axios, "get")
    .mockResolvedValue({ data: { status: "ok" } });

  await expect(fetchHealth()).resolves.toEqual({ status: "ok" });
  expect(get).toHaveBeenCalledWith("/api/health/", expect.any(Object));
});

test("rechaza una respuesta sin el estado de salud esperado", async () => {
  vi.spyOn(axios, "get").mockResolvedValue({ data: {} });

  await expect(fetchHealth()).rejects.toThrow("Respuesta de salud inesperada");
});
