/**
 * 群岛导览：一张俯瞰图，点岛直接传送到岸边。
 * 用 DOM + SVG 画，不额外占用 WebGL 资源。
 */
export function createMap(app, { islands, counts, onTeleport }) {
  const el = document.createElement('div');
  el.className = 'ex-map';
  el.hidden = true;

  // 把世界坐标压进 1000×760 的平面（世界范围约 ±320）
  const toXY = (x, z) => [500 + x * 1.42, 380 + z * 1.42];

  const cards = islands.map((isl) => {
    const [cx, cy] = toXY(isl.x, isl.z);
    const r = Math.max(26, isl.radius * 1.42);
    const n = counts[isl.cat] || 0;
    const label = isl.cat ? isl.name : '着陆点';
    return `
      <g class="ex-map-node" data-id="${isl.id}" transform="translate(${cx},${cy})" tabindex="0" role="button"
         aria-label="传送到${label}">
        <circle r="${r + 34}" class="isle-hit"></circle>
        <circle r="${r}" class="isle isle-${isl.biome}"></circle>
        <circle r="${r}" class="isle-ring"></circle>
        <text y="4" class="isle-name">${label}</text>
        ${n ? `<text y="${r + 18}" class="isle-count">${n} 册</text>` : ''}
      </g>`;
  }).join('');

  el.innerHTML = `
    <div class="ex-map-mask" data-close></div>
    <div class="ex-map-body" role="dialog" aria-modal="true" aria-label="群岛导览">
      <header>
        <h2>星骸群岛</h2>
        <p>点一座岛，直接落到岸边</p>
        <button type="button" class="ex-map-x" data-close aria-label="关闭">×</button>
      </header>
      <svg class="ex-map-canvas" viewBox="0 0 1000 760" role="img" aria-label="五座岛的位置">
        <defs>
          <radialGradient id="seaGlow"><stop offset="0%" stop-color="#16323c" stop-opacity=".9"/><stop offset="100%" stop-color="#08131a" stop-opacity="0"/></radialGradient>
        </defs>
        <circle cx="500" cy="380" r="360" fill="url(#seaGlow)"></circle>
        ${cards}
      </svg>
      <p class="ex-map-tip">${matchMedia('(pointer: coarse)').matches ? '轻点岛屿传送' : '点击岛屿传送 · Esc 关闭'}</p>
    </div>
  `;
  app.appendChild(el);

  function close() {
    el.classList.remove('is-open');
    el.hidden = true;
  }
  function open() {
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-open'));
  }

  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) {
      close();
      return;
    }
    const node = e.target.closest('.ex-map-node');
    if (node) {
      const isl = islands.find((i) => i.id === node.dataset.id);
      if (isl) {
        onTeleport(isl);
        close();
      }
    }
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.ex-map-node')) {
      e.preventDefault();
      e.target.closest('.ex-map-node').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  return { open, close, get isOpen() { return !el.hidden; } };
}
