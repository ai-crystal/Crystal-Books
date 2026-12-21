/**
 * 阅读卡：显示书名、一句话、章数、系列，提供“开始阅读”。
 * 只有一张卡复用，打开时把键盘焦点收进来，关闭后还给画布。
 */
export function createPanel(app, { onClose }) {
  const el = document.createElement('div');
  el.className = 'ex-panel';
  el.hidden = true;
  el.innerHTML = `
    <div class="ex-panel-mask" data-close></div>
    <div class="ex-card" role="dialog" aria-modal="true" aria-labelledby="ex-card-title">
      <button type="button" class="ex-card-x" data-close aria-label="关闭">×</button>
      <p class="ex-card-kicker"></p>
      <h2 id="ex-card-title"></h2>
      <p class="ex-card-one"></p>
      <p class="ex-card-meta"></p>
      <div class="ex-card-actions">
        <a class="ex-card-go" href="#" target="_blank" rel="noopener">开始阅读</a>
        <button type="button" class="ex-card-back" data-close>留在这里</button>
      </div>
    </div>
  `;
  app.appendChild(el);

  const kicker = el.querySelector('.ex-card-kicker');
  const title = el.querySelector('.ex-card-title, #ex-card-title');
  const one = el.querySelector('.ex-card-one');
  const meta = el.querySelector('.ex-card-meta');
  const go = el.querySelector('.ex-card-go');
  const body = el.querySelector('.ex-card');
  let lastFocus = null;

  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) {
      api.close();
    }
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') api.close();
    if (e.key === 'Tab') {
      const items = [...body.querySelectorAll('a, button')];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  const api = {
    open(book) {
      lastFocus = document.activeElement;
      kicker.textContent = book.series || '';
      title.textContent = book.title;
      one.textContent = book.one || '';
      meta.textContent = book.chapters ? `${book.chapters} 章` : '';
      if (book.url) {
        go.href = book.url;
        go.textContent = '开始阅读';
        go.removeAttribute('aria-disabled');
        go.style.pointerEvents = '';
        go.style.opacity = '';
      } else {
        go.removeAttribute('href');
        go.textContent = '尚未上线';
        go.setAttribute('aria-disabled', 'true');
        go.style.pointerEvents = 'none';
        go.style.opacity = '0.55';
      }
      el.hidden = false;
      requestAnimationFrame(() => {
        el.classList.add('is-open');
        go.focus({ preventScroll: true });
      });
    },
    close() {
      if (el.hidden) return;
      el.classList.remove('is-open');
      el.hidden = true;
      onClose && onClose();
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    },
    get isOpen() {
      return !el.hidden;
    },
  };
  return api;
}
