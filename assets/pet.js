/* Crystal Books — 小天使宠物
   SVG 与 assets/pet/angel.svg 保持一致；改图后运行
   python tools/sitegen/sync_pet.py 重新同步。 */
(function () {
  'use strict';

  var PET_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 264" role="img" aria-label="小天使">
  <title>小天使</title>
  <defs>
    <style>
      .pa-bob { transform-origin: 120px 240px; animation: pa-bob 3.6s ease-in-out infinite; }
      .pa-wing-l { transform-origin: 102px 178px; animation: pa-flap-l 2.8s ease-in-out infinite; }
      .pa-wing-r { transform-origin: 138px 178px; animation: pa-flap-r 2.8s ease-in-out infinite; }
      .pa-halo { animation: pa-halo 2.4s ease-in-out infinite; }
      .pa-eyes { transform-box: fill-box; transform-origin: center; animation: pa-blink 4.6s infinite; }
      .pa-arm { transform-origin: 84px 198px; animation: pa-wave 2.2s ease-in-out infinite; }
      .pa-spark { transform-box: fill-box; transform-origin: center; animation: pa-twinkle 2.6s ease-in-out infinite; }
      .pa-spark.s2 { animation-delay: .7s; }
      .pa-spark.s3 { animation-delay: 1.4s; }
      .pa-spark.s4 { animation-delay: 1.9s; }
      .pa-shadow { transform-origin: 120px 250px; animation: pa-shadow 3.6s ease-in-out infinite; }
      .pa-eyes-happy, .pa-mouth-happy { opacity: 0; transition: opacity .2s; }
      .pa-eyes, .pa-mouth { transition: opacity .2s; }
      .is-happy .pa-eyes, .is-happy .pa-mouth { opacity: 0; }
      .is-happy .pa-eyes-happy, .is-happy .pa-mouth-happy { opacity: 1; }
      @keyframes pa-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
      @keyframes pa-flap-l { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(7deg); } }
      @keyframes pa-flap-r { 0%, 100% { transform: rotate(5deg); } 50% { transform: rotate(-7deg); } }
      @keyframes pa-halo { 0%, 100% { opacity: 1; } 50% { opacity: .78; } }
      @keyframes pa-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
      @keyframes pa-wave { 0%, 100% { transform: rotate(-11deg); } 50% { transform: rotate(13deg); } }
      @keyframes pa-twinkle { 0%, 100% { transform: scale(.75) rotate(0deg); opacity: .5; } 50% { transform: scale(1.1) rotate(20deg); opacity: 1; } }
      @keyframes pa-shadow { 0%, 100% { transform: scaleX(1); opacity: .17; } 50% { transform: scaleX(.82); opacity: .1; } }
      @media (prefers-reduced-motion: reduce) {
        .pa-bob, .pa-wing-l, .pa-wing-r, .pa-halo, .pa-eyes, .pa-arm, .pa-spark, .pa-shadow { animation: none; }
      }
    </style>

    <radialGradient id="pa-glow" cx="50%" cy="48%" r="50%">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".9"/>
      <stop offset=".55" stop-color="#ffffff" stop-opacity=".35"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pa-skin" cx="50%" cy="34%" r="72%">
      <stop offset="0" stop-color="#fff8f2"/>
      <stop offset=".65" stop-color="#ffece0"/>
      <stop offset="1" stop-color="#ffdbc9"/>
    </radialGradient>
    <linearGradient id="pa-hair" gradientUnits="userSpaceOnUse" x1="120" y1="38" x2="120" y2="178">
      <stop offset="0" stop-color="#fff4c4"/>
      <stop offset=".4" stop-color="#ffe08a"/>
      <stop offset="1" stop-color="#f6bf56"/>
    </linearGradient>
    <linearGradient id="pa-hair-back" gradientUnits="userSpaceOnUse" x1="120" y1="100" x2="120" y2="190">
      <stop offset="0" stop-color="#f2bd5a"/>
      <stop offset="1" stop-color="#e09c38"/>
    </linearGradient>
    <linearGradient id="pa-dress" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset=".6" stop-color="#f4f8ff"/>
      <stop offset="1" stop-color="#d9e9ff"/>
    </linearGradient>
    <linearGradient id="pa-wing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#cfe3ff"/>
    </linearGradient>
    <linearGradient id="pa-halo" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffc83a"/>
      <stop offset=".5" stop-color="#fff7c9"/>
      <stop offset="1" stop-color="#ffbd2c"/>
    </linearGradient>
    <linearGradient id="pa-eye" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1c1838"/>
      <stop offset=".5" stop-color="#2b2a66"/>
      <stop offset="1" stop-color="#4d74d6"/>
    </linearGradient>
    <radialGradient id="pa-blush" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#ff8da6" stop-opacity=".7"/>
      <stop offset="1" stop-color="#ff8da6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pa-bow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b3d8ff"/>
      <stop offset="1" stop-color="#5f9ff5"/>
    </linearGradient>
    <filter id="pa-soft" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="3.4"/>
    </filter>
    <clipPath id="pa-face-clip">
      <ellipse cx="120" cy="116" rx="57" ry="52"/>
    </clipPath>
    <clipPath id="pa-eye-clip">
      <ellipse rx="11.5" ry="13.5"/>
    </clipPath>
    <path id="pa-dress-shape" d="M 98 170 C 90 186, 82 206, 76 226 Q 120 243 164 226 C 158 206, 150 186, 142 170 Z"/>
    <clipPath id="pa-dress-clip">
      <use href="#pa-dress-shape"/>
    </clipPath>
    <path id="pa-fringe" d="M 62 152 C 55 142, 50 126, 51 110 C 50 64, 84 38, 120 38 C 156 38, 190 64, 189 110 C 190 126, 185 142, 178 152 C 174 146, 172 134, 174 122 C 175 114, 172 106, 166 101 Q 160 117 149 100 Q 141 119 127 99 Q 117 116 105 99 Q 95 114 83 101 C 76 106, 68 114, 66 122 C 68 134, 66 146, 62 152 Z"/>
  </defs>

  <circle cx="120" cy="134" r="112" fill="url(#pa-glow)"/>
  <ellipse class="pa-shadow" cx="120" cy="250" rx="52" ry="7" fill="#1b2026" opacity=".17"/>

  <g class="pa-bob">
    <g class="pa-wing-l">
      <path d="M 102 178 C 88 150, 56 122, 24 128 C 14 142, 20 164, 38 172 C 26 182, 32 200, 50 202 C 46 214, 62 222, 78 212 C 88 204, 98 194, 102 186 Z" fill="url(#pa-wing)" stroke="#bfd8fa" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 40 172 C 54 166, 68 172, 80 184" fill="none" stroke="#c5dcfb" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M 52 202 C 64 196, 74 196, 84 200" fill="none" stroke="#c5dcfb" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M 32 146 C 46 140, 60 146, 72 158" fill="none" stroke="#c5dcfb" stroke-width="1.4" stroke-linecap="round"/>
    </g>
    <g class="pa-wing-r">
      <path d="M 138 178 C 152 150, 184 122, 216 128 C 226 142, 220 164, 202 172 C 214 182, 208 200, 190 202 C 194 214, 178 222, 162 212 C 152 204, 142 194, 138 186 Z" fill="url(#pa-wing)" stroke="#bfd8fa" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M 200 172 C 186 166, 172 172, 160 184" fill="none" stroke="#c5dcfb" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M 188 202 C 176 196, 166 196, 156 200" fill="none" stroke="#c5dcfb" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M 208 146 C 194 140, 180 146, 168 158" fill="none" stroke="#c5dcfb" stroke-width="1.4" stroke-linecap="round"/>
    </g>

    <path d="M 56 118 C 49 146, 54 172, 72 180 C 96 190, 144 190, 168 180 C 186 172, 191 146, 184 118 Z" fill="url(#pa-hair-back)"/>
    <path d="M 60 148 C 62 160, 68 170, 78 176" fill="none" stroke="#d18f2e" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
    <path d="M 68 150 C 70 160, 75 168, 83 173" fill="none" stroke="#d18f2e" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>
    <path d="M 180 148 C 178 160, 172 170, 162 176" fill="none" stroke="#d18f2e" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>
    <path d="M 172 150 C 170 160, 165 168, 157 173" fill="none" stroke="#d18f2e" stroke-width="1.2" stroke-linecap="round" opacity=".45"/>

    <g>
      <rect x="104.5" y="226" width="10" height="17" rx="4" fill="#ffe9dc"/>
      <rect x="125.5" y="226" width="10" height="17" rx="4" fill="#ffe9dc"/>
      <ellipse cx="109" cy="243.5" rx="10.5" ry="5.6" fill="#7fb8ff" stroke="#5c9cf5" stroke-width="1.2"/>
      <ellipse cx="131" cy="243.5" rx="10.5" ry="5.6" fill="#7fb8ff" stroke="#5c9cf5" stroke-width="1.2"/>
      <ellipse cx="106" cy="241.8" rx="3.2" ry="1.4" fill="#ffffff" opacity=".75"/>
      <ellipse cx="128" cy="241.8" rx="3.2" ry="1.4" fill="#ffffff" opacity=".75"/>
    </g>

    <use href="#pa-dress-shape" fill="url(#pa-dress)"/>
    <g clip-path="url(#pa-dress-clip)">
      <path d="M 140 166 C 150 186, 158 206, 166 228 L 140 240 C 148 216, 146 190, 140 166 Z" fill="#b9d2f6" opacity=".38"/>
      <path d="M 98 166 C 90 186, 82 206, 74 228 L 88 236 C 92 214, 96 190, 98 166 Z" fill="#c9defa" opacity=".28"/>
    </g>
    <use href="#pa-dress-shape" fill="none" stroke="#c3d9f7" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M 80 220 Q 120 235 160 220" fill="none" stroke="#cfe0f7" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M 104 206 Q 100 220 96 229" fill="none" stroke="#d3e3f8" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M 136 206 Q 140 220 144 229" fill="none" stroke="#d3e3f8" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M 96.5 190 Q 120 197 143.5 190 L 144.5 198 Q 120 205 95.5 198 Z" fill="url(#pa-bow)"/>
    <g transform="translate(120 196)">
      <path d="M 0 0 C -6 -7, -15 -6, -15 1 C -15 8, -6 6, 0 0 Z" fill="url(#pa-bow)" stroke="#4f8fe8" stroke-width="1"/>
      <path d="M 0 0 C 6 -7, 15 -6, 15 1 C 15 8, 6 6, 0 0 Z" fill="url(#pa-bow)" stroke="#4f8fe8" stroke-width="1"/>
      <path d="M -1 1 L -6 12 L -1 9 Z" fill="#5f9ff5"/>
      <path d="M 1 1 L 6 12 L 1 9 Z" fill="#5f9ff5"/>
      <circle r="3.4" fill="#8cc3ff" stroke="#4f8fe8" stroke-width="1"/>
    </g>
    <path d="M 100 169 C 104 178, 116 180, 120 174 C 124 180, 136 178, 140 169 Z" fill="#ffffff" stroke="#c3d9f7" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M 120 180 L 121.9 184.2 L 126.4 184.7 L 123 187.7 L 124 192.1 L 120 189.8 L 116 192.1 L 117 187.7 L 113.6 184.7 L 118.1 184.2 Z" fill="#ffcf4a" stroke="#f0a92b" stroke-width=".8" stroke-linejoin="round"/>
    <ellipse cx="120" cy="171" rx="31" ry="8" fill="#b7cdf2" opacity=".32"/>

    <path d="M 95 186 Q 89 193 84 198" fill="none" stroke="#ffe6d8" stroke-width="9" stroke-linecap="round"/>
    <path d="M 145 186 Q 152 195 160 203" fill="none" stroke="#ffe6d8" stroke-width="9" stroke-linecap="round"/>
    <ellipse cx="94" cy="182" rx="9.5" ry="9.5" fill="#ffffff" stroke="#c3d9f7" stroke-width="1.4"/>
    <ellipse cx="146" cy="182" rx="9.5" ry="9.5" fill="#ffffff" stroke="#c3d9f7" stroke-width="1.4"/>
    <path d="M 87 189 Q 94 193 101 189" fill="none" stroke="#c3d9f7" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M 139 189 Q 146 193 153 189" fill="none" stroke="#c3d9f7" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="161.5" cy="205.5" r="7.4" fill="#ffe9dc" stroke="#f0c9b6" stroke-width="1"/>
    <g class="pa-arm">
      <path d="M 84 198 Q 77 189 72 180" fill="none" stroke="#ffe6d8" stroke-width="9" stroke-linecap="round"/>
      <circle cx="70.5" cy="176" r="7.6" fill="#ffe9dc" stroke="#f0c9b6" stroke-width="1"/>
      <ellipse cx="75.6" cy="171.4" rx="2.4" ry="3" transform="rotate(-20 75.6 171.4)" fill="#ffe9dc" stroke="#f0c9b6" stroke-width="1"/>
    </g>

    <ellipse cx="120" cy="116" rx="57" ry="52" fill="url(#pa-skin)"/>
    <g clip-path="url(#pa-face-clip)">
      <use href="#pa-fringe" transform="translate(0 7)" fill="#f3c3ad" opacity=".5"/>
    </g>
    <ellipse cx="81" cy="147" rx="14" ry="8.5" fill="url(#pa-blush)"/>
    <ellipse cx="159" cy="147" rx="14" ry="8.5" fill="url(#pa-blush)"/>

    <g class="pa-eyes">
      <g transform="translate(97 131)">
        <ellipse rx="11.5" ry="13.5" fill="url(#pa-eye)"/>
        <g clip-path="url(#pa-eye-clip)">
          <ellipse cy="10" rx="11" ry="9" fill="#86b8ff" opacity=".55"/>
          <ellipse cy="2" rx="6" ry="8" fill="#141230" opacity=".5"/>
        </g>
        <ellipse rx="11.5" ry="13.5" fill="none" stroke="#1c1838" stroke-width="1.3"/>
        <path d="M -12.2 -4.5 C -8.5 -15.5, 8.5 -15.5, 12.2 -4.5" fill="none" stroke="#1c1838" stroke-width="3" stroke-linecap="round"/>
        <path d="M -12.4 -4.5 L -15.6 -8" fill="none" stroke="#1c1838" stroke-width="2.3" stroke-linecap="round"/>
        <circle cx="-4.2" cy="-5.8" r="4.6" fill="#ffffff"/>
        <circle cx="4.8" cy="5.2" r="2.2" fill="#ffffff" opacity=".92"/>
        <circle cx="-1.6" cy="9" r="1.1" fill="#ffffff" opacity=".7"/>
      </g>
      <g transform="translate(143 131)">
        <ellipse rx="11.5" ry="13.5" fill="url(#pa-eye)"/>
        <g clip-path="url(#pa-eye-clip)">
          <ellipse cy="10" rx="11" ry="9" fill="#86b8ff" opacity=".55"/>
          <ellipse cy="2" rx="6" ry="8" fill="#141230" opacity=".5"/>
        </g>
        <ellipse rx="11.5" ry="13.5" fill="none" stroke="#1c1838" stroke-width="1.3"/>
        <path d="M -12.2 -4.5 C -8.5 -15.5, 8.5 -15.5, 12.2 -4.5" fill="none" stroke="#1c1838" stroke-width="3" stroke-linecap="round"/>
        <path d="M 12.4 -4.5 L 15.6 -8" fill="none" stroke="#1c1838" stroke-width="2.3" stroke-linecap="round"/>
        <circle cx="-4.2" cy="-5.8" r="4.6" fill="#ffffff"/>
        <circle cx="4.8" cy="5.2" r="2.2" fill="#ffffff" opacity=".92"/>
        <circle cx="-1.6" cy="9" r="1.1" fill="#ffffff" opacity=".7"/>
      </g>
    </g>
    <g class="pa-eyes-happy">
      <path d="M 85.5 135 Q 97 119.5 108.5 135" fill="none" stroke="#1c1838" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M 131.5 135 Q 143 119.5 154.5 135" fill="none" stroke="#1c1838" stroke-width="3.4" stroke-linecap="round"/>
    </g>

    <path class="pa-mouth" d="M 113 151 Q 120 153.5 127 151 Q 126.4 159 120 159 Q 113.6 159 113 151 Z" fill="#c9556a"/>
    <ellipse class="pa-mouth" cx="120" cy="157.2" rx="4" ry="2.1" fill="#ff9db0"/>
    <path class="pa-mouth-happy" d="M 109 148.5 Q 120 152.5 131 148.5 Q 129.5 163.5 120 163.5 Q 110.5 163.5 109 148.5 Z" fill="#c9556a"/>
    <ellipse class="pa-mouth-happy" cx="120" cy="160.4" rx="6.2" ry="3.2" fill="#ff9db0"/>

    <use href="#pa-fringe" fill="url(#pa-hair)" stroke="#e2a33c" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M 72 78 C 84 56, 104 48, 122 47" fill="none" stroke="#fffbe6" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <path d="M 80 90 C 88 72, 102 62, 116 60" fill="none" stroke="#fffbe6" stroke-width="2.2" stroke-linecap="round" opacity=".65"/>
    <path d="M 150 54 C 162 60, 172 72, 176 86" fill="none" stroke="#fff3bf" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
    <path d="M 149 100 C 150 90, 154 82, 160 76" fill="none" stroke="#e9a93f" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
    <path d="M 127 99 C 126 88, 128 80, 132 72" fill="none" stroke="#e9a93f" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
    <path d="M 105 99 C 104 90, 100 82, 96 76" fill="none" stroke="#e9a93f" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>
    <path d="M 83 101 C 82 92, 78 86, 72 82" fill="none" stroke="#e9a93f" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>

    <g transform="translate(165 62) rotate(26)">
      <path d="M 0 0 C -5 -8, -16 -9, -17 -1 C -17 8, -6 7, 0 0 Z" fill="url(#pa-bow)" stroke="#4f8fe8" stroke-width="1"/>
      <path d="M 0 0 C 5 -8, 16 -9, 17 -1 C 17 8, 6 7, 0 0 Z" fill="url(#pa-bow)" stroke="#4f8fe8" stroke-width="1"/>
      <circle r="3.6" fill="#8cc3ff" stroke="#4f8fe8" stroke-width="1"/>
    </g>

    <g class="pa-halo">
      <ellipse cx="120" cy="22" rx="43" ry="9" fill="none" stroke="#ffd85e" stroke-width="9" opacity=".5" filter="url(#pa-soft)"/>
      <ellipse cx="120" cy="22" rx="43" ry="9" fill="none" stroke="url(#pa-halo)" stroke-width="5.5"/>
      <path d="M 84 24.5 C 98 30, 124 31, 150 27" fill="none" stroke="#fffef2" stroke-width="1.7" stroke-linecap="round" opacity=".85"/>
    </g>
  </g>

  <path class="pa-spark" d="M 34 58 Q 36 68 46 70 Q 36 72 34 82 Q 32 72 22 70 Q 32 68 34 58 Z" fill="#ffcf4a"/>
  <path class="pa-spark s2" d="M 206 44 Q 207.5 51 214.5 52.5 Q 207.5 54 206 61 Q 204.5 54 197.5 52.5 Q 204.5 51 206 44 Z" fill="#ffcf4a"/>
  <path class="pa-spark s3" d="M 222 108 Q 223.5 115 230.5 116.5 Q 223.5 118 222 125 Q 220.5 118 213.5 116.5 Q 220.5 115 222 108 Z" fill="#ff9db8"/>
  <path class="pa-spark s4" d="M 16 92 Q 17.5 99 24.5 100.5 Q 17.5 102 16 109 Q 14.5 102 7.5 100.5 Q 14.5 99 16 92 Z" fill="#7fb8ff"/>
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
