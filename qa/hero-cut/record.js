// Local QA only. The paired run carries the control recording across pages in this tab.
(() => {
  const started = new Date().toISOString();
  const samples = [], events = [];
  const mark = (kind, ...values) => events.push([Math.round(performance.now()), kind, ...values]);
  const hero = document.getElementById('top');
  const frame = hero.querySelector('[data-hero-frame]');
  const query = new URLSearchParams(location.search);
  const paired = query.has('pair');
  const startup = !paired && query.has('startup');
  const restore = [];
  if (startup) {
    // In this diagnostic only, record synchronous waits. GPU work can continue after a call returns.
    function observe(proto, name) {
      const original = proto?.[name];
      if (typeof original !== 'function') return;
      const descriptor = Object.getOwnPropertyDescriptor(proto, name);
      if (descriptor && !descriptor.writable) return;
      function timed(...args) {
        const context = name === 'getContext';
        if (context && args[0] !== 'webgl2') return original.apply(this, args);
        const begin = performance.now();
        try {
          return original.apply(this, args);
        } finally {
          const duration = performance.now() - begin;
          if (context || duration >= 8) {
            mark('webgl-call', context ? (this.isConnected ? 'getContext:attached' : 'getContext:detached') : name,
              +begin.toFixed(2), +duration.toFixed(2));
          }
        }
      }
      proto[name] = timed;
      restore.push(() => {
        if (proto[name] !== timed) return;
        if (descriptor) Object.defineProperty(proto, name, descriptor);
        else delete proto[name];
      });
    }
    observe(HTMLCanvasElement.prototype, 'getContext');
    for (const name of ['compileShader', 'linkProgram', 'getProgramParameter', 'getUniformLocation',
      'texImage2D', 'texSubImage2D', 'drawElements', 'drawArrays']) {
      observe(window.WebGL2RenderingContext?.prototype, name);
    }
  }
  const control = location.pathname.endsWith('/hero-cut-phase4-run.html');
  const pairKey = 'strand-hero-cut-qa-control';
  let cueAt, visibleSince, firstTouch, finishTimer, hint;
  if (paired) {
    hint = document.createElement('div');
    hint.setAttribute('role', 'status');
    hint.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none;background:#151515;color:white;border-radius:8px;padding:8px 14px;font:16px/1.4 system-ui;text-align:center;width:max-content;max-width:90vw';
    hint.textContent = (control ? '1/2' : '2/2') + ' · Зачекай, поки ножиці будуть готові';
    document.body.append(hint);
  }
  let pin = 0;
  const geometry = new ResizeObserver(() => {
    const next = hero.offsetHeight - frame.offsetHeight;
    if (next !== pin) mark('pin', next);
    pin = next;
  });
  geometry.observe(hero);
  geometry.observe(frame);

  const viewport = () => mark('viewport', innerWidth, innerHeight, window.visualViewport?.height, devicePixelRatio);
  viewport();
  window.visualViewport?.addEventListener('resize', viewport);
  window.addEventListener('resize', viewport);
  const gesture = event => {
    mark(event.type, scrollY);
    if (!paired) return;
    if (event.type === 'touchstart') firstTouch ??= performance.now();
    if (event.type === 'touchend' || event.type === 'touchcancel') {
      clearTimeout(finishTimer);
      finishTimer = setTimeout(finish, 1500);
    }
  };
  const gestures = ['touchstart', 'touchend', 'touchcancel'];
  for (const type of gestures) window.addEventListener(type, gesture, { passive: true, capture: true });
  let mode = '';
  function checkMode() {
    const canvas = document.querySelector('.scissors-layer canvas');
    const next = canvas ? [canvas.closest('.scissors-layer').style.visibility === 'visible' ? '3d' : 'preparing', canvas.width, canvas.height].join('/') :
      document.querySelector('.scissors-layer svg') ? 'svg' : 'pending';
    if (next !== mode) mark('renderer', next);
    mode = next;
    if (paired && cueAt === undefined) {
      if (document.hidden || !mode.startsWith('3d/')) visibleSince = undefined;
      else visibleSince ??= performance.now();
      if (visibleSince !== undefined && performance.now() - visibleSince >= 1000) {
        cueAt = performance.now();
        mark('swipe-cue');
        hint.textContent = 'Проведи вгору від середини до верхньої чверті екрана';
      }
    }
  }
  checkMode();
  const poll = setInterval(checkMode, 200);
  let last = null, raf = 0;
  const visibility = () => {
    last = null;
    mark('visibility', document.visibilityState);
  };
  document.addEventListener('visibilitychange', visibility);
  function tick(now) {
    if (!document.hidden) {
      if (last !== null) samples.push([+now.toFixed(2), +(now - last).toFixed(2), scrollY, pin]);
      last = now;
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  const deadline = setTimeout(finish, startup ? 8_000 : 30_000);
  function finish() {
    for (const undo of restore) undo();
    clearTimeout(deadline);
    clearTimeout(finishTimer);
    cancelAnimationFrame(raf);
    clearInterval(poll);
    geometry.disconnect();
    window.visualViewport?.removeEventListener('resize', viewport);
    window.removeEventListener('resize', viewport);
    for (const type of gestures) window.removeEventListener(type, gesture, true);
    document.removeEventListener('visibilitychange', visibility);
    const report = {
      started, ua: navigator.userAgent, screen: [screen.width, screen.height], dpr: devicePixelRatio,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      build: [...document.querySelectorAll('script[type=module][src],link[rel=stylesheet]')].map(el => new URL(el.src || el.href).pathname),
      resources: performance.getEntriesByType('resource').filter(r => /(?:Scissors3D-[^/]+\.js|scissors(?:-mobile)?\.glb)$/.test(r.name))
        .map(r => [new URL(r.name).pathname, r.startTime, r.responseEnd]),
      columns: ['elapsedMs','intervalMs','scrollY','pinPx'], samples, events,
    };
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'background:#151515;color:white;border:1px solid #777;padding:24px;max-width:min(90vw,30em);margin:auto;font:16px/1.5 system-ui';
    dialog.setAttribute('aria-labelledby', 'cut-qa-title');
    dialog.innerHTML = '<h2 id="cut-qa-title">Запис завершено</h2><p>Збережи файл у «Файли». За бажанням укажи модель, версію iOS і коли відчувся ривок.</p><label>Нотатка <input maxlength="200" style="background:#fff;color:#111"></label><p style="margin-top:16px"><a download="strand-hero-cut.json" href="#" style="text-decoration:underline">Зберегти JSON</a></p><a href="./hero-cut-qa.html">Повторити перевірку</a>';
    document.body.append(dialog);
    const download = dialog.querySelector('[download]');
    if (startup) {
      if (window.__strandHeroStages) report.stages = window.__strandHeroStages.slice();
      download.download = report.stages ? 'strand-hero-stages.json' : 'strand-hero-startup.json';
      dialog.lastElementChild.href = location.href;
    }
    let exportData = report;
    if (paired) {
      hint.remove();
      const retry = dialog.lastElementChild;
      retry.href = location.href;
      const touches = events.filter(([, type]) => type === 'touchstart');
      const moved = samples.some(([ms, , y]) => ms >= firstTouch && y > 0);
      const valid = firstTouch >= cueAt && touches.length === 1 && Math.abs(touches[0][2]) <= 2 &&
        moved && events.some(([, type]) => type === 'touchend') && mode.startsWith('3d/') &&
        !events.some(([, type, value]) => type === 'touchcancel' || (type === 'visibility' && value === 'hidden'));
      report.pair = { version: control ? 'phase4' : 'hotfix', valid };
      download.download = control ? 'strand-hero-phase4.json' : 'strand-hero-hotfix.json';
      const message = dialog.querySelector('p');
      if (!valid) {
        message.textContent = cueAt === undefined && firstTouch === undefined
          ? 'Ножиці не перейшли у 3D за 30 секунд. Збережи цей файл і надішли його в чат.'
          : 'Прохід пропущено. Натисни «Повторити перевірку» і зроби один свайп після підказки «Проведи вгору».';
      } else if (control) {
        const next = document.createElement('a');
        next.href = './hero-cut-run.html?pair=' + encodeURIComponent(started);
        next.textContent = 'Далі · другий свайп';
        next.style.cssText = 'display:block;margin:12px 0;padding:12px;background:white;color:#151515;text-align:center';
        dialog.querySelector('label').hidden = true;
        dialog.querySelector('h2').textContent = 'Перший свайп записано';
        try {
          sessionStorage.setItem(pairKey, JSON.stringify(report));
          message.textContent = 'Перший запис збережено у вкладці. Перейди до другого свайпу.';
        } catch {
          message.textContent = 'Збережи цей файл окремо перед другим свайпом.';
        }
        message.after(next);
      } else {
        try {
          const first = JSON.parse(sessionStorage.getItem(pairKey));
          if (first?.started === query.get('pair') && first?.pair?.valid) {
            exportData = { runs: [first, report] };
            download.download = 'strand-hero-pair.json';
          }
        } catch { /* Both individual recordings can still be saved. */ }
        message.textContent = exportData.runs ? 'Обидва свайпи готові. Збережи один файл і надішли його в чат.' : 'Збережи файл другого свайпу й надішли обидва записи.';
      }
    }
    let blobUrl;
    function prepareDownload() {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      report.note = dialog.querySelector('input').value;
      blobUrl = URL.createObjectURL(new Blob([JSON.stringify(exportData)], { type: 'application/json' }));
      download.href = blobUrl;
    }
    prepareDownload();
    dialog.querySelector('input').addEventListener('input', prepareDownload);
    dialog.showModal();
  }
})();
