# STRAND Phase 3 — докази

[Звіт Phase 3](../../STRAND_PHASE_3_QA_2026-12-01.md) · [Контрольні зображення Phase 2](../../STRAND_PHASE_2_evidence/2026-12-01/INDEX.md)

## Продуктивність

- [Показники всіх прогонів, IQR і дельти](performance/metrics.json).
- [П’ять пар Lighthouse і свіжий контроль](performance/lighthouse/) · [П’ять cold/warm пар CDP](performance/cdp/) · [Журнал парування](performance/paired.log).
- [Trace запуску baseline](performance/cdp/before/diagnostic-1-trace.json.gz) · [Trace запуску кандидата](performance/cdp/after/diagnostic-1-trace.json.gz) · [Атрибуція задач](performance/trace-summary.json).
- [React Profiler](performance/cdp/profile/diagnostic-1.json) · [Атрибуція reflow через sourcemap](performance/sourcemapped-reflows.json).
- [Окремі проби](performance/trials/) · [Розміри та склад бандлів](assets/).

## Анімації

HTTP-джерело, версія рушія і CSS viewport збігаються. Аналіз trace можна виконати, розпакувавши .json.gz і відкривши в Chrome Performance або Perfetto.

- [Траса чотирьох сцен baseline](performance/animation/baseline-trace.json.gz) · [Траса кандидата](performance/animation/candidate-trace.json.gz).
- [Покадрові метрики baseline](performance/animation/baseline.json) · [Метрики кандидата](performance/animation/candidate.json).
- [Перемикання SVG/WebGL, 404 і втрата контексту](qa/stress/after/checks.json) · [DPR та прихований Canvas](qa/stress/adaptive.json) · [Нульове промальовування у Contacts](qa/stress/offscreen-after.json).

| Chrome | Hero | About | Corridor | Footer |
|---|---|---|---|---|
| 320×568 | [переглянути](sheets/motion-320x568-hero.jpg) | [переглянути](sheets/motion-320x568-about.jpg) | [переглянути](sheets/motion-320x568-corridor.jpg) | [переглянути](sheets/motion-320x568-footer.jpg) |
| 390×844 | [переглянути](sheets/motion-390x844-hero.jpg) | [переглянути](sheets/motion-390x844-about.jpg) | [переглянути](sheets/motion-390x844-corridor.jpg) | [переглянути](sheets/motion-390x844-footer.jpg) |
| 568×320 | [переглянути](sheets/motion-568x320-hero.jpg) | [переглянути](sheets/motion-568x320-about.jpg) | [переглянути](sheets/motion-568x320-corridor.jpg) | [переглянути](sheets/motion-568x320-footer.jpg) |
| 768×1024 | [переглянути](sheets/motion-768x1024-hero.jpg) | [переглянути](sheets/motion-768x1024-about.jpg) | [переглянути](sheets/motion-768x1024-corridor.jpg) | [переглянути](sheets/motion-768x1024-footer.jpg) |

Зіставлення використовує Phase 2 як візуальний контроль. Кадри 0–100% і реверс окремо збережено в visual/after/chrome/motion у розмірах браузера.

## Мобільні знімки

| Viewport | Chrome full-page | WebKit full-page | Firefox full-page |
|---|---|---|---|
| 320×568 | [переглянути](visual/after/chrome/mobile/320x568/full.jpg) | [переглянути](visual/after/webkit/mobile/320x568/full.jpg) | [переглянути](visual/after/firefox/mobile/320x568/full.jpg) |
| 360×800 | [переглянути](visual/after/chrome/mobile/360x800/full.jpg) | [переглянути](visual/after/webkit/mobile/360x800/full.jpg) | [переглянути](visual/after/firefox/mobile/360x800/full.jpg) |
| 375×812 | [переглянути](visual/after/chrome/mobile/375x812/full.jpg) | [переглянути](visual/after/webkit/mobile/375x812/full.jpg) | [переглянути](visual/after/firefox/mobile/375x812/full.jpg) |
| 390×844 | [переглянути](visual/after/chrome/mobile/390x844/full.jpg) | [переглянути](visual/after/webkit/mobile/390x844/full.jpg) | [переглянути](visual/after/firefox/mobile/390x844/full.jpg) |
| 393×852 | [переглянути](visual/after/chrome/mobile/393x852/full.jpg) | [переглянути](visual/after/webkit/mobile/393x852/full.jpg) | [переглянути](visual/after/firefox/mobile/393x852/full.jpg) |
| 412×915 | [переглянути](visual/after/chrome/mobile/412x915/full.jpg) | [переглянути](visual/after/webkit/mobile/412x915/full.jpg) | [переглянути](visual/after/firefox/mobile/412x915/full.jpg) |
| 430×932 | [переглянути](visual/after/chrome/mobile/430x932/full.jpg) | [переглянути](visual/after/webkit/mobile/430x932/full.jpg) | [переглянути](visual/after/firefox/mobile/430x932/full.jpg) |
| 440×956 | [переглянути](visual/after/chrome/mobile/440x956/full.jpg) | [переглянути](visual/after/webkit/mobile/440x956/full.jpg) | [переглянути](visual/after/firefox/mobile/440x956/full.jpg) |
| 568×320 | [переглянути](visual/after/chrome/mobile/568x320/full.jpg) | [переглянути](visual/after/webkit/mobile/568x320/full.jpg) | [переглянути](visual/after/firefox/mobile/568x320/full.jpg) |
| 768×1024 | [переглянути](visual/after/chrome/mobile/768x1024/full.jpg) | [переглянути](visual/after/webkit/mobile/768x1024/full.jpg) | [переглянути](visual/after/firefox/mobile/768x1024/full.jpg) |
| 1024×768 | [переглянути](visual/after/chrome/mobile/1024x768/full.jpg) | [переглянути](visual/after/webkit/mobile/1024x768/full.jpg) | [переглянути](visual/after/firefox/mobile/1024x768/full.jpg) |

| Рушій | 320–390 px | 393–440 px | 568–1024 px | Геометрія |
|---|---|---|---|---|
| chrome | [переглянути](sheets/mobile-chrome-1.jpg) | [переглянути](sheets/mobile-chrome-2.jpg) | [переглянути](sheets/mobile-chrome-3.jpg) | [переглянути](visual/after/chrome/mobile/index.json) |
| webkit | [переглянути](sheets/mobile-webkit-1.jpg) | [переглянути](sheets/mobile-webkit-2.jpg) | [переглянути](sheets/mobile-webkit-3.jpg) | [переглянути](visual/after/webkit/mobile/index.json) |
| firefox | [переглянути](sheets/mobile-firefox-1.jpg) | [переглянути](sheets/mobile-firefox-2.jpg) | [переглянути](sheets/mobile-firefox-3.jpg) | [переглянути](visual/after/firefox/mobile/index.json) |

## Desktop

| Chrome | Секції | Hero | About | Corridor | Footer |
|---|---|---|---|---|---|---|
| 1280×720 | [переглянути](sheets/desktop-1280x720.jpg) | [переглянути](sheets/desktop-1280x720-hero.jpg) | [переглянути](sheets/desktop-1280x720-about.jpg) | [переглянути](sheets/desktop-1280x720-corridor.jpg) | [переглянути](sheets/desktop-1280x720-footer.jpg) |
| 1440×900 | [переглянути](sheets/desktop-1440x900.jpg) | [переглянути](sheets/desktop-1440x900-hero.jpg) | [переглянути](sheets/desktop-1440x900-about.jpg) | [переглянути](sheets/desktop-1440x900-corridor.jpg) | [переглянути](sheets/desktop-1440x900-footer.jpg) |
| 1920×1080 | [переглянути](sheets/desktop-1920x1080.jpg) | [переглянути](sheets/desktop-1920x1080-hero.jpg) | [переглянути](sheets/desktop-1920x1080-about.jpg) | [переглянути](sheets/desktop-1920x1080-corridor.jpg) | [переглянути](sheets/desktop-1920x1080-footer.jpg) |
| 2560×1440 | [переглянути](sheets/desktop-2560x1440.jpg) | [переглянути](sheets/desktop-2560x1440-hero.jpg) | [переглянути](sheets/desktop-2560x1440-about.jpg) | [переглянути](sheets/desktop-2560x1440-corridor.jpg) | [переглянути](sheets/desktop-2560x1440-footer.jpg) |

[Захоплена геометрія desktop](visual/after/chrome/desktop/index.json) · [Порівняння знімків з Phase 2](sheets/desktop-deltas.json).

## Функціональність, доступність і збірки

- [Chrome](qa/browser/chrome/) · [WebKit](qa/browser/webkit/) · [Firefox](qa/browser/firefox/) · [Ранні H1 і CTA](qa/identity/) · [Вісім анкорів](qa/anchors/).
- [Цільова перевірка About, коридору і фіналу](qa/targeted/checks.json) · [Діагностика WebKit](qa/triage/).
- [Позиція Booking після відповіді Google Reviews](qa/triage/reviews-final.json) · [Ізольована проба](qa/triage/reviews-trial.json).
- [Кількість DOM та слухачів, клавіатурне відкриття послуг, проба діалогу](qa/probes/) · [Свайпи карток і робіт](qa/stress/extras.json).
- [Локальні збірки, тести і SHA](assets/qa-builds.log) · [Локальний /STRAND/](production/pages-browser.json) · [Read-only опублікованого сайту](production/deployment.json).

## Відтворення

Докази зроблено Node 24.16.0, Vite 8.3.6, Chrome 158, Playwright WebKit 27.2 і Firefox 159 на Windows. Збережені [сценарії](methods/) очікують інструменти Playwright, Lighthouse та axe в локальному кеші машини аудиту. Для переносу скоригуйте шляхи імпорту. Локальний candidate-server.mjs слухає тільки 127.0.0.1.

Зберіть snapshot Phase 2 у before, зміни Phase 3 в after, встановіть VITE_SITE_URL=https://audit.invalid, залиште VITE_BOOKING_ENDPOINT порожнім для основних замірів. Для перевірок форми зберіть before-form і after-form з фікстурним https://audit.invalid/api/booking. Після запуску сервера run-pairs.ps1 запускає 5 пар Lighthouse і 5 пар CDP. Сценарій animation.cjs починає заміри кадрів після готовності Canvas. Візуальну матрицю знято з локальної збірки з базовим шляхом /. Маршрут /STRAND/ перевірено окремо. Зовнішні запити перехоплено.
