import { expect, test } from "@playwright/test";
import { completeDayQuick, noHorizontalOverflow, onboard, uniqueEmail } from "./helpers";

test("sandbox purchase unlocks premium days and games are interactive", async ({ page }) => {
  await onboard(page, uniqueEmail("buyer"));
  for (const d of [1, 2, 3]) await completeDayQuick(page, d);

  // checkout (sandbox: real server-side signature verification)
  await page.goto("/unlock");
  await noHorizontalOverflow(page);
  await page.getByRole("button", { name: /Pay \$19.99/ }).click();
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByText("All 30 days are yours")).toBeVisible();
  expect((await page.request.get("/api/journey/4")).status()).toBe(200);

  // Day 4: Fact or Fear? card sort
  await page.goto("/journey/4");
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByRole("button", { name: "Start the activity" }).click();
  await page.getByRole("button", { name: "Place in Observation" }).click();
  await expect(page.getByText("That fits.")).toBeVisible();
  await page.getByRole("button", { name: "Next thought" }).click();
  await page.getByRole("button", { name: "Place in Prediction" }).click();
  await expect(page.getByText(/Another way to see it/)).toBeVisible();
  await noHorizontalOverflow(page);

  // Garden: plant and bloom
  await page.goto("/support/garden");
  await page.getByRole("button", { name: "Plant something new" }).click();
  await page.getByRole("button", { name: /Short walk outside/ }).click();
  await page.getByRole("button", { name: "I did it" }).first().click();
  await expect(page.getByRole("button", { name: "Bloomed" })).toBeVisible();

  // Universe: add stars
  await page.goto("/support/universe");
  await page.getByLabel(/Add a star/).fill("Hiking");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("img", { name: /Hiking/ })).toBeVisible();

  // Room: place an object
  await page.goto("/support/room");
  await page.getByRole("button", { name: "A plant", exact: true }).click();
  await page.getByRole("button", { name: /Water and open the curtains/ }).click();
  await expect(page.getByText("A plant:").first()).toBeVisible();

  // Post Office: write and seal a letter, it stays private
  await page.goto("/support/letters");
  await page.getByRole("button", { name: "Unsent letter" }).click();
  await page.getByLabel("Your letter").fill("I wish we had talked more honestly.");
  await page.getByRole("button", { name: "Seal the letter" }).click();
  await expect(page.getByText("Sealed.")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/Sealed \w+ \d+/)).toBeVisible();

  // Choose Your Next Step
  await page.goto("/support/next-step");
  await page.getByRole("button", { name: "Wait until tomorrow, then decide" }).click();
  await expect(page.getByText("Often helpful")).toBeVisible();

  // Ride the Wave
  await page.goto("/support/wave");
  await page.getByRole("button", { name: "Start riding the wave" }).click();
  await page.getByRole("button", { name: "I'm ready to check in" }).click();
  await page.getByRole("button", { name: "Smaller" }).click();
  await expect(page.getByText(/Breath \d of 3/)).toBeVisible();
});
