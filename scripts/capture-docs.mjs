import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, '..');
const assets = path.join(project, 'docs', 'assets');
const sample = path.join(project, 'tests', 'fixtures', 'sample.png');
const port = 5303;

fs.mkdirSync(assets, { recursive: true });

const preview = spawn(
  'npx',
  ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { cwd: project, shell: true, stdio: 'pipe' },
);

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/`);
      if (res.ok) return;
    } catch {
      /* ждём */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Сервер предпросмотра не поднялся');
}

try {
  await waitForServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  await page.locator('#file-input').setInputFiles(sample);
  await page.locator('#svg-layer svg').waitFor({ timeout: 15000 });
  await page.waitForTimeout(500);
  await page.screenshot({
    path: path.join(assets, 'screenshot-ui.png'),
    fullPage: true,
  });

  const framesDir = path.join(assets, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });
  const values = [95, 70, 40, 15, 5, 15, 40, 70];
  for (let i = 0; i < values.length; i++) {
    await page.locator('#slider-precision').fill(String(values[i]));
    await page.waitForTimeout(350);
    await page.locator('.preview-area').screenshot({
      path: path.join(framesDir, `frame-${String(i).padStart(2, '0')}.png`),
    });
  }

  await browser.close();
  console.info('Скриншоты сохранены в docs/assets');
} finally {
  preview.kill();
}
