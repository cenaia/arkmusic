import { expect, test } from "@playwright/test";

test("renders primary layout and key controls", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "ArkMusic" })).toBeVisible();
  await expect(page.getByRole("button", { name: "导入歌单" })).toBeVisible();
  await expect(page.getByRole("button", { name: "导出顺序" })).toBeVisible();
  await expect(page.getByText("响度条")).toBeVisible();
  await expect(page.locator(".visualizer-bars .bar")).toHaveCount(48);
});

test("uses compact visualizer bars on narrow layout", async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 720 });
  await page.goto("/");

  await expect(page.locator(".visualizer-bars .bar")).toHaveCount(32);
});
