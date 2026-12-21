/**
 * HUD：准星、交互提示、岛名牌、时间盘、右上工具钮、调试面板。
 * 只负责 DOM，不碰 three.js。
 */
export function createHud(app, { onMap, onQuality, onFullscreen, onExit }) {
  const el = document.createElement('div');
  el.className = 'ex-hud';
  el.innerHTML = `
    <div class="ex-cross" aria-hidden="true"><i></i></div>
    <div class="ex-prompt" role="status" aria-live="polite"></div>
    <div class="ex-place">
      <span class="ex-place-name">星骸群岛</span>
      <span class="ex-place-sub">STARFALL ARCHIPELAGO</span>
    </div>
    <div class="ex-clock" aria-label="世界时间">
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="19" class="ring"></circle>
        <circle cx="22" cy="22" r="19" class="arc" stroke-dasharray="119" stroke-dashoffset="0"></circle>
        <circle cx="22" cy="22" r="3.4" class="dot"></circle>
      </svg>
      <span class="ex-clock-text">拂晓</span>
    </div>
    <div class="ex-tools">
      <button type="button" data-act="map" title="群岛导览（M）" aria-label="群岛导览">地图</button>
      <button type="button" data-act="quality" title="切换画质" aria-label="切换画质">画质 中</button>
      <button type="button" data-act="full" title="全屏" aria-label="全屏">全屏</button>
      <button type="button" data-act="exit" title="回到书库" aria-label="回到书库">退出</button>
    </div>
    <div class="ex-debug" hidden></div>
    <div class="ex-toast" role="status" aria-live="polite"></div>
  `;
  app.appendChild(el);

  const prompt = el.querySelector('.ex-prompt');
  const placeName = el.querySelector('.ex-place-name');
  const clockText = el.querySelector('.ex-clock-text');
  const arc = el.querySelector('.ex-clock .arc');
  const debug = el.querySelector('.ex-debug');
  const toast = el.querySelector('.ex-toast');
  const qBtn = el.querySelector('[data-act="quality"]');
  let toastTimer = 0;

  el.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'map') onMap && onMap();
    if (act === 'quality') onQuality && onQuality();
    if (act === 'full') onFullscreen && onFullscreen();
    if (act === 'exit') onExit && onExit();
  });

  return {
    el,
    setPrompt(text) {
      if (prompt.textContent === text) return;
      prompt.textContent = text;
      prompt.classList.toggle('is-on', Boolean(text));
    },
    setPlace(name, sub) {
      if (placeName.textContent !== name) placeName.textContent = name;
      const s = el.querySelector('.ex-place-sub');
      if (s.textContent !== sub) s.textContent = sub;
    },
    setClock(t, label) {
      clockText.textContent = label;
      arc.style.strokeDashoffset = String(119 * (1 - t));
    },
    setQualityLabel(modeName) {
      qBtn.textContent = '画质 ' + modeName;
    },
    toast(text, ms = 1800) {
      toast.textContent = text;
      toast.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-on'), ms);
    },
    setDebug(text) {
      if (!debug) return;
      debug.hidden = !text;
      debug.textContent = text || '';
    },
    setCrosshair(visible) {
      el.querySelector('.ex-cross').classList.toggle('is-on', visible);
    },
  };
}
