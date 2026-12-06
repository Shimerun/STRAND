# STRAND Phase 4 — докази

[Рішення щодо релізу і чекліст](../../STRAND_PHASE_4_QA_2026-12-01.md) · [Контроль Phase 3](../../STRAND_PHASE_3_evidence/2026-12-01/INDEX.md)

## Вигляд і доступність

| Перевірка | Phase 3 | Phase 4 |
|---|---|---|
| Контраст Hero, 320×568 | [Кадр](visual/contrast/before-320x568.png) | [Кадр](visual/contrast/after-320x568.png) |
| Hero, 390×844 | [Кадр](visual/contrast/before-390x844.png) | [Кадр](visual/contrast/after-390x844.png) |
| Hero, 1440×900 | [Кадр](visual/contrast/before-1440x900.png) | [Кадр](visual/contrast/after-1440x900.png) |
| Відмова JS після натиску на запис | [Кадр](visual/booking/before-failed.jpg) | [Кадр](visual/booking/after-failed.jpg) |

- [Мобільні сцени](visual/scenes/mobile.jpg) · [Ціни, команда, діалоги і запис](visual/scenes/journey.jpg) · [Desktop сцени](visual/scenes/desktop.jpg).
- [Меню](visual/journeys/menu.jpg) · [Розгорнута сітка](visual/journeys/expanded.jpg) · [Відгуки](visual/journeys/reviews.jpg) · [Контакти з фікстурою мапи](visual/journeys/contacts.jpg).
- [Вимкнений JS](visual/booking/after-disabled.jpg) · [Відкладені шрифт і фото](visual/booking/after-delayed.jpg).
- [33 профілі контрасту](qa/contrast-final.json) · [Виміри контролю](qa/contrast-before.json) · [Геометрія на 270 комбінаціях](qa/responsive/) · [Кадри біля меж](visual/responsive/).
- [Chrome](qa/browser/chrome/) · [WebKit](qa/browser/webkit/) · [Firefox](qa/browser/firefox/) · [Зведення](qa/summary.json).

## Навігація, бронювання й анімації

- [Запуск у трьох рушіях](qa/startup/) · [8 прямих анкорів](qa/anchors/) · [Геометрія кадрів](qa/graphics/scene-geometry.json).
- [Пропуск розрізу, фокус меню й сітки, оновлення годин](qa/landmarks-menu-hours.json).
- [7 стрес-сценаріїв](qa/graphics/stress.json) · [DPR](qa/graphics/adaptive.json) · [Offscreen](qa/graphics/offscreen-after.json) · [Свайпи, миша, SVG](qa/graphics/extras.json).
- [Тайм-аут CDP після resume](qa/graphics/stress-early-poll.json) · [Повтори на контрольній і фінальній збірках](qa/graphics/lifecycle/).
- [Бронювання](qa/browser/chrome/booking.json) · [Ціни, Reviews і чинний сайт](qa/integrations/integration.json) · [Збережена позиція після відгуків](qa/integrations/reviews-phase4.json) · [EasyWeek у браузері](qa/integrations/easyweek-browser.json).

## Продуктивність

- [Lighthouse, 3 пари](performance/lighthouse-summary.json) · [Сирі звіти](performance/lighthouse/).
- [Cold/warm CDP](performance/warm-cache.json) · [Зведення з кандидатами](performance/analysis.json).
- [Проходи коридору](performance/corridor-plain.json) · [Проба eager+decode](performance/corridor-paired-decode.json) · [Трасований запуск](performance/corridor-trace.json) · [Chrome trace, без параметрів запитів і мережевих облікових даних](performance/corridor-trace-redacted.json.gz).

## Збірки й живі відповіді

- [Контроль Phase 3](production/build-base.log) · [EasyWeek](production/build-after.log) · [Фікстурна форма](production/build-after-form.log) · [Pages](production/build-pages.log) · [Тести](production/tests.log).
- [Маршрути, метадані й моделі під /STRAND/](production/pages-final.json) · [Зіставлення з публічним сайтом](production/deployment.json) · [Кореневий robots.txt](production/robots-root.json) · [Відповіді EasyWeek і Maps](production/external.json).
- [Тип Schema.org у контролі](production/schema-before.json) · [Тип у кандидата](production/schema-pages.json).

## Відтворення

[Сценарії](methods/) запускаються у тимчасовій теці. Поруч із `candidate-server.mjs` розміщуються production-збірки `before` і `before-form` (Phase 3), `after` і `after-form` (Phase 4), `trial` (Phase 2 для warm CDP) та `pages` (Phase 4). Для бенчмарків потрібні `VITE_SITE_URL=https://audit.invalid` і порожній `VITE_BOOKING_ENDPOINT`. Для `*-form` endpoint має значення `https://audit.invalid/api/booking`. `build-final.ps1` готує три профілі Phase 4. Сервер слухає 127.0.0.1.

Браузерні скрипти й Lighthouse використовують Playwright, axe і Lighthouse з кешу інструментів Windows. Для перенесення скоригуйте шляхи імпортів. Порядок Lighthouse AB / BA / AB. `warm.cjs` описує порядок cold/warm. Для аналізу Chrome trace розпакуйте gzip і відкрийте JSON у Chrome Performance або Perfetto. Для перевірок діалогів, анкорів і рендеру повторно використано сценарії Phase 3. [Сценарії Phase 3](../../STRAND_PHASE_3_evidence/2026-12-01/methods/)
