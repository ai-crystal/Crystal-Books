/* Crystal Books — 渲染与交互（v5 · 典籍 × 星海） */
(function () {
  'use strict';

  var DATA = window.BOOK_DATA || [];
  var CATS = window.CATEGORIES || [];
  var PAGE = window.PAGE || { mode: 'home', cat: '' };

  var nav = document.getElementById('nav');
  var chips = document.getElementById('chips');
  var root = document.getElementById('series-list');
  var rail = document.getElementById('rail');
  var catHero = document.getElementById('cat-hero');
  var catRows = document.getElementById('cat-rows');
  var allList = document.getElementById('all-series-list');
  var allNote = document.getElementById('all-note');
  var stats = document.getElementById('hero-stats');
  var note = document.getElementById('search-note');
  var empty = document.getElementById('empty');
  var input = document.getElementById('q');
  var toTop = document.getElementById('to-top');

  var ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  var ICON_EXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M9 7h8v8"/></svg>';

  var CN_FORMAL = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
  var CN_PLAIN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function round1(n) { return String(Math.round(n * 10) / 10); }

  /* 印章用的大写数字：1 → 壹，13 → 拾叁 */
  function cn(n) {
    if (n <= 10) return CN_FORMAL[n];
    if (n < 20) return '拾' + CN_FORMAL[n - 10];
    var t = Math.floor(n / 10);
    var o = n % 10;
    return CN_FORMAL[t] + '拾' + (o ? CN_FORMAL[o] : '');
  }
  /* 书脊用的序数：1 → 一 */
  function ordinal(n) {
    if (n <= 10) return CN_PLAIN[n];
    if (n < 20) return '十' + CN_PLAIN[n - 10];
    var t = Math.floor(n / 10);
    var o = n % 10;
    return CN_PLAIN[t] + '十' + (o ? CN_PLAIN[o] : '');
  }

  var catById = {};
  CATS.forEach(function (c) { catById[c.id] = c; });

  /* ---------- 主题切换 ---------- */

  var THEMES = [
    { id: 'paper', name: '纸白', sw: 'linear-gradient(135deg,#f2ead9 0%,#f2ead9 48%,#b23a2e 52%,#d6b46c 100%)' },
    { id: 'night', name: '夜幕', sw: 'linear-gradient(135deg,#090d18 0%,#090d18 48%,#7fdcff 52%,#e2b866 100%)' },
    { id: 'sky', name: '晴空', sw: 'linear-gradient(135deg,#edf1fb 0%,#edf1fb 48%,#8a6bd1 52%,#ff9fd2 100%)' },
    { id: 'sun', name: '暖阳', sw: 'linear-gradient(135deg,#fbf2de 0%,#fbf2de 48%,#c0761a 52%,#f0a83c 100%)' }
  ];
  var THEME_KEY = 'cb-theme';
  var THEME_META = { paper: '#f2ead9', night: '#090d18', sky: '#edf1fb', sun: '#fbf2de' };

  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    return THEMES.some(function (x) { return x.id === t; }) ? t : 'paper';
  }

  function applyTheme(id) {
    document.documentElement.setAttribute('data-theme', id);
    try { localStorage.setItem(THEME_KEY, id); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_META[id] || THEME_META.paper);
    var box = document.getElementById('themes');
    if (box) {
      box.querySelectorAll('.theme-btn').forEach(function (b) {
        b.setAttribute('aria-checked', b.getAttribute('data-theme') === id ? 'true' : 'false');
      });
    }
    try { window.dispatchEvent(new CustomEvent('cb:theme', { detail: id })); } catch (e) {}
  }

  function renderThemes() {
    var box = document.getElementById('themes');
    if (!box) return;
    box.innerHTML = THEMES.map(function (t) {
      return '<button class="theme-btn" type="button" role="radio" data-theme="' + t.id + '"' +
        ' title="' + esc(t.name) + '" aria-label="' + esc(t.name) + '" aria-checked="false"' +
        ' style="--sw:' + t.sw + '"></button>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.theme-btn') : null;
      if (b) applyTheme(b.getAttribute('data-theme'));
    });
    applyTheme(currentTheme());
  }

  /* ---------- 公共：分类导航 ---------- */

  function renderChips() {
    if (!chips) return;
    chips.innerHTML = CATS.map(function (c) {
      var cls = 'chip' + (PAGE.cat === c.id ? ' active' : '');
      return '<a class="' + cls + '" href="' + esc(c.id) + '.html">' + esc(c.name) + '</a>';
    }).join('');
  }

  /* ---------- 首页 ---------- */

  function totals() {
    var books = 0;
    DATA.forEach(function (s) { books += s.books.length; });
    return { series: DATA.length, books: books, cats: CATS.length };
  }

  function renderStats() {
    if (!stats) return;
    var t = totals();
    stats.innerHTML =
      '<div><dt>系列</dt><dd>' + num(t.series) + '<small>SERIES</small></dd></div>' +
      '<div><dt>册数</dt><dd>' + num(t.books) + '<small>VOLUMES</small></dd></div>' +
      '<div><dt>类目</dt><dd>' + num(t.cats) + '<small>FIELDS</small></dd></div>';
  }

  function renderHome() {
    if (catRows) {
      catRows.innerHTML = CATS.map(function (c, i) {
        var items = DATA.filter(function (s) { return s.cat === c.id; });
        var count = 0;
        items.forEach(function (s) { count += s.books.length; });
        var spines = items.map(function (s) {
          return '<span class="spine" style="--c:' + esc(s.theme) + '"><i>' + esc(s.name) + '</i></span>';
        }).join('');
        return '<a class="cat-row reveal" href="' + esc(c.id) + '.html" style="--c:' + esc(c.color) + '">' +
          '<span class="cat-num" aria-hidden="true">' + cn(i + 1) + '</span>' +
          '<div class="cat-main">' +
            '<div class="cat-top">' +
              '<h3 class="cat-name">' + esc(c.name) + '</h3>' +
              '<p class="cat-count"><b>' + items.length + '</b> 系列 · <b>' + count + '</b> 册</p>' +
              '<span class="cat-go">进入' + ICON_ARROW + '</span>' +
            '</div>' +
            '<p class="cat-desc">' + esc(c.desc) + '</p>' +
            '<div class="shelf">' + spines + '</div>' +
          '</div>' +
          '<span class="sr-only">' + esc(c.name) + '，' + items.length + ' 个系列 ' + count + ' 册</span>' +
          '</a>';
      }).join('');
    }

    if (allList) {
      allList.innerHTML = CATS.map(function (c, i) {
        var items = DATA.filter(function (s) { return s.cat === c.id; });
        var count = 0;
        items.forEach(function (s) { count += s.books.length; });
        var lis = items.map(function (s, k) {
          return '<li class="all-item"><a href="' + esc(c.id) + '.html#s' + pad(k + 1) + '" style="--c:' + esc(c.color) + '">' +
            '<span class="n">' + pad(k + 1) + '</span>' +
            '<span class="t">' + esc(s.name) + '</span>' +
            (s.subtitle ? '<span class="d">' + esc(s.subtitle) + '</span>' : '') +
            '<span class="dots" aria-hidden="true"></span>' +
            '<span class="c">' + s.books.length + ' 册</span></a></li>';
        }).join('');
        return '<div class="all-group" style="--c:' + esc(c.color) + '">' +
          '<h3><span class="seal seal-sm" aria-hidden="true">' + cn(i + 1) + '</span>' + esc(c.name) +
          '<em>' + pad(items.length) + ' SERIES · ' + count + ' 册</em></h3>' +
          '<ol>' + lis + '</ol></div>';
      }).join('');
    }

    if (allNote) {
      var t = totals();
      allNote.textContent = '共 ' + t.series + ' 个系列、' + t.books + ' 册书，按类目列出。点任意一行直接进入该系列的目录。';
    }

    var rv = document.getElementById('reviewed-count');
    if (rv) {
      var n = 0;
      DATA.forEach(function (s) { s.books.forEach(function (b) { if (b.reviewed) n++; }); });
      rv.textContent = n ? '目前已有 ' + n + ' 册完成人工审核' : '';
    }
  }

  /* ---------- 首页星图：四类书目各占一象 ---------- */

  /* 星图题签用的简称（四类书目各占一象） */
  var SHORT = { ai: '人工智能', software: '算法软件', frontier: '前沿科技', culture: '文娱' };

  function star4(x, y, R, r) {
    return 'M' + round1(x) + ' ' + round1(y - R) +
      'L' + round1(x + r) + ' ' + round1(y - r) + 'L' + round1(x + R) + ' ' + round1(y) +
      'L' + round1(x + r) + ' ' + round1(y + r) + 'L' + round1(x) + ' ' + round1(y + R) +
      'L' + round1(x - r) + ' ' + round1(y + r) + 'L' + round1(x - R) + ' ' + round1(y) +
      'L' + round1(x - r) + ' ' + round1(y - r) + 'Z';
  }

  function renderStarmap() {
    var host = document.getElementById('starmap');
    if (!host) return;
    var C = 280;
    var hours = '子丑寅卯辰巳午未申酉戌亥';
    function ring(r, cls) {
      return '<circle class="sm-ring ' + (cls || '') + '" cx="' + C + '" cy="' + C + '" r="' + r + '"/>';
    }
    var s = '<svg viewBox="0 0 560 560" aria-hidden="true" focusable="false">';
    s += ring(200) + ring(194, 'sm-ring-2') + ring(150) + ring(104, 'sm-dash') + ring(60);

    s += '<g class="sm-ticks sm-spin">';
    for (var i = 0; i < 72; i++) {
      var a = i * 5 * Math.PI / 180;
      var r1 = 194;
      var r2 = i % 6 === 0 ? 178 : (i % 3 === 0 ? 184 : 188);
      s += '<line x1="' + round1(C + r1 * Math.cos(a)) + '" y1="' + round1(C + r1 * Math.sin(a)) +
        '" x2="' + round1(C + r2 * Math.cos(a)) + '" y2="' + round1(C + r2 * Math.sin(a)) + '"/>';
    }
    s += '</g>';

    s += '<g class="sm-hours">';
    for (var h = 0; h < 12; h++) {
      var ah = (h * 30 - 90) * Math.PI / 180;
      s += '<text x="' + round1(C + 164 * Math.cos(ah)) + '" y="' + round1(C + 164 * Math.sin(ah)) + '">' +
        hours.charAt(h) + '</text>';
    }
    s += '</g>';

    /* 左上象的星座，旋转三次得到另外三象 */
    var pts = [[173.9, 173.9], [167.0, 219.9], [217.5, 179.9], [247.1, 148.0], [204.9, 217.0], [240.6, 205.8]];
    var lines = [[0, 1], [0, 2], [2, 3], [2, 4], [4, 5]];
    var labels = '';
    CATS.forEach(function (c, k) {
      var rot = k * 90;
      s += '<g transform="rotate(' + rot + ' ' + C + ' ' + C + ')">';
      lines.forEach(function (ln) {
        var p = pts[ln[0]], q = pts[ln[1]];
        s += '<line class="sm-const" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"/>';
      });
      for (var n = 1; n < pts.length; n++) {
        s += '<circle class="sm-star sm-tw" style="--i:' + (n + k) + '" cx="' + pts[n][0] + '" cy="' + pts[n][1] + '" r="2.4"/>';
      }
      s += '<a class="sm-node" href="' + esc(c.id) + '.html">' +
        '<circle class="sm-halo" cx="' + pts[0][0] + '" cy="' + pts[0][1] + '" r="20"/>' +
        '<path class="sm-star sm-big" d="' + star4(pts[0][0], pts[0][1], 11, 3.4) + '"/></a>';
      s += '</g>';

      var items = DATA.filter(function (x) { return x.cat === c.id; });
      var count = 0;
      items.forEach(function (x) { count += x.books.length; });
      var th = (-135 + 90 * k) * Math.PI / 180;
      var short = SHORT[c.id] || c.name;
      var lr = (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) ? 288 : 268;
      labels += '<a class="sm-label" href="' + esc(c.id) + '.html" title="' + esc(c.name) + '：' +
        items.length + ' 个系列 ' + count + ' 册" style="left:' +
        round1((C + lr * Math.cos(th)) / 560 * 100) + '%;top:' +
        round1((C + lr * Math.sin(th)) / 560 * 100) + '%"><span>' + esc(short) +
        '</span><small>' + items.length + ' 系</small></a>';
    });

    s += '<g class="sm-core"><rect x="253" y="253" width="54" height="54" rx="4"/>' +
      '<text x="280" y="280" font-size="25">典</text></g>';
    s += '</svg>';
    host.innerHTML = s + labels;
  }

  /* ---------- 分类页 ---------- */

  function bookCard(b, j, accent) {
    var cover = '<div class="book-cover">' +
      (b.reviewed ? '<span class="ok" title="已人工审核">审</span>' : '') +
      '<span class="no">第' + ordinal(j + 1) + '册</span></div>';
    var meta = b.chapters ? '<span>' + b.chapters + ' 章</span>' : '';
    var okText = b.reviewed ? '<span class="ok-text">已人工审核</span>' : '';
    if (b.available) {
      return '<a class="book" data-j="' + j + '" href="' + esc(b.url) + '" target="_blank" rel="noopener" style="--accent:' + esc(accent) + '">' +
        cover +
        '<div class="book-body">' +
          '<h3 class="book-title">' + esc(b.title) + '</h3>' +
          (b.one ? '<p class="book-one">' + esc(b.one) + '</p>' : '') +
          '<div class="book-foot">' + meta + okText +
            '<span class="go">阅读 ' + ICON_EXT + '</span>' +
          '</div>' +
        '</div>' +
        '</a>';
    }
    return '<div class="book is-soon" data-j="' + j + '" style="--accent:' + esc(accent) + '">' +
      cover +
      '<div class="book-body">' +
        '<h3 class="book-title">' + esc(b.title) + '</h3>' +
        (b.one ? '<p class="book-one">' + esc(b.one) + '</p>' : '') +
        '<div class="book-foot">' + meta + '<span>待发布</span></div>' +
      '</div>' +
      '</div>';
  }

  function seriesHTML(s, i) {
    var n = pad(i + 1);
    var accent = s.theme || '#a4742a';
    var cards = s.books.map(function (b, j) { return bookCard(b, j, accent); }).join('');
    var enter = s.available && s.site
      ? '<a class="enter" href="' + esc(s.site + '#/README') + '" target="_blank" rel="noopener">进入系列 ' + ICON_EXT + '</a>'
      : '<span class="enter is-soon">整理中</span>';
    var paras = s.intro.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    var sealCls = i + 1 >= 11 ? ' is-2' : '';
    return '' +
      '<section class="series reveal" id="s' + n + '" data-name="' + esc(s.name) + '" style="--accent:' + esc(accent) + '">' +
        '<header class="series-head">' +
          '<span class="seal' + sealCls + '" aria-hidden="true">' + cn(i + 1) + '</span>' +
          '<div class="series-title">' +
            '<p class="series-kicker">SERIES ' + n + ' · ' + s.books.length + ' 册' +
              (s.available ? '' : '<span class="soon">· 整理中</span>') +
            '</p>' +
            '<h2>' + esc(s.name) + '</h2>' +
            '<p class="sub">' + esc(s.subtitle) + '</p>' +
          '</div>' +
          enter +
        '</header>' +
        '<div class="series-intro">' + paras + '</div>' +
        '<div class="books">' + cards + '</div>' +
      '</section>';
  }

  function renderCategory() {
    var cat = catById[PAGE.cat];
    if (!cat) return;
    var items = DATA.filter(function (s) { return s.cat === cat.id; });
    var catIndex = CATS.indexOf(cat);

    if (catHero) {
      catHero.style.setProperty('--c', cat.color);
      var books = 0;
      items.forEach(function (s) { books += s.books.length; });
      catHero.innerHTML = '<span class="cat-hero-mark" aria-hidden="true">' + cn(catIndex + 1) + '</span>' +
        '<div class="wrap">' +
        '<p class="cat-kicker">CATEGORY ' + pad(catIndex + 1) + ' · 目录</p>' +
        '<h1>' + esc(cat.name) + '</h1>' +
        '<p class="cat-desc">' + esc(cat.desc) + '</p>' +
        '<p class="cat-meta">' +
          '<span><b>' + items.length + '</b>个系列</span>' +
          '<span><b>' + books + '</b>册书</span>' +
        '</p>' +
        '</div>';
    }

    if (rail) {
      rail.innerHTML = '<p class="rail-title">目录 · ' + items.length + '</p>' +
        '<ol>' + items.map(function (s, i) {
          return '<li class="rail-item" data-id="s' + pad(i + 1) + '" style="--c:' + esc(s.theme) + '">' +
            '<a href="#s' + pad(i + 1) + '"><span class="n">' + pad(i + 1) + '</span>' +
            '<span class="t"><span class="full">' + esc(s.name) + '</span><span class="short">' + esc(s.chip || s.name) + '</span>' +
            (s.available ? '' : '<span class="soon">· 整理中</span>') + '</span>' +
            '<span class="cnt">' + s.books.length + '</span></a>' +
            '</li>';
        }).join('') + '</ol>' +
        '<p class="rail-foot">CRYSTAL BOOKS</p>';
    }

    if (root) {
      var others = CATS.filter(function (c) { return c.id !== cat.id; });
      var next = '<nav class="next" aria-label="其他分类">' +
        '<p class="next-head">继续浏览 · OTHER FIELDS</p>' +
        '<div class="next-grid">' +
        others.map(function (c) {
          var n = DATA.filter(function (x) { return x.cat === c.id; }).length;
          return '<a class="next-card" href="' + esc(c.id) + '.html" style="--c:' + esc(c.color) + '">' +
            '<span>' + esc(c.name) + '</span><em>' + n + ' SERIES →</em></a>';
        }).join('') +
        '</div></nav>';
      root.innerHTML = items.map(function (s, i) { return seriesHTML(s, i); }).join('') + next;
      sections = Array.prototype.slice.call(root.querySelectorAll('.series'));
    }
  }

  function renderFooter() {
    var links = document.querySelector('.footer-links');
    if (!links) return;
    var row = document.createElement('nav');
    row.className = 'footer-cats';
    row.setAttribute('aria-label', '分类');
    row.innerHTML = '<b>分类</b>' + CATS.map(function (c) {
      return '<a href="' + esc(c.id) + '.html"' + (PAGE.cat === c.id ? ' class="on"' : '') + '>' + esc(c.name) + '</a>';
    }).join('');
    links.parentNode.insertBefore(row, links);
  }

  /* ---------- 启动 ---------- */

  var sections = [];

  renderThemes();
  renderChips();
  renderFooter();
  if (PAGE.mode === 'home') { renderHome(); renderStarmap(); } else renderCategory();
  renderStats();

  /* ---------- 入场动画 ---------- */

  function observeReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }
  observeReveal();

  /* ---------- 顶栏 / 视差 ---------- */

  var heroMedia = document.querySelector('.hero-media');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ticking = false;

  function onScroll() {
    ticking = false;
    var y = window.scrollY || document.documentElement.scrollTop;
    if (nav) nav.classList.toggle('show', PAGE.mode === 'category' || y > 40);
    if (toTop) toTop.classList.toggle('show', y > 700);
    if (heroMedia && !reduced) {
      heroMedia.style.transform = 'translate3d(0,' + Math.min(y * 0.14, 140) + 'px,0)';
    }
    spy(y);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- 目录 scrollspy ---------- */

  var railItems = rail ? Array.prototype.slice.call(rail.querySelectorAll('.rail-item')) : [];
  var activeId = '';
  if (sections.length) setActive(sections[0].id);

  function setActive(id) {
    if (id === activeId || !railItems || !railItems.length) return;
    activeId = id;
    railItems.forEach(function (li) {
      li.classList.toggle('active', li.getAttribute('data-id') === id);
    });
    if (rail && rail.scrollWidth > rail.clientWidth + 4) {
      var cur = rail.querySelector('.rail-item.active');
      if (cur) {
        var rr = rail.getBoundingClientRect();
        var cr = cur.getBoundingClientRect();
        if (cr.left < rr.left + 8 || cr.right > rr.right - 8) {
          rail.scrollTo({ left: rail.scrollLeft + (cr.left - rr.left) - 40, behavior: 'smooth' });
        }
      }
    }
  }

  function spy(y) {
    if (!sections || !sections.length) return;
    var line = y + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 66) + 90;
    var cur = sections[0].id;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= line) cur = sections[i].id;
      else break;
    }
    setActive(cur);
  }

  /* ---------- 搜索 ---------- */

  if (!input || !root) return;

  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' '); }

  var searchIndex = DATA.map(function (s) {
    return {
      name: s.name,
      seriesHit: norm(s.name + ' ' + s.subtitle + ' ' + s.intro.join(' ')),
      books: s.books.map(function (b) { return norm(b.title + ' ' + b.one); })
    };
  });

  function filter() {
    var q = norm(input.value.trim());
    var total = 0;
    var shownSeries = 0;

    sections.forEach(function (sec) {
      var i = +sec.id.slice(1) - 1;
      var idx = searchIndex[i];
      if (!idx) return;
      var seriesHit = q && idx.seriesHit.indexOf(q) >= 0;
      var visible = 0;
      sec.querySelectorAll('.book').forEach(function (el) {
        var j = +el.getAttribute('data-j');
        var hit = !q || seriesHit || (idx.books[j] || '').indexOf(q) >= 0;
        el.classList.toggle('is-filtered', !hit);
        if (hit) visible++;
      });
      var hide = !!q && visible === 0;
      sec.classList.toggle('is-filtered', hide);
      if (!hide) shownSeries++;
      total += visible;
    });

    railItems.forEach(function (li) {
      var id = li.getAttribute('data-id');
      var sec = document.getElementById(id);
      li.style.display = sec && sec.classList.contains('is-filtered') ? 'none' : '';
    });

    if (note) note.textContent = q ? '“' + input.value.trim() + '” · ' + total + ' 册 / ' + shownSeries + ' 个系列' : '';
    var railTitle = rail && rail.querySelector('.rail-title');
    if (railTitle) railTitle.textContent = q ? '搜索结果 · ' + shownSeries : '目录 · ' + sections.length;
    if (empty) empty.classList.toggle('show', !!q && total === 0);
    if (root) root.style.display = q && total === 0 ? 'none' : '';
    document.body.classList.toggle('searching', !!q);
  }

  var searchBox = input.closest('.search');
  if (searchBox) {
    input.addEventListener('focus', function () { searchBox.classList.add('open'); });
    input.addEventListener('blur', function () {
      if (!input.value) searchBox.classList.remove('open');
    });
  }

  input.addEventListener('input', filter);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { input.value = ''; filter(); input.blur(); }
  });
  document.addEventListener('keydown', function (e) {
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
      if (nav) nav.classList.add('show');
      input.focus();
    }
  });

  if (input.value) filter();
})();
