import { expect, test } from './fixtures';
import { gotoStory } from './storybook';

// Tag sets its tooltip up only when it is first hovered or focused (see LazyTooltip). These tests check that the
// tooltip still reacts to that first hover and focus in a real browser, whose event order jsdom does not reproduce.
const STORY = 'components-content-tag--selectable-with-tooltip-no-click-toggle';
const TOOLTIP_TEXT = 'This is the tooltip text';

test.describe('Tag', () => {
  test('opens the tooltip after a delay on hover and closes it when the pointer leaves', async ({ page }) => {
    await gotoStory(page, STORY);
    const tag = page.getByRole('button', { name: /^selectable/ });
    // The tooltip is aria-hidden: the tag carries its text for screen readers.
    const tooltip = page.locator('[role="tooltip"]');

    await tag.hover();
    // Opens after 500 ms, not right away
    expect(await tooltip.count()).toBe(0);
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(TOOLTIP_TEXT);

    await page.mouse.move(0, 0);
    await expect(tooltip).toHaveCount(0);
  });

  test('opens the tooltip on keyboard focus and closes it with Escape, keeping focus on the tag', async ({ page }) => {
    await gotoStory(page, STORY);
    const tag = page.getByRole('button', { name: /^selectable/ });
    const tooltip = page.locator('[role="tooltip"]');

    await page.keyboard.press('Tab');
    await expect(tag).toBeFocused();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(TOOLTIP_TEXT);

    await page.keyboard.press('Escape');
    await expect(tooltip).toHaveCount(0);
    await expect(tag).toBeFocused();
  });
});
