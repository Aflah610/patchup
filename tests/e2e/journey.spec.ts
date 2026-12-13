import { expect, test } from "@playwright/test";
import { completeDayQuick, noHorizontalOverflow, onboard, onboardPaid, pay, uniqueEmail } from "./helpers";

test("landing page renders, and has no overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Not every patch-up");
  await noHorizontalOverflow(page);
});

test("Emergency Pause is not open without paying", async ({ page }) => {
  await page.goto("/pause");
  await expect(page).toHaveURL(/\/(unlock|onboarding)/);
});

test("Emergency Pause works for buyers", async ({ page }) => {
  await onboardPaid(page);
  await page.goto("/pause");
  await page.getByRole("button", { name: "I feel lonely tonight" }).click();
  await page.getByRole("button", { name: "Let's steady things first" }).click();
  await expect(page.getByText(/Breathe (in|out)/).first()).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Connection" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: /Message one friend/ }).click();
  await page.getByRole("button", { name: "I'll do that" }).click();
  await expect(page.getByRole("heading", { name: "You got through this moment." })).toBeVisible();
  await noHorizontalOverflow(page);
});

test("onboarding → full Day 1 session → progress survives reload", async ({ page }) => {
  await onboardPaid(page);
  await page.goto("/journey/1");
  await noHorizontalOverflow(page);
  // 1. check-in
  await page.getByRole("radio", { name: "Low" }).click();
  await page.getByRole("button", { name: "Sad" }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  // 2. learn
  await page.getByRole("button", { name: "Start the activity" }).click();
  // 3. activity: feelings + need
  await page.getByRole("button", { name: "Lonely" }).click();
  await page.getByRole("button", { name: "Fresh air" }).click();
  await expect(page.getByText("Step outside or open a window")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  // reload mid-session: should resume at the same step
  await page.reload();
  await expect(page.getByText("In real life")).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  // 5. reflection
  await page.getByLabel("What helped even a little today?").fill("Talking to my sister");
  await page.getByRole("button", { name: "Save and finish" }).click();
  await expect(page.getByText("Day 1 complete")).toBeVisible();
  await page.getByRole("button", { name: "Back to Today" }).click();
  await expect(page.getByText("Understanding the urge")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 of 30 explored")).toBeVisible();
  // reflection is saved in journey
  await page.goto("/journey");
  await page.getByRole("tab", { name: "Saved reflections" }).click();
  await expect(page.getByText("Talking to my sister")).toBeVisible();
  await noHorizontalOverflow(page);
});

test("nothing is free: Day 1 and the tools need payment, enforced on the server", async ({ page }) => {
  await onboard(page);
  const res = await page.request.get("/api/journey/1");
  expect(res.status()).toBe(402);
  expect((await res.json()).day).toBeUndefined();
  for (const path of ["/today", "/journey/1", "/support/journal", "/guide"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/unlock/);
  }
});

test("progress syncs to the server and survives sign-out / sign-in", async ({ page }) => {
  const email = uniqueEmail("sync");
  await onboard(page, email);
  await pay(page);
  await completeDayQuick(page, 1);
  await page.waitForTimeout(1500); // let the sync queue flush
  await page.goto("/me/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/signin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByText("1 of 30 explored")).toBeVisible();
});

test("Ride the Wave offers a grounding option without breathing", async ({ page }) => {
  await onboardPaid(page);
  await page.goto("/support/wave");
  await page.getByRole("button", { name: "Grounding, no breathing" }).click();
  await page.getByRole("button", { name: "Start riding the wave" }).click();
  await expect(page.getByText("Name five things you can see right now.")).toBeVisible();
  await expect(page.getByText(/Breathe (in|out)/)).toHaveCount(0);
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "I'm ready to check in" }).click();
  await expect(page.getByText("How does the wave feel now?")).toBeVisible();
});

test("scripted guide walks through today's lesson", async ({ page }) => {
  await onboardPaid(page);
  await page.goto("/today");
  await page.getByRole("link", { name: /Talk it through with your guide/ }).click();
  await expect(page).toHaveURL(/\/guide/);
  await page.getByRole("button", { name: "Walk me through today's lesson" }).click();
  await expect(page.getByText("Today is Day 1: Getting through today.")).toBeVisible();
  await page.getByRole("button", { name: "Skip to the exercise" }).click();
  await expect(page.getByRole("link", { name: /Start Day 1/ })).toBeVisible();
  await page.getByRole("button", { name: "Something else" }).click();
  await page.getByRole("button", { name: "I want to text them" }).click();
  await page.getByRole("button", { name: "Comfort" }).click();
  await expect(page.getByRole("link", { name: /Ride the Wave/ })).toBeVisible();
  await page.getByLabel("Type a message").fill("I can't sleep");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("link", { name: /Night Comfort/ })).toBeVisible();
  await noHorizontalOverflow(page);
});
