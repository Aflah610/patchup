import { expect, type Page } from "@playwright/test";

export async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `horizontal overflow on ${page.url()}`).toBeLessThanOrEqual(1);
}

/** Onboard via the UI. With an email, creates an account; otherwise continues anonymously. */
export async function onboard(page: Page, email?: string) {
  await page.goto("/onboarding");
  await page.getByLabel(/18 or older/).check();
  await page.getByRole("button", { name: "Let's begin" }).click();
  await page.getByRole("checkbox", { name: "I recently experienced a breakup." }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: "Loneliness" }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("radio", { name: /I need limited contact/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  if (email) {
    await page.getByLabel("What should we call you? (optional)").fill("Sam");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-battery");
    await page.getByRole("button", { name: "Create account" }).click();
  } else {
    await page.getByRole("button", { name: "Continue without an account for now" }).click();
  }
  await page.getByRole("button", { name: "Begin Day 1" }).click();
  // Nothing is free: unpaid users land on checkout.
  await expect(page).toHaveURL(/\/unlock/);
}

/** Buy through the sandbox checkout (needs an onboarded account with an email). */
export async function pay(page: Page) {
  await page.goto("/unlock");
  await page.getByRole("button", { name: /Pay / }).click();
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByText("All 30 days are yours")).toBeVisible();
}

/** Onboard with a new email account and buy, ready to use the app. */
export async function onboardPaid(page: Page) {
  await onboard(page, uniqueEmail("buyer"));
  await pay(page);
}

export async function completeDayQuick(page: Page, day: number) {
  await page.goto(`/journey/${day}`);
  await page.getByRole("button", { name: "Hard day? 1-minute version" }).click();
  for (let i = 0; i < 8; i++) {
    const mark = page.getByRole("button", { name: `Mark Day ${day} done` });
    if (await mark.isVisible()) break;
    await page.getByRole("button", { name: /^(Start|Done, next)$/ }).click();
  }
  await page.getByRole("button", { name: `Mark Day ${day} done` }).click();
  await expect(page).toHaveURL(/\/today/);
}

export const uniqueEmail = (p: string) => `${p}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
