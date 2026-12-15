import { expect, test } from '@playwright/test';

test('submits a prompt and navigates to agent skills', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message the agent' }).fill('Summarize the weekly report');
  const sendButton = page.getByRole('button', { name: 'Send message' });
  await expect(sendButton).toBeEnabled();
  await sendButton.click();

  await expect(page.getByText('Summarize the weekly report', { exact: true })).toBeVisible();
  await expect(page.getByText(/Here is a concise starting point/)).toBeVisible({ timeout: 15_000 });

  await page.getByRole('link', { name: 'Agent skills', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agent skills' })).toBeVisible();
  await expect(page.getByText('2 active of 2')).toBeVisible();
});

test('rolls back a failed optimistic skill save and can retry', async ({ page }) => {
  await page.goto('/skills');
  await page.getByLabel('Skill name').fill('Executive briefing');
  await page.getByLabel('Instructions').fill('Lead with the decision and list key risks.');
  await page.getByLabel('Simulate a failed save').check();
  await page.getByRole('button', { name: 'Save skill' }).click();

  await expect(page.getByRole('heading', { name: 'Executive briefing' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry save' }).click();
  await expect(page.getByText('Executive briefing was added to your skills.')).toBeVisible();
  await expect(page.getByText('3 active of 3')).toBeVisible();
});

test('keeps primary navigation and new conversation available on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('button', { name: /New conversation/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Agent skills', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message the agent' })).toBeVisible();
});