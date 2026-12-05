import assert from 'node:assert/strict';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

// Run against a local Vite production preview. The normal build never imports the recorder.
assert.ok(process.argv[2], 'Pass the directory of a local production build');
const dir = resolve(process.argv[2]);
const html = await readFile(join(dir, 'index.html'), 'utf8');
assert.ok(html.includes('data-hero-frame') && html.includes('</body>'), 'Expected a built STRAND Hero');
const start = `<!doctype html><html lang="uk"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>STRAND · Перевірка розрізу</title>
<main style="max-width:36em;margin:3em auto;padding:0 1em;font:18px/1.5 system-ui">
<h1>Перевірка розрізу</h1>
<p>Відразу після відкриття сайту повільно прокрути перший екран до розділу «Про нас». Повернися на початок. Повтори швидше й один раз зупини палець посеред розрізу.</p>
<p>Через 30 секунд з’явиться кнопка для збереження вимірів у файл на телефоні.</p>
<a href="./hero-cut-run.html">Почати запис на 30 секунд</a></main></html>`;
await copyFile(new URL('./record.js', import.meta.url), join(dir, 'hero-cut-record.js'));
await writeFile(join(dir, 'hero-cut-run.html'), html.replace('</body>', '<script src="./hero-cut-record.js" defer></script></body>'));
await writeFile(join(dir, 'hero-cut-qa.html'), start);
