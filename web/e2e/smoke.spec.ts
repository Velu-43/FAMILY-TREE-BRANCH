import { expect, test } from "@playwright/test";

test.describe("FAMILY TREE BRANCH critical smoke flows", () => {
  test("landing page loads, switches to Tamil, and protects living members in search", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Preserve Every Branch of Your Family Story")).toBeVisible();

    // Switch language to Tamil
    await page.getByLabel("Select Language").selectOption("ta");
    await expect(page.getByText("குடும்ப வரலாற்றின்")).toBeVisible();
    await page.getByLabel("Select Language").selectOption("en");

    // Public search finds deceased ancestor and blocks living member
    const input = page.getByPlaceholder(/Search ancestor name/i);
    await input.fill("subramanian");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("S. Subramanian")).toBeVisible();

    await input.fill("Karthik");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText(/No published deceased ancestors matched/i)).toBeVisible();
  });

  test("privacy, terms, login, and forgot-password routes load cleanly", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByText(/DPDP Notice/i)).toBeVisible();
    await page.goto("/terms");
    await expect(page.getByText(/Terms of Service/i)).toBeVisible();
    await page.goto("/login");
    await expect(page.getByRole("link", { name: /Forgot your password/i })).toBeVisible();
  });
});
