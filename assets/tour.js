/* Crystal Books — 使用导览
   分步高亮：把当前步骤的目标元素框出来，其余区域压暗。
   Esc 关闭，← / → 翻页，Tab 在提示框内循环；首次进入首页自动出现一次。 */
(function () {
  'use strict';

  var PAGE = window.PAGE || { mode: 'home', cat: '' };
  var KEY = 'cb-tour-seen';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var COMMON_THEME = {
    sel: '#themes', pad: 8,
    title: '四套主题',
    text: '纸白、夜幕、晴空、暖阳。选一个顺眼的，下次来还是它。'
  };
  var COMMON_PET = {
    sel: '#pet-btn', pad: 6,
    title: '小天使',
    text: '点它可以打招呼、切换主题，或者回到顶部。'
  };

  function narrow() { return window.matchMedia('(max-width: 760px)').matches; }

  var HOME = [
    COMMON_THEME,
    { sel: '#chips', pad: 6, title: '分类导航', text: '顶部可以直接跳到五个类目；往下滚也能看到同样的入口。' },
    {
      pad: 10, title: '五类书目', text: '点任意一行进入该类目，里面按系列列出每一册。',
      el: function () { return document.querySelector(narrow() ? '.cat-row .cat-name' : '.cat-row'); }
    },
    { sel: '.notice-inner', pad: 6, title: '撰写方式', text: '全书由 AI-Agent 撰写并经人工审校；带“已人工审核”的册子已经人工校准。' },
    { sel: '#all-series .all-item', pad: 8, title: '全部系列一览', text: '全部系列按类目列在这里，点一行直达该系列目录。' },
    {
      pad: 6, title: '使用说明', text: '这四步就是全部流程。想再看一遍引导，点“开始导览”。',
      el: function () { return document.querySelector(narrow() ? '#guide .guide-head' : '#guide'); }
    },
    COMMON_PET
  ];

  var CAT = [
    COMMON_THEME,
    { sel: '.search', pad: 6, title: '搜索', text: '输入书名或系列名即时过滤；按 / 直接聚焦，Esc 清空。' },
    { sel: '#rail', pad: 6, title: '目录', text: '本页所有系列都在这里，点一下跳到对应位置。' },
    { sel: '.series-head', pad: 8, title: '系列', text: '简介下面是分册书卡，册序标在左侧书脊上。' },
    {
      pad: 8, title: '书卡',
      text: '带“已人工审核”的册子已人工校准；点“阅读”在新标签打开在线版。',
      el: function () {
        var ok = document.querySelector('.book-cover .ok');
        return ok ? ok.closest('.book') : document.querySelector('.book');
      }
    },
    {
      pad: 8, title: '进入系列',
      text: '打开该系列的在线站点，从总目录读起。',
      el: function () { return document.querySelector('a.enter') || document.querySelector('.enter'); }
    },
    COMMON_PET,
    { sel: '.next', pad: 8, title: '继续浏览', text: '页面底部可以跳到其他类目。' }
  ];

  var STEPS = PAGE.mode === 'home' ? HOME : CAT;

  var root = null, spot = null, catchEl = null, tip = null;
  var elCount = null, elTitle = null, elText = null, elBar = null, btnPrev = null, btnNext = null, btnSkip = null;
  var steps = [], idx = 0, opener = null, spotRect = null;
  var raf = 0, settleUntil = 0;

  function seen() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'tour';
    root.id = 'tour';
    root.hidden = true;
    root.innerHTML =
      '<div class="tour-catch"></div>' +
      '<div class="tour-spot" aria-hidden="true"></div>' +
      '<div class="tour-tip" id="tour-tip" role="dialog" aria-modal="true" tabindex="-1"' +
        ' aria-labelledby="tour-title" aria-describedby="tour-text">' +
        '<div class="tour-meta">' +
          '<span class="tour-count" id="tour-count"></span>' +
          '<button class="tour-skip" type="button" id="tour-skip">跳过导览</button>' +
        '</div>' +
        '<h3 id="tour-title"></h3>' +
        '<p class="tour-text" id="tour-text"></p>' +
        '<div class="tour-bar" aria-hidden="true"><i id="tour-bar"></i></div>' +
        '<div class="tour-actions">' +
          '<button class="tour-btn" type="button" id="tour-prev">上一步</button>' +
          '<button class="tour-btn is-primary" type="button" id="tour-next">下一步</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    spot = root.querySelector('.tour-spot');
    catchEl = root.querySelector('.tour-catch');
    tip = root.querySelector('.tour-tip');
    elCount = root.querySelector('#tour-count');
    elTitle = root.querySelector('#tour-title');
    elText = root.querySelector('#tour-text');
    elBar = root.querySelector('#tour-bar');
    btnPrev = root.querySelector('#tour-prev');
    btnNext = root.querySelector('#tour-next');
    btnSkip = root.querySelector('#tour-skip');

    btnPrev.addEventListener('click', prev);
    btnNext.addEventListener('click', next);
    btnSkip.addEventListener('click', close);

    /* 高亮框内的点击透传到页面，其余区域点击忽略 */
    catchEl.addEventListener('click', function (e) {
      var s = spotRect;
      if (!s) return;
      if (e.clientX < s.left || e.clientX > s.right || e.clientY < s.top || e.clientY > s.bottom) return;
      catchEl.style.pointerEvents = 'none';
      var t = document.elementFromPoint(e.clientX, e.clientY);
      catchEl.style.pointerEvents = '';
      if (t && t !== catchEl && t.click) t.click();
    });
  }

  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }

  function resolve() {
    steps = STEPS.map(function (d) {
      var el = d.el ? d.el() : document.querySelector(d.sel);
      return visible(el) ? { def: d, el: el } : null;
    }).filter(Boolean);
  }

  function scrollTo(el) {
    if (getComputedStyle(el).position === 'fixed' || el.closest('.nav, .pet, .to-top')) return;
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight;
    var navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 70;
    if (r.top < navH + 12 || r.bottom > vh - 12) {
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  function place() {
    var s = steps[idx];
    if (!s || !root || root.hidden) return;
    var r = s.el.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var pad = s.def.pad == null ? 8 : s.def.pad;
    var m = 4;
    var b = {
      left: Math.max(m, r.left - pad),
      top: Math.max(m, r.top - pad),
      right: Math.min(vw - m, r.right + pad),
      bottom: Math.min(vh - m, r.bottom + pad)
    };
    if (b.right - b.left < 24) { b.left = Math.max(m, r.left - pad); b.right = b.left + 24; }
    if (b.bottom - b.top < 24) { b.top = Math.max(m, r.top - pad); b.bottom = b.top + 24; }
    spotRect = b;
    spot.style.left = b.left + 'px';
    spot.style.top = b.top + 'px';
    spot.style.width = (b.right - b.left) + 'px';
    spot.style.height = (b.bottom - b.top) + 'px';

    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var gap = 14, edge = 12;
    var below = vh - b.bottom - gap, above = b.top - gap;
    var side, top;
    if (below >= th) { side = 'below'; top = b.bottom + gap; }
    else if (above >= th) { side = 'above'; top = b.top - gap - th; }
    else { side = 'pin'; top = Math.max(edge, vh - th - edge); }

    var cx = (b.left + b.right) / 2;
    var left = Math.min(vw - tw - edge, Math.max(edge, cx - tw / 2));
    tip.style.top = top + 'px';
    tip.style.left = left + 'px';
    tip.setAttribute('data-side', side);
    tip.style.setProperty('--ax', Math.round(Math.min(tw - 26, Math.max(26, cx - left))) + 'px');
  }

  function tick() {
    raf = 0;
    if (!root || root.hidden) return;
    place();
    if (performance.now() < settleUntil) raf = requestAnimationFrame(tick);
  }
  function settle(ms) {
    settleUntil = performance.now() + (ms || 900);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function render() {
    var d = steps[idx].def;
    elCount.textContent = (idx + 1) + ' / ' + steps.length;
    elTitle.textContent = d.title;
    elText.textContent = d.text;
    elBar.style.width = ((idx + 1) / steps.length * 100) + '%';
    btnPrev.disabled = idx === 0;
    btnNext.textContent = idx === steps.length - 1 ? '完成' : '下一步';
    tip.classList.remove('is-in');
    void tip.offsetWidth;
    tip.classList.add('is-in');
    scrollTo(steps[idx].el);
    place();
    settle(900);
  }

  function open(start, from) {
    build();
    resolve();
    if (!steps.length) return;
    idx = Math.max(0, Math.min(steps.length - 1, start || 0));
    opener = from || document.activeElement;
    root.hidden = false;
    markSeen();
    render();
    tip.focus();
  }

  function close() {
    if (!root || root.hidden) return;
    root.hidden = true;
    spotRect = null;
    if (opener && opener.focus) opener.focus();
  }

  function next() {
    if (idx >= steps.length - 1) { close(); return; }
    idx++;
    render();
  }
  function prev() {
    if (idx <= 0) return;
    idx--;
    render();
  }

  function trap(e) {
    var f = tip.querySelectorAll('button:not([disabled])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    var a = document.activeElement;
    if (e.shiftKey) {
      if (a === first || a === tip) { e.preventDefault(); last.focus(); }
    } else if (a === last) {
      e.preventDefault(); first.focus();
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!root || root.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); prev(); }
    else if (e.key === 'Tab') { trap(e); }
    else if (e.key === '/') { e.preventDefault(); e.stopPropagation(); }
  }, true);

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-tour-start]') : null;
    if (!b) return;
    e.preventDefault();
    open(0, b);
  });

  window.addEventListener('scroll', function () { if (root && !root.hidden) settle(300); }, { passive: true });
  window.addEventListener('resize', function () { if (root && !root.hidden) settle(300); });

  window.CB_TOUR = { open: open, close: close };

  if (PAGE.mode === 'home' && !location.hash && !/[?&]notour\b/.test(location.search) && !seen()) {
    setTimeout(function () {
      if (document.visibilityState === 'visible' && (!root || root.hidden)) open(0, null);
    }, 1500);
  }
})();
