const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');

// GEMINI_API_KEY signals that the local server is running with a real key.
// Tests that require actual word extraction are skipped when it's absent.
const GEMINI_KEY  = process.env.GEMINI_API_KEY || '';
const SCREENSHOTS = path.join(__dirname, 'screenshots');
const SAMPLE_FILE = path.join(__dirname, 'samples', 'a1-basic.txt');
const FRENCH_TEXT = 'Le chien mange dans la maison. La petite fille joue avec son chat. Le professeur parle français.';

fs.mkdirSync(SCREENSHOTS, { recursive: true });

test.beforeEach(async ({ page }) => {
  await page.goto('http://localhost:8080');
});

test('Test 1 — coller du texte : tuiles vertes et rouges apparaissent', async ({ page }) => {
  test.skip(!GEMINI_KEY, 'nécessite le serveur avec GEMINI_API_KEY');

  await page.click('#tab-btn-text');
  await page.fill('#text-input', FRENCH_TEXT);
  await page.click('#btn-analyser');

  // Wait for tiles to appear (Gemini call can take ~5-10s)
  await expect(page.locator('.word-tile').first()).toBeVisible({ timeout: 30000 });

  // Verify at least one noun tile (green) and one verb tile (red)
  await expect(page.locator('.word-tile.noun').first()).toBeVisible({ timeout: 5000 });
  await expect(page.locator('.word-tile.verb').first()).toBeVisible({ timeout: 5000 });

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test1-tiles.png') });
});

test('Test 2 — upload fichier TXT : texte extrait puis tuiles apparaissent', async ({ page }) => {
  test.skip(!GEMINI_KEY, 'nécessite le serveur avec GEMINI_API_KEY');

  await page.click('#tab-btn-file');
  await page.locator('#file-input').setInputFiles(SAMPLE_FILE);

  await expect(page.locator('#file-selected')).toContainText('a1-basic.txt', { timeout: 5000 });

  await page.click('#btn-analyser');

  // OCR preview appears after file is parsed (before the API call)
  await expect(page.locator('#ocr-preview')).toBeVisible({ timeout: 10000 });

  // With a real server key, tiles should appear too
  await expect(page.locator('.word-tile').first()).toBeVisible({ timeout: 30000 });

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test2-file-upload.png') });
});

test("Test 3 — clic sur tuile nom : modal d'images s'ouvre avec 6 emplacements", async ({ page }) => {
  test.skip(!GEMINI_KEY, 'nécessite le serveur avec GEMINI_API_KEY');

  await page.click('#tab-btn-text');
  await page.fill('#text-input', FRENCH_TEXT);
  await page.click('#btn-analyser');

  await expect(page.locator('.word-tile.noun').first()).toBeVisible({ timeout: 30000 });
  await page.locator('.word-tile.noun').first().click();

  const overlay = page.locator('#modal-overlay');
  await expect(overlay).toHaveClass(/open/, { timeout: 5000 });

  const imgLinks = overlay.locator('.modal-img-link');
  await expect(imgLinks).toHaveCount(6, { timeout: 10000 });

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test3-image-modal.png') });

  await page.keyboard.press('Escape');
  await expect(overlay).not.toHaveClass(/open/, { timeout: 3000 });
});

test("Test 4 — texte vide : message d'erreur en français", async ({ page }) => {
  // Pure UI test — no server or API key needed.
  // Submitting with empty text triggers a French inline error message.
  await page.click('#tab-btn-text');
  // Leave text input empty
  await page.click('#btn-analyser');

  const errorEl = page.locator('#error-msg');
  await expect(errorEl).toBeVisible({ timeout: 5000 });

  const errorText = await errorEl.textContent();
  expect(errorText.trim().length).toBeGreaterThan(5);

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test4-empty-text-error.png') });
});
