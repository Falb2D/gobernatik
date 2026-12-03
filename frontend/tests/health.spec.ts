import { expect, test } from "@playwright/test";

test("el frontend recibe el estado de Django y PostgreSQL", async ({
  page,
  request,
}) => {
  const response = await request.get("/api/health/");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toEqual({ status: "ok" });

  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Servicio conectado");
});
