/**
 * 入口过场与操作提示。
 * 过场不只是装饰：浏览器要求用户手势之后才能全屏、锁指针、起 WebAudio，这里正好收下这次点击。
 */
export function createIntro(app, { onEnter, isTouch }) {
  const gate = document.createElement('div');
  gate.className = 'ex-gate';
  gate.innerHTML = `
    <div class="ex-gate-inner">
      <p class="ex-gate-kicker">CRYSTAL BOOKS · 探索模式</p>
      <h1>星骸群岛</h1>
      <p class="ex-gate-lead">一支载满书稿的船队在这颗星球失事。书被潮汐冲上五座岛，
        被藤蔓、锈铁与沼气接住。走近它们，光茧会张开。</p>
      <ul class="ex-gate-keys">
        <li><b>${isTouch ? '左摇杆' : 'W A S D'}</b><span>移动</span></li>
        <li><b>${isTouch ? '右半屏滑动' : '鼠标'}</b><span>看四周</span></li>
        <li><b>${isTouch ? '轻点' : 'E / 点击'}</b><span>打开书本</span></li>
        <li><b>${isTouch ? '地图按钮' : 'M'}</b><span>群岛导览</span></li>
      </ul>
      <div class="ex-gate-actions">
        <button type="button" class="ex-gate-go">进入群岛</button>
        <a class="ex-gate-back" href="index.html">先回书库</a>
      </div>
      <p class="ex-gate-fine">建议横屏、开声音（可选）。低帧率时可点右上「画质」降档。</p>
    </div>
    <div class="ex-gate-stars" aria-hidden="true"></div>
  `;
  app.appendChild(gate);

  const go = gate.querySelector('.ex-gate-go');
  const hints = document.createElement('div');
  hints.className = 'ex-hints';
  hints.hidden = true;
  hints.innerHTML = isTouch
    ? '<span>左摇杆走动</span><span>右半屏滑动看四周</span><span>走近光茧轻点打开</span>'
    : '<span>WASD 走动</span><span>移动鼠标看四周</span><span>走近光茧按 E 打开</span><span>M 看群岛</span>';
  app.appendChild(hints);

  let entered = false;
  const api = {
    show() {
      gate.hidden = false;
      requestAnimationFrame(() => gate.classList.add('is-on'));
    },
    enter() {
      if (entered) return;
      entered = true;
      gate.classList.add('is-out');
      setTimeout(() => { gate.hidden = true; }, 700);
      onEnter && onEnter();
      const seen = (() => {
        try { return localStorage.getItem('cb-explore-hints') === '1'; } catch (e) { return false; }
      })();
      const noHints = /[?&]nohints/.test(location.search);
      if (!seen && !noHints) {
        hints.hidden = false;
        requestAnimationFrame(() => hints.classList.add('is-on'));
        setTimeout(() => hints.classList.remove('is-on'), 7000);
        setTimeout(() => { hints.hidden = true; }, 7600);
        try { localStorage.setItem('cb-explore-hints', '1'); } catch (e) {}
      }
    },
  };

  requestAnimationFrame(() => gate.classList.add('is-on'));
  go.addEventListener('click', () => api.enter());
  gate.addEventListener('click', (e) => {
    if (e.target === gate || e.target.classList.contains('ex-gate-stars')) api.enter();
  });
  return api;
}

/** 顶部一行“当前任务”式提示，用于首次靠近书本时的引导 */
export function toastHint(hud, text) {
  hud.toast(text, 2600);
}
