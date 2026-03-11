import { test, expect } from '@playwright/test';
import { TestAutomationPracticePage } from '../pages/TestAutomationPracticePage';
import testData from '../test-data/testData.json';
import { getHttpStatus } from '../utils/linkUtils';

test.describe('Scenario 2: Broken Links @P0', () => {
  test('should return expected HTTP status for each broken link (from JSON)', async ({ page, request }) => {
    const practicePage = new TestAutomationPracticePage(page);

    await practicePage.goto();
    await practicePage.expectBrokenLinksSectionVisible();

    for (const linkData of testData.brokenLinks) {
      // 1) Validate link exists on the UI.
      const link = practicePage.brokenLinkByName(linkData.name);
      await expect(link).toBeVisible();

      // 2) Validate href points to expected URL.
      const href = await practicePage.getBrokenLinkHref(linkData.name);
      expect(href).toBe(linkData.url);

      // 3) Validate the URL actually responds with the expected error status.
      const status = await getHttpStatus(request, linkData.url);
      expect(status, `HTTP status for ${linkData.name} (${linkData.url})`).toBe(linkData.expectedStatus);
    }

    // Extra sanity: the links are actually displayed.
    await expect(practicePage.brokenLinkByName('Errorcode 404')).toBeVisible();
  });

  test('should have only error-status links for Errorcode* anchors', async ({ page, request }) => {
    const practicePage = new TestAutomationPracticePage(page);
    await practicePage.goto();
    await practicePage.expectBrokenLinksSectionVisible();

    // Scope to the known broken links by accessible name pattern.
    const brokenLinks = page.getByRole('link', { name: /^Errorcode\s+\d+$/ });
    const count = await brokenLinks.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const link = brokenLinks.nth(i);
      const name = (await link.textContent())?.trim() ?? '';
      const href = await link.getAttribute('href');
      if (!href) continue;

      const status = await getHttpStatus(request, href);
      // Assert that the status is an error code (400-599).
      expect(status, `Unexpected valid link: ${name} (${href})`).toBeGreaterThanOrEqual(400);
      expect(status, `Unexpected valid link: ${name} (${href})`).toBeLessThan(600);
    }
  });




});
