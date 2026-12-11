/* Crystal Books — 小天使宠物
   SVG 与 assets/pet/angel.svg 保持一致；改图后运行
   python tools/sitegen/sync_pet.py 重新同步。 */
(function () {
  'use strict';

  var PET_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 264" role="img" aria-label="小天使">
  <title>小天使</title>
  <defs>
    <radialGradient id="pa-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/>
      <stop offset=".55" stop-color="#ffffff" stop-opacity=".45"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pa-skin" cx="50%" cy="38%" r="68%">
      <stop offset="0" stop-color="#fff6ee"/>
      <stop offset="1" stop-color="#ffe2d0"/>
    </radialGradient>
    <linearGradient id="pa-hair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff4c4"/>
      <stop offset="1" stop-color="#f3cd6c"/>
    </linearGradient>
    <linearGradient id="pa-dress" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#e4efff"/>
    </linearGradient>
    <linearGradient id="pa-wing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#d6e8ff"/>
    </linearGradient>
    <linearGradient id="pa-halo" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffcf4d"/>
      <stop offset=".5" stop-color="#fff3b0"/>
      <stop offset="1" stop-color="#ffc531"/>
    </linearGradient>
    <linearGradient id="pa-eye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5b4363"/>
      <stop offset="1" stop-color="#3a2a40"/>
    </linearGradient>
  </defs>

  <style>
    .pa-bob { animation: pa-bob 3.4s ease-in-out infinite; transform-origin: 120px 240px; }
    .pa-wing-l { transform-origin: 92px 168px; animation: pa-flap-l 1.5s ease-in-out infinite; }
    .pa-wing-r { transform-origin: 148px 168px; animation: pa-flap-r 1.5s ease-in-out infinite; }
    .pa-halo { animation: pa-halo 2.6s ease-in-out infinite; }
    .pa-eyes { transform-origin: 120px 108px; animation: pa-blink 5s ease-in-out infinite; }
    .pa-arm-r { transform-origin: 146px 160px; animation: pa-wave 1.3s ease-in-out infinite; }
    .pa-spark { animation: pa-twinkle 2.4s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
    .pa-eyes-happy, .pa-mouth-happy { opacity: 0; }
    .pa-eyes, .pa-mouth { transition: opacity .18s; }
    .is-happy .pa-eyes, .is-happy .pa-mouth { opacity: 0; }
    .is-happy .pa-eyes-happy, .is-happy .pa-mouth-happy { opacity: 1; }
    .pa-spark.d2 { animation-delay: .8s; }
    .pa-spark.d3 { animation-delay: 1.6s; }
    .pa-shadow { transform-origin: 120px 246px; animation: pa-shadow 3.4s ease-in-out infinite; }
    @keyframes pa-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
    @keyframes pa-flap-l { 0%,100% { transform: rotate(-5deg); } 50% { transform: rotate(9deg); } }
    @keyframes pa-flap-r { 0%,100% { transform: rotate(5deg); } 50% { transform: rotate(-9deg); } }
    @keyframes pa-halo { 0%,100% { opacity: .82; } 50% { opacity: 1; } }
    @keyframes pa-blink { 0%,92%,100% { transform: scaleY(1); } 96% { transform: scaleY(.12); } }
    @keyframes pa-wave { 0%,100% { transform: rotate(-6deg); } 50% { transform: rotate(16deg); } }
    @keyframes pa-twinkle { 0%,100% { opacity: .25; transform: scale(.7); } 50% { opacity: 1; transform: scale(1.1); } }
    @keyframes pa-shadow { 0%,100% { transform: scaleX(1); opacity: .16; } 50% { transform: scaleX(.82); opacity: .1; } }
    @media (prefers-reduced-motion: reduce) {
      .pa-bob, .pa-wing-l, .pa-wing-r, .pa-halo, .pa-eyes, .pa-arm-r, .pa-spark, .pa-shadow { animation: none; }
    }
  </style>

  <!-- 柔光底：任何主题下都能把人物托出来 -->
  <circle cx="120" cy="140" r="112" fill="url(#pa-glow)"/>

  <!-- 地面影子 -->
  <ellipse class="pa-shadow" cx="120" cy="246" rx="54" ry="8" fill="#1b2026" opacity=".16"/>

  <g class="pa-bob">
    <!-- 翅膀 -->
    <g class="pa-wing-l">
      <ellipse cx="56" cy="156" rx="36" ry="19" fill="url(#pa-wing)" stroke="#c6dcff" stroke-width="1.6" transform="rotate(-16 56 156)"/>
      <ellipse cx="62" cy="178" rx="29" ry="15" fill="url(#pa-wing)" stroke="#c6dcff" stroke-width="1.6" transform="rotate(-6 62 178)"/>
      <ellipse cx="72" cy="196" rx="20" ry="11" fill="url(#pa-wing)" stroke="#c6dcff" stroke-width="1.6"/>
    </g>
    <g class="pa-wing-r">
      <ellipse cx="184" cy="156" rx="36" ry="19" fill="url(#pa-wing)" stroke="#c6dcff" stroke-width="1.6" transform="rotate(16 184 156)"/>
      <ellipse cx="178" cy="178" rx="29" ry="15" fill="url(#pa-wing)" stroke="#c6dcff" stroke-width="1.6" transform="rotate(6 178 178)"/>
      <ellipse cx="168" cy="196" rx="20" ry="11" fill="url(#pa-wing)" stroke="#c6dcff" stroke-width="1.6"/>
    </g>

    <!-- 后发 -->
    <path d="M64 104 C58 66 88 40 120 40 C152 40 182 66 176 104 C178 126 172 146 162 156 L78 156 C68 146 62 126 64 104 Z" fill="url(#pa-hair)"/>

    <!-- 身体 -->
    <path d="M94 152 Q120 142 146 152 L164 214 Q120 232 76 214 Z" fill="url(#pa-dress)" stroke="#c6dcff" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M98 182 Q120 192 142 182" fill="none" stroke="#86bdfd" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="120" cy="153" rx="17" ry="6.5" fill="#ffffff" stroke="#c6dcff" stroke-width="1.4"/>

    <!-- 脚 -->
    <ellipse cx="104" cy="222" rx="11" ry="6.5" fill="#ffffff" stroke="#c6dcff" stroke-width="1.4"/>
    <ellipse cx="136" cy="222" rx="11" ry="6.5" fill="#ffffff" stroke="#c6dcff" stroke-width="1.4"/>

    <!-- 左手（自然下垂） -->
    <path d="M96 160 Q82 170 80 188" fill="none" stroke="#c6dcff" stroke-width="16.5" stroke-linecap="round"/>
    <path d="M96 160 Q82 170 80 188" fill="none" stroke="#ffffff" stroke-width="13.5" stroke-linecap="round"/>
    <circle cx="79" cy="192" r="8" fill="url(#pa-skin)" stroke="#f3cdb5" stroke-width="1.2"/>

    <!-- 右手（挥手） -->
    <g class="pa-arm-r">
      <path d="M144 160 Q160 152 166 134" fill="none" stroke="#c6dcff" stroke-width="16.5" stroke-linecap="round"/>
      <path d="M144 160 Q160 152 166 134" fill="none" stroke="#ffffff" stroke-width="13.5" stroke-linecap="round"/>
      <circle cx="167" cy="129" r="8" fill="url(#pa-skin)" stroke="#f3cdb5" stroke-width="1.2"/>
    </g>

    <!-- 头 -->
    <circle cx="120" cy="100" r="54" fill="url(#pa-skin)" stroke="#f3cdb5" stroke-width="1.4"/>

    <!-- 刘海 -->
    <path d="M64 104 C58 60 88 36 120 36 C152 36 182 60 176 104 C170 86 152 74 120 74 C88 74 70 86 64 104 Z" fill="url(#pa-hair)"/>
    <path d="M84 80 C90 70 100 66 108 66" fill="none" stroke="#e9bf55" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <path d="M152 80 C146 70 136 66 128 66" fill="none" stroke="#e9bf55" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <!-- 呆毛 -->
    <path d="M120 38 C114 24 128 16 134 26" fill="none" stroke="#f3cd6c" stroke-width="5" stroke-linecap="round"/>
    <!-- 发丝高光 -->
    <path d="M88 58 C100 48 122 45 140 50" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".55"/>
    <!-- 蝴蝶结 -->
    <g transform="translate(158 56) rotate(22)">
      <path d="M0 0 C-13 -11 -20 -2 -15 7 C-11 13 -4 9 0 0 Z" fill="#86bdfd" stroke="#6aa9f2" stroke-width="1"/>
      <path d="M0 0 C13 -11 20 -2 15 7 C11 13 4 9 0 0 Z" fill="#86bdfd" stroke="#6aa9f2" stroke-width="1"/>
      <circle r="3.8" fill="#5fa4f5"/>
    </g>

    <!-- 腮红 -->
    <ellipse cx="84" cy="126" rx="12" ry="7" fill="#ff9db0" opacity=".5"/>
    <ellipse cx="156" cy="126" rx="12" ry="7" fill="#ff9db0" opacity=".5"/>

    <!-- 眼睛 -->
    <g class="pa-eyes">
      <ellipse cx="99" cy="108" rx="9.5" ry="12.5" fill="url(#pa-eye)"/>
      <circle cx="95.5" cy="102" r="3.8" fill="#ffffff"/>
      <circle cx="103" cy="113.5" r="1.9" fill="#ffffff" opacity=".85"/>
      <ellipse cx="141" cy="108" rx="9.5" ry="12.5" fill="url(#pa-eye)"/>
      <circle cx="137.5" cy="102" r="3.8" fill="#ffffff"/>
      <circle cx="145" cy="113.5" r="1.9" fill="#ffffff" opacity=".85"/>
    </g>

    <!-- 嘴 -->
    <path class="pa-mouth" d="M111 128 Q120 137 129 128" fill="none" stroke="#d9707b" stroke-width="3" stroke-linecap="round"/>
    <path class="pa-mouth-happy" d="M109 126 Q120 145 131 126 Z" fill="#e8808a" stroke="#d9707b" stroke-width="2" stroke-linejoin="round"/>
    <!-- 笑眼 -->
    <g class="pa-eyes-happy">
      <path d="M89 111 Q99 99 109 111" fill="none" stroke="#4a3550" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M131 111 Q141 99 151 111" fill="none" stroke="#4a3550" stroke-width="3.6" stroke-linecap="round"/>
    </g>

    <!-- 光环 -->
    <ellipse class="pa-halo" cx="120" cy="30" rx="42" ry="11" fill="none" stroke="url(#pa-halo)" stroke-width="7"/>
  </g>

  <!-- 星星 -->
  <path class="pa-spark" d="M36 74 Q38.5 84.5 49 87 Q38.5 89.5 36 100 Q33.5 89.5 23 87 Q33.5 84.5 36 74 Z" fill="#ffd45e"/>
  <path class="pa-spark d2" d="M204 60 Q205.6 67.4 213 69 Q205.6 70.6 204 78 Q202.4 70.6 195 69 Q202.4 67.4 204 60 Z" fill="#ffd45e"/>
  <path class="pa-spark d3" d="M212 168 Q213.2 173.8 219 175 Q213.2 176.2 212 182 Q210.8 176.2 205 175 Q210.8 173.8 212 168 Z" fill="#ffb3c7"/>
  <path class="pa-spark d2" d="M26 176 Q27.2 181.8 33 183 Q27.2 184.2 26 190 Q24.8 184.2 19 183 Q24.8 181.8 26 176 Z" fill="#9fd0ff"/>
</svg>`;

  var host = document.getElementById('pet');
  if (!host) return;

  var GREET = '嗨～我是小天使，以后我陪你逛书库。';
  var REVIEWED = '这一册已经人工审核过啦～';
  var BACK = '我回来啦～';
  var TIPS = [
    '点一下书卡，就能直接打开这一册开始读。',
    '书脊上写着「已人工审核」的，是人工逐章校准过的。',
    '按 / 键可以搜索书名或系列。',
    '顶栏的小圆点可以换页面风格，夜里记得切到夜幕。',
    '每套书都有入门册，不用担心跟不上。',
    '想找 AI 相关的书？从「人工智能」分类开始。',
    '分类页左侧的目录，可以直接跳到任意系列。'
  ];

  host.innerHTML =
    '<div class="pet-bubble" id="pet-bubble" role="status" aria-live="polite">' +
      '<p class="pet-text" id="pet-text"></p>' +
      '<div class="pet-actions">' +
        '<button type="button" data-act="next">换一句</button>' +
        '<button type="button" data-act="min">收起</button>' +
      '</div>' +
    '</div>' +
    '<button class="pet-btn" id="pet-btn" type="button" aria-label="小天使助手" aria-expanded="false">' +
      PET_SVG +
    '</button>';

  var btn = document.getElementById('pet-btn');
  var text = document.getElementById('pet-text');
  var tip = -1;
  var timer = 0;

  function say(msg, ms) {
    text.textContent = msg;
    host.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    clearTimeout(timer);
    if (ms) timer = setTimeout(close, ms);
  }

  function close() {
    clearTimeout(timer);
    host.classList.remove('is-open', 'is-happy');
    btn.setAttribute('aria-expanded', 'false');
  }

  function nextTip() {
    tip = (tip + 1) % TIPS.length;
    say(TIPS[tip]);
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (host.classList.contains('is-mini')) {
      host.classList.remove('is-mini');
      say(BACK, 3200);
      return;
    }
    if (host.classList.contains('is-open')) close(); else nextTip();
  });

  host.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    if (b.getAttribute('data-act') === 'next') {
      nextTip();
    } else if (b.getAttribute('data-act') === 'min') {
      close();
      host.classList.add('is-mini');
    }
  });

  /* 点空白处或按 Esc 收起气泡 */
  document.addEventListener('click', function (e) {
    if (host.classList.contains('is-open') && !host.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });

  /* 悬停「已人工审核」的书卡时，开心地提醒一句 */
  document.addEventListener('pointerover', function (e) {
    var card = e.target && e.target.closest ? e.target.closest('.book') : null;
    if (!card || !card.querySelector('.book-cover .ok')) return;
    if (e.relatedTarget && card.contains(e.relatedTarget)) return;
    host.classList.add('is-happy');
    say(REVIEWED, 2600);
  });

  /* 入场：每次会话问候一次 */
  setTimeout(function () {
    host.classList.add('is-in');
    var first = false;
    try {
      first = !sessionStorage.getItem('cb-pet-hi');
      sessionStorage.setItem('cb-pet-hi', '1');
    } catch (err) {
      first = true;
    }
    if (first) say(GREET, 5200);
  }, 900);
})();
