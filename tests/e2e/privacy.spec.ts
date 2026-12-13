import { expect, test } from "@playwright/test";
import { onboard, pay, uniqueEmail } from "./helpers";

test("journal: write, persist, export decrypted, delete", async ({ page }) => {
  await onboard(page, uniqueEmail("journal"));
  await pay(page);
  await page.goto("/support/journal");
  await page.getByRole("button", { name: "Write an entry" }).click();
  await page.getByLabel("Journal entry").fill("Tonight felt a little easier.");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByRole("button", { name: "Write an entry" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Tonight felt a little easier.")).toHaveCount(1);

  const exp = await page.request.get("/api/account/export");
  expect(exp.status()).toBe(200);
  expect(await exp.text()).toContain("Tonight felt a little easier.");

  await page.getByText("Tonight felt a little easier.").click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Your journal is empty")).toBeVisible();
});

test("other users' data and admin APIs are not reachable", async ({ page, browser }) => {
  await onboard(page, uniqueEmail("alice"));
  await page.request.post("/api/journal", { data: { body: "alice secret" } });
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await onboard(p2, uniqueEmail("bob"));
  const bobJournal = await (await p2.request.get("/api/journal")).json();
  expect(JSON.stringify(bobJournal)).not.toContain("alice secret");
  expect((await p2.request.get("/api/admin/metrics")).status()).toBe(403);
  expect((await p2.request.post("/api/admin/entitlements", { data: { email: "x@example.com", action: "grant", reason: "hack attempt" } })).status()).toBe(403);
  // forged payment verification is rejected
  expect((await p2.request.post("/api/checkout/verify", { data: { razorpay_order_id: "order_x", razorpay_payment_id: "pay_x", razorpay_signature: "a".repeat(64) } })).status()).toBe(400);
  // unsigned webhook is rejected
  expect((await p2.request.post("/api/webhooks/razorpay", { data: { event: "payment.captured" } })).status()).toBe(400);
  await other.close();
});

test("admin dashboard shows aggregate metrics but no journal content", async ({ page }) => {
  // Dev-mode sign-in creates the account if needed; DEV_ADMIN_EMAILS grants the admin role.
  await page.goto("/signin");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("any-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/today|\/onboarding/);
  await page.goto("/admin");
  await expect(page.getByText("Registered users")).toBeVisible();
  const metrics = await (await page.request.get("/api/admin/metrics")).json();
  expect(metrics.totalUsers).toBeGreaterThan(0);
  expect(JSON.stringify(metrics)).not.toContain("secret");
});

test("account deletion removes everything", async ({ page }) => {
  await onboard(page, uniqueEmail("delete"));
  await page.goto("/me/account");
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page).toHaveURL(/\/\?deleted=1/);
  expect((await page.request.get("/api/state")).status()).toBe(401);
});
