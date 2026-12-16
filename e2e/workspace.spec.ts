import { expect, test } from '@playwright/test';

test('submits a prompt and navigates to agent skills', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Message the agent' }).fill('Summarize the weekly report');
  const sendButton = page.getByRole('button', { name: 'Send message' });
  await expect(sendButton).toBeEnabled();
  await sendButton.click();

  const userBubble = page.locator('.from-user .message-bubble');
  await expect(userBubble.locator('.message-author')).toHaveText('You');
  await expect(userBubble).toContainText('Summarize the weekly report');
  await expect(page.getByText(/Here is a concise starting point/)).toBeVisible({ timeout: 15_000 });

  await page.getByRole('link', { name: 'Agent skills', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Agent skills' })).toBeVisible();
  await expect(page.getByText('2 active of 2')).toBeVisible();
});

test('supports keyboard navigation and Enter submission in the chat composer', async ({ page }) => {
  await page.goto('/');

  const prompt = page.getByRole('textbox', { name: 'Message the agent' });
  const sendButton = page.getByRole('button', { name: 'Send message' });
  await prompt.fill('Submit with the keyboard');
  await prompt.focus();
  await page.keyboard.press('Tab');
  await expect(sendButton).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(prompt).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.locator('.from-user .message-bubble')).toContainText('Submit with the keyboard');
  await expect(page.getByText(/Here is a concise starting point/)).toBeVisible({ timeout: 15_000 });
});

test('rolls back a failed optimistic skill save and can retry', async ({ page }) => {
  await page.goto('/skills');
  const saveButton = page.getByRole('button', { name: 'Save skill' });
  await expect(saveButton).toBeDisabled();

  await page.getByLabel('Skill name').fill('   ');
  await page.getByLabel('Instructions').fill('   ');
  await expect(saveButton).toBeDisabled();

  await page.getByLabel('Skill name').fill('Executive briefing');
  await page.getByLabel('Instructions').fill('Lead with the decision and list key risks.');
  await expect(saveButton).toBeEnabled();
  await page.getByLabel('Simulate a failed save').check();
  await saveButton.click();

  await expect(page.getByRole('heading', { name: 'Executive briefing' })).toBeVisible();
  const errorToast = page.getByRole('alert').filter({ hasText: 'Skill wasn’t saved. Your changes are still in the form.' });
  await expect(errorToast).toHaveCSS('background-color', 'rgb(255, 241, 241)');
  await expect(errorToast).toHaveCSS('color', 'rgb(161, 38, 34)');
  await page.getByRole('button', { name: 'Retry save' }).click();
  const successToast = page.getByRole('status').filter({ hasText: 'Skill saved for this session.' });
  await expect(successToast).toHaveCSS('background-color', 'rgb(238, 240, 255)');
  await expect(successToast).toHaveCSS('color', 'rgb(79, 70, 229)');
  const saveButtonBox = await saveButton.boundingBox();
  const toastBox = await successToast.boundingBox();
  const panelBox = await page.locator('.create-panel').boundingBox();
  expect(saveButtonBox).not.toBeNull();
  expect(toastBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(toastBox!.y).toBeGreaterThan(saveButtonBox!.y + saveButtonBox!.height);
  expect(toastBox!.x).toBeGreaterThanOrEqual(panelBox!.x);
  expect(toastBox!.x + toastBox!.width).toBeLessThanOrEqual(panelBox!.x + panelBox!.width);
  await expect(page.getByText('3 active of 3')).toBeVisible();
});

test('keeps primary navigation and new conversation available on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.getByRole('button', { name: /New conversation/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Agent skills', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Message the agent' })).toBeVisible();
});

test('applies the design-system typography scale to the skills page', async ({ page }) => {
  await page.goto('/skills');

  await expect(page.locator('.skill-copy h3').first()).toHaveCSS('font-size', '16px');
  await expect(page.locator('.skill-copy p').first()).toHaveCSS('font-size', '14px');
  await expect(page.getByLabel('Skill name')).toHaveCSS('font-size', '16px');

  await page.goto('/design');
  await expect(page.locator('.type-body')).toHaveCSS('font-size', '16px');
  await expect(page.locator('.type-supporting')).toHaveCSS('font-size', '14px');
});

test('renders the chat response error state with a retry action', async ({ page }) => {
  await page.goto('/chat?sample=error');

  const errorPanel = page.getByRole('alert');
  await expect(errorPanel.getByText("Couldn't generate a response", { exact: true })).toBeVisible();
  await expect(errorPanel.getByText('Your message is still in the conversation. Try again to get a response.')).toBeVisible();
  await expect(errorPanel).toHaveCSS('background-color', 'rgb(255, 241, 241)');
  await expect(errorPanel).toHaveCSS('color', 'rgb(159, 45, 39)');
  const userBubble = page.locator('.from-user .message-bubble');
  await expect(userBubble.locator('.message-author')).toHaveText('You');
  await expect(userBubble).toHaveCSS('border-radius', '13px');
  const retryButton = errorPanel.getByRole('button', { name: 'Retry response' });
  await expect(retryButton).toBeVisible();
  await expect(retryButton).toHaveCSS('display', 'inline-flex');
  const retryBox = await retryButton.boundingBox();
  const panelBox = await errorPanel.boundingBox();
  expect(retryBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(retryBox!.width).toBeLessThan(panelBox!.width * 0.4);
});

test('scrolls the conversation when the mouse wheel is over a long chat bubble', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/chat?sample=typing');

  const conversation = page.locator('.conversation');
  const assistantBubble = page.locator('.message-row.from-assistant .message-bubble').last();
  await expect(assistantBubble).toContainText('Here is a concise starting point', { timeout: 10_000 });
  await expect(assistantBubble.locator('.typing-cursor')).toHaveCount(0, { timeout: 10_000 });
  await assistantBubble.evaluate((element) => {
    element.textContent = 'A long streamed response with readable content. '.repeat(240);
  });

  const initialMetrics = await conversation.evaluate((element) => ({
    clientHeight: element.clientHeight,
    scrollHeight: element.scrollHeight,
    overflowY: getComputedStyle(element).overflowY,
  }));
  expect(initialMetrics.overflowY).toMatch(/auto|scroll/);
  expect(initialMetrics.scrollHeight).toBeGreaterThan(initialMetrics.clientHeight);

  await assistantBubble.hover();
  await page.mouse.wheel(0, 420);
  await expect.poll(() => conversation.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test('respects wheel scrolling during a long streamed response and resumes at bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');

  const prompt = `Review this background: ${'context details '.repeat(150)}`;
  const conversation = page.locator('.conversation');
  await page.getByRole('textbox', { name: 'Message the agent' }).fill(prompt);
  await page.getByRole('button', { name: 'Send message' }).click();

  const assistantBubble = page.locator('.message-row.from-assistant .message-bubble').last();
  await expect(assistantBubble.locator('.typing-cursor')).toBeVisible();
  await assistantBubble.hover();
  await page.mouse.wheel(0, -360);
  await expect(page.getByRole('button', { name: 'Scroll to latest' })).toBeVisible();
  const pausedScrollTop = await conversation.evaluate((element) => element.scrollTop);
  const textBeforeChunk = await assistantBubble.textContent();

  await expect.poll(async () => (await assistantBubble.textContent())?.length ?? 0, { timeout: 3_000 })
    .toBeGreaterThan((textBeforeChunk?.length ?? 0) + 100);
  await expect.poll(() => conversation.evaluate((element) => element.scrollTop)).toBe(pausedScrollTop);

  await conversation.hover();
  await page.mouse.wheel(0, 4000);
  await expect.poll(() => conversation.evaluate((element) =>
    element.scrollHeight - element.scrollTop - element.clientHeight,
  )).toBeLessThan(120);
  await expect(page.getByRole('button', { name: 'Scroll to latest' })).toHaveCount(0);
});