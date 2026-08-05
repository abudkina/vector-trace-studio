import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const sample = path.join(dir, '../fixtures/sample.png');

test.describe('Вектор Трейс Студия', () => {
  test('интерфейс на русском и основные элементы видны', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Вектор.*Студия/i })).toBeVisible();
    await expect(page.getByLabel('Порог')).toBeVisible();
    await expect(page.getByLabel('Сглаживание')).toBeVisible();
    await expect(page.getByLabel('Точность')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Скачать SVG' })).toBeDisabled();
    await expect(page.locator('body')).not.toContainText(/\bUpload\b|\bDownload\b|\bThreshold\b/);
  });

  test('загрузка файла → предпросмотр → скачивание SVG', async ({ page }) => {
    await page.goto('/');

    await page.locator('#file-input').setInputFiles(sample);

    await expect(page.locator('#status')).toContainText(/Готово|Контуров|Загружено/, {
      timeout: 15_000,
    });
    await expect(page.locator('#svg-layer svg')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Скачать SVG' })).toBeEnabled();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Скачать SVG' }).click();
    const file = await downloadPromise;
    expect(file.suggestedFilename()).toMatch(/\.svg$/i);
  });

  test('ползунки меняют параметры и перестраивают пути', async ({ page }) => {
    await page.goto('/');
    await page.locator('#file-input').setInputFiles(sample);
    await expect(page.locator('#svg-layer svg')).toBeVisible({ timeout: 15_000 });

    const before = await page.locator('#svg-layer path').getAttribute('d');

    await page.getByLabel('Порог').fill('40');
    await page.getByLabel('Сглаживание').fill('4');
    await page.getByLabel('Точность').fill('10');

    await expect
      .poll(async () => page.locator('#svg-layer path').getAttribute('d'), {
        timeout: 10_000,
      })
      .not.toBe(before);

    await expect(page.locator('#val-threshold')).toHaveText('40');
  });

  test('невалидный URL показывает русскую ошибку', async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder('https://пример.рф/логотип.png').fill('это-не-ссылка');
    await page.getByRole('button', { name: 'Загрузить изображение по ссылке' }).click();
    await expect(page.locator('#error')).toBeVisible();
    await expect(page.locator('#error')).toContainText(/Адрес|неверно|Укажите/);
  });

  test('сброс настроек возвращает значения по умолчанию', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Порог').fill('10');
    await page.getByRole('button', { name: 'Сбросить настройки к значениям по умолчанию' }).click();
    await expect(page.locator('#val-threshold')).toHaveText('128');
  });

  test('мобильная ширина 320px не ломает вёрстку', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Вектор/ })).toBeVisible();
    const panel = page.locator('.panel');
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(320);
  });

  test('слайдер До/После меняет границу сравнения', async ({ page }) => {
    await page.goto('/');
    await page.locator('#file-input').setInputFiles(sample);
    await expect(page.locator('#svg-layer svg')).toBeVisible({ timeout: 15_000 });

    await page.getByLabel('До / После').fill('20');
    await expect(page.locator('#val-compare')).toHaveText('20%');
    await expect(page.locator('#compare-after')).toHaveCSS('clip-path', /inset\(0px 0px 0px 20%\)|inset\(0 0 0 20%\)/);
  });

  test('редактор узлов открывается после трассировки', async ({ page }) => {
    await page.goto('/');
    await page.locator('#file-input').setInputFiles(sample);
    await expect(page.locator('#svg-layer svg')).toBeVisible({ timeout: 15_000 });

    await page.getByRole('link', { name: 'Редактор узлов' }).first().click();
    await expect(page).toHaveURL(/#\/editor/);
    await expect(page.getByRole('heading', { name: /Редактор/ })).toBeVisible();
    await expect(page.locator('#editor-canvas')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Упростить контуры ещё сильнее' })).toBeVisible();

    await page.getByRole('button', { name: 'Упростить контуры ещё сильнее' }).click();
    await expect(page.locator('#editor-status')).toContainText(/Подчистка|узлов/);

    await page.getByRole('button', { name: 'Применить правки и вернуться в студию' }).click();
    await expect(page).toHaveURL(/#\/?$/);
    await expect(page.getByRole('heading', { name: /Вектор/ })).toBeVisible();
  });
});
