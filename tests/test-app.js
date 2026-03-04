const { test, expect } = require('@playwright/test');
const path = require('path');
const fs   = require('fs');

const API_KEY     = process.env.ANTHROPIC_API_KEY || '';
const SCREENSHOTS = path.join(__dirname, 'screenshots');
const SAMPLE_FILE = path.join(__dirname, 'samples', 'a1-basic.txt');
const FRENCH_TEXT = 'Le chien mange dans la maison. La petite fille joue avec son chat. Le professeur parle français.';

fs.mkdirSync(SCREENSHOTS, { recursive: true });

test.beforeEach(async ({ page }) => {
  await page.goto('http://localhost:8080');
  if (API_KEY) await page.fill('#api-key', API_KEY);
});

test('Test 1 — coller du texte : tuiles vertes et rouges apparaissent', async ({ page }) => {
  if (!API_KEY) {
    console.log('  ⚠ ANTHROPIC_API_KEY non définie — test ignoré');
    test.skip();
  }

  // Ensure we're on the text tab
  await page.click('#tab-btn-text');

  // Paste French text
  await page.fill('#text-input', FRENCH_TEXT);

  // Click Analyser
  await page.click('#btn-analyser');

  // Wait for tiles to appear (API call can take ~10s)
  await expect(page.locator('.word-tile').first()).toBeVisible({ timeout: 30000 });

  // Verify at least one noun tile (green) exists
  await expect(page.locator('.word-tile.noun').first()).toBeVisible({ timeout: 5000 });

  // Verify at least one verb tile (red) exists
  await expect(page.locator('.word-tile.verb').first()).toBeVisible({ timeout: 5000 });

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test1-tiles.png') });
});

test('Test 2 — upload fichier TXT : texte extrait puis tuiles apparaissent', async ({ page }) => {
  // Use a dummy key if no real key is set — the API key guard must pass so the
  // file gets read; the API call will fail with auth error but we only check
  // the file-parsing step (ocr-preview appears) unless we have a real key.
  const keyToUse = API_KEY || 'sk-ant-test-dummy-key';
  await page.fill('#api-key', keyToUse);

  // Switch to file tab
  await page.click('#tab-btn-file');

  // Upload the sample text file (setInputFiles fires the change event even on hidden inputs)
  await page.locator('#file-input').setInputFiles(SAMPLE_FILE);

  // The change handler sets the filename label — verify the file was accepted
  await expect(page.locator('#file-selected')).toContainText('a1-basic.txt', { timeout: 5000 });

  // Click Analyser (triggers file parsing; ocr-preview appears after parseFile() succeeds)
  await page.click('#btn-analyser');

  // #ocr-preview becomes visible after the text file is read (before the API call)
  await expect(page.locator('#ocr-preview')).toBeVisible({ timeout: 10000 });

  if (API_KEY) {
    // With a real key: also wait for tiles
    await expect(page.locator('.word-tile').first()).toBeVisible({ timeout: 30000 });
  } else {
    console.log('  ⚠ ANTHROPIC_API_KEY non définie — extraction de fichier validée, tuiles ignorées');
  }

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test2-file-upload.png') });
});

test("Test 3 — clic sur tuile nom : modal d'images s'ouvre avec 6 emplacements", async ({ page }) => {
  if (!API_KEY) {
    console.log('  ⚠ ANTHROPIC_API_KEY non définie — test ignoré');
    test.skip();
  }

  // Paste text and analyse
  await page.click('#tab-btn-text');
  await page.fill('#text-input', FRENCH_TEXT);
  await page.click('#btn-analyser');

  // Wait for noun tiles
  await expect(page.locator('.word-tile.noun').first()).toBeVisible({ timeout: 30000 });

  // Click the first noun tile
  await page.locator('.word-tile.noun').first().click();

  // Modal should open (overlay gets class "open")
  const overlay = page.locator('#modal-overlay');
  await expect(overlay).toHaveClass(/open/, { timeout: 5000 });

  // There should be 6 image link slots (.modal-img-link <a> elements)
  const imgLinks = overlay.locator('.modal-img-link');
  await expect(imgLinks).toHaveCount(6, { timeout: 10000 });

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test3-image-modal.png') });

  // Close modal with Escape
  await page.keyboard.press('Escape');
  await expect(overlay).not.toHaveClass(/open/, { timeout: 3000 });
});

test("Test 4 — clé API manquante : message d'erreur en français", async ({ page }) => {
  // Clear the API key (override whatever beforeEach set)
  await page.fill('#api-key', '');

  // Paste some text
  await page.click('#tab-btn-text');
  await page.fill('#text-input', FRENCH_TEXT);

  // Click Analyser
  await page.click('#btn-analyser');

  // Error message should appear (in French)
  const errorEl = page.locator('#error-msg');
  await expect(errorEl).toBeVisible({ timeout: 5000 });

  const errorText = await errorEl.textContent();
  expect(errorText.trim().length).toBeGreaterThan(5);

  await page.screenshot({ path: path.join(SCREENSHOTS, 'test4-missing-api-key.png') });
});
