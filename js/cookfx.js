// 요리 단계 애니메이션: 재료·도구 그림과 동작 (모두 SVG·CSS로 직접 만듦)
const CookFX = (() => {
  let clearT = 0; // 앞 단계 정리 타이머 (완성 그림을 지우지 않게 취소한다)
  const S = (vb, inner) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  // 재료와 도구 그림 (64×64)
  const ING = {
    berry: `<path d="M32 18 C48 14 56 28 50 42 C46 52 38 58 32 58 C26 58 18 52 14 42 C8 28 16 14 32 18Z" fill="#F2678F" stroke="#C9466F" stroke-width="2.4"/><path d="M22 14 l6 5 4 -9 4 9 6 -5 -3 9 h-14z" fill="#7FCF95" stroke="#4FAA6C" stroke-width="1.8" stroke-linejoin="round"/><g fill="#FFE29A"><circle cx="26" cy="30" r="1.6"/><circle cx="36" cy="28" r="1.6"/><circle cx="31" cy="38" r="1.6"/><circle cx="40" cy="40" r="1.6"/><circle cx="23" cy="42" r="1.6"/></g>`,
    carrot: `<path d="M18 22 C30 18 44 26 46 30 L22 58 C14 46 12 30 18 22Z" fill="#FFA05A" stroke="#D9742F" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 34 l6 2 M22 44 l6 2" stroke="#D9742F" stroke-width="2" stroke-linecap="round"/><path d="M42 26 c4 -10 10 -12 14 -12 c-2 6 -6 10 -12 14 M44 28 c8 -4 12 -2 14 2 c-6 2 -10 2 -14 0" fill="#7FCF95" stroke="#4FAA6C" stroke-width="1.8"/>`,
    egg: `<ellipse cx="32" cy="34" rx="16" ry="21" fill="#FFF9EC" stroke="#E2C99A" stroke-width="2.4"/><ellipse cx="26" cy="26" rx="4" ry="6" fill="#fff"/>`,
    butter: `<path d="M12 30 l28 -10 l14 10 l-28 10z" fill="#FFE69A" stroke="#D9AE52" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 30 v12 l14 10 v-12z M26 40 v12 l28 -10 v-12z" fill="#FFD866" stroke="#D9AE52" stroke-width="2.2" stroke-linejoin="round"/>`,
    stick: `<rect x="29" y="4" width="6" height="56" rx="3" fill="#F2D3B6" stroke="#C99A6E" stroke-width="2"/>`,
    cream: `<path d="M14 48 h36 c0 -8 -6 -10 -10 -10 c4 -4 2 -12 -6 -12 c2 -6 -2 -12 -6 -14 c0 6 -4 10 -8 12 c-6 2 -8 8 -4 12 c-4 0 -2 12 -2 12z" fill="#fff" stroke="#E6DDF7" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 36 q10 4 20 0" stroke="#F3D3E2" stroke-width="2" fill="none"/>`,
    milk: `<path d="M18 22 l8 -12 h12 l8 12 v34 a4 4 0 0 1 -4 4 h-20 a4 4 0 0 1 -4 -4z" fill="#fff" stroke="#9EC2F2" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 30 h28 v12 h-28z" fill="#BFDCFF"/><circle cx="32" cy="36" r="4" fill="#fff"/><path d="M26 10 h12 v-4 h-12z" fill="#9EC2F2"/>`,
    honey: `<path d="M16 24 h32 v28 a6 6 0 0 1 -6 6 h-20 a6 6 0 0 1 -6 -6z" fill="#FFC54D" stroke="#D9962E" stroke-width="2.4"/><rect x="14" y="16" width="36" height="9" rx="3" fill="#F2A3C0" stroke="#D9628E" stroke-width="2"/><path d="M24 34 h16 v10 h-16z" fill="#FFF3C9" rx="2"/><path d="M30 37 l2 -2 l2 2 v4 l-2 2 l-2 -2z" fill="#FFC54D"/>`,
    flour: `<path d="M16 14 h32 l-4 8 l4 34 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 l4 -34z" fill="#FFF6E8" stroke="#D9B98E" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 32 c4 -6 12 -6 16 0 c-4 6 -12 6 -16 0z" fill="#F2D3B6"/><path d="M32 26 v-4" stroke="#D9B98E" stroke-width="2"/>`,
    sugar: `<rect x="16" y="14" width="32" height="44" rx="5" fill="#E9F3FF" stroke="#9EC2F2" stroke-width="2.4"/><g fill="#fff" stroke="#BFD6F5" stroke-width="1.4"><rect x="22" y="26" width="8" height="8" rx="1.5"/><rect x="33" y="28" width="8" height="8" rx="1.5"/><rect x="27" y="38" width="8" height="8" rx="1.5"/></g>`,
    whisk: `<path d="M32 4 v22" stroke="#C99A6E" stroke-width="5" stroke-linecap="round"/><path d="M32 26 c-12 6 -12 26 0 32 c12 -6 12 -26 0 -32z M32 26 c-6 6 -6 26 0 32 c6 -6 6 -26 0 -32z" fill="none" stroke="#9AA6B8" stroke-width="2.4"/>`,
    masher: `<path d="M32 4 v34" stroke="#C99A6E" stroke-width="5" stroke-linecap="round"/><path d="M16 40 h32 v6 h-32z" fill="#B7C3D6" stroke="#8D9AB0" stroke-width="2"/><path d="M20 46 v8 M28 46 v8 M36 46 v8 M44 46 v8" stroke="#8D9AB0" stroke-width="3" stroke-linecap="round"/>`,
    shaker: `<path d="M20 24 h24 v30 a6 6 0 0 1 -6 6 h-12 a6 6 0 0 1 -6 -6z" fill="#C9B8FF" stroke="#8F7BE0" stroke-width="2.4"/><path d="M22 24 c0 -10 20 -10 20 0z" fill="#FFE29A" stroke="#D9AE52" stroke-width="2"/><g fill="#8F7BE0"><circle cx="28" cy="18" r="1.4"/><circle cx="32" cy="16" r="1.4"/><circle cx="36" cy="18" r="1.4"/></g>`,
    pan: `<ellipse cx="28" cy="38" rx="22" ry="9" fill="#6E6A86" stroke="#4E4A66" stroke-width="2.4"/><ellipse cx="28" cy="36" rx="17" ry="6" fill="#8A86A3"/><path d="M48 36 l14 -6" stroke="#C99A6E" stroke-width="6" stroke-linecap="round"/>`,
    pancake: `<ellipse cx="32" cy="34" rx="20" ry="7" fill="#F9D99B" stroke="#C98A3D" stroke-width="2.4"/><ellipse cx="28" cy="32" rx="6" ry="2" fill="#FFF0C9"/>`,
    oven: `<rect x="6" y="8" width="52" height="50" rx="8" fill="#FFF4F7" stroke="#E5679A" stroke-width="2.6"/><rect x="12" y="20" width="40" height="30" rx="5" fill="#5A4A70"/><rect class="glow" x="14" y="22" width="36" height="26" rx="4" fill="#FFB25A"/><circle cx="16" cy="14" r="2.4" fill="#E5679A"/><circle cx="24" cy="14" r="2.4" fill="#F7A0C1"/><path d="M36 14 h16" stroke="#F3D3E2" stroke-width="3" stroke-linecap="round"/>`
  };
  // 도트 재료·도구(용일 때만): 이름이 겹치는 우유·팬케이크는 그림 이름을 바꿔 둠
  const PX = () => typeof Scene !== 'undefined' && !!Scene.pixOn && Scene.pixOn();
  const PXN = { berry: 'berry', carrot: 'carrot', egg: 'egg', butter: 'butter', stick: 'stick', cream: 'cream', milk: 'milkc', honey: 'honey', flour: 'flour', sugar: 'sugar', whisk: 'whisk', masher: 'masher', shaker: 'shaker', pan: 'pan', pancake: 'pancake1', oven: 'oven' };
  const pimg = (n, x = 2, y = 2, w = 60, h = 60, par = 'xMidYMid meet') => `<image href="img/food/${n}.webp?v=${VERSION.slice(1)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${par}"/>`;
  const sewImg = (n, x, y, w, h) => `<image href="img/room/sew/${n}.webp?v=${VERSION.slice(1)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
  const ingIn = (id) => (PX() && PXN[id]) ? pimg(PXN[id]) : (ING[id] || '');
  const ing = (id) => S('0 0 64 64', ingIn(id));
  const COLORS = { berry: '#F2678F', carrot: '#FFA05A', egg: '#FFE38A', butter: '#FFD866', milk: '#FFFFFF', honey: '#FFC54D', flour: '#FFF1DE', sugar: '#FFFFFF', cream: '#FFFFFF' };

  // 반으로 갈라진 달걀 껍데기 (가운데 지그재그)
  const SHELL_L = `<path d="M32 13 C20 13 16 26 16 36 C16 48 22 55 30 55 L30 46 L26 42 L31 37 L27 32 L32 27 Z" fill="#FFF9EC" stroke="#E2C99A" stroke-width="2.4" stroke-linejoin="round"/>`;
  const SHELL_R = `<path d="M32 13 C44 13 48 26 48 36 C48 48 42 55 34 55 L34 46 L38 42 L33 37 L37 32 L32 27 Z" fill="#FFF9EC" stroke="#E2C99A" stroke-width="2.4" stroke-linejoin="round"/>`;
  // 대나무 찜기 (두 층 + 아래 받침), 뚜껑
  const STEAMER = `<rect x="6" y="88" width="108" height="16" rx="6" fill="#B7C3D6" stroke="#8D9AB0" stroke-width="2.4"/>
    <rect x="14" y="58" width="92" height="32" rx="8" fill="#E8C58F" stroke="#B88A4E" stroke-width="2.4"/><path d="M14 70 h92 M14 80 h92" stroke="#C99A5E" stroke-width="2"/>${[26, 42, 58, 74, 90].map(x => `<path d="M${x} 58 v32" stroke="#C99A5E" stroke-width="1.4" opacity=".7"/>`).join('')}
    <rect x="14" y="26" width="92" height="34" rx="8" fill="#EFCF9B" stroke="#B88A4E" stroke-width="2.4"/><path d="M14 38 h92 M14 48 h92" stroke="#C99A5E" stroke-width="2"/>${[26, 42, 58, 74, 90].map(x => `<path d="M${x} 26 v34" stroke="#C99A5E" stroke-width="1.4" opacity=".7"/>`).join('')}`;
  const LID = `<path d="M10 46 q50 -46 100 0z" fill="#F2D6A8" stroke="#B88A4E" stroke-width="2.4"/><path d="M24 40 q36 -28 72 0 M38 34 q22 -16 44 0" stroke="#C99A5E" stroke-width="2" fill="none"/><rect x="52" y="4" width="16" height="10" rx="4" fill="#C99A5E"/>`;
  // 큰 오븐: 몸통과 안쪽(어두운 칸). 문은 따로 그려서 열고 닫는다
  const OVEN = `<rect x="4" y="4" width="112" height="92" rx="12" fill="#FFF4F7" stroke="#E5679A" stroke-width="3"/>
    <rect x="18" y="22" width="84" height="56" rx="7" fill="#4E3F63"/><rect x="22" y="70" width="76" height="3" rx="1.5" fill="#7A6890"/>
    <circle cx="20" cy="13" r="3.4" fill="#E5679A"/><circle cx="31" cy="13" r="3.4" fill="#F7A0C1"/><rect x="62" y="10" width="40" height="6" rx="3" fill="#F3D3E2"/>
    <rect x="14" y="90" width="12" height="8" rx="3" fill="#E5679A"/><rect x="94" y="90" width="12" height="8" rx="3" fill="#E5679A"/>`;
  const OVEN_DOOR = `<rect x="1" y="1" width="82" height="54" rx="7" fill="#FFE3EC" stroke="#E5679A" stroke-width="2.6"/>
    <rect x="10" y="12" width="64" height="34" rx="6" fill="#5A4A70"/><rect class="glow" x="12" y="14" width="60" height="30" rx="5" fill="#FFB25A" opacity=".85"/>
    <rect x="24" y="4" width="36" height="4" rx="2" fill="#E5679A"/>`;
  // 재료가 그릇에 닿는 시점(애니메이션 길이 대비 비율)
  const land = (action) => ({ drop: .62, pour: .5, crack: .8, top: .58 }[action] || .5);
  function el(cls, html, style = '') { const d = document.createElement('div'); d.className = 'cfx ' + cls; d.innerHTML = html; if (style) d.style.cssText = style; return d; }
  function splash(host, color, n = 6, wide = false) {
    for (let i = 0; i < n; i++) {
      const a = (-160 + i * (140 / (n - 1))) * Math.PI / 180, d = (wide ? 70 : 40) + Math.random() * 25;
      const s = el('drop-p', '', `background:${color};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;animation-delay:${Math.random() * .05}s`);
      host.appendChild(s); setTimeout(() => s.remove(), 900);
    }
  }
  // 한 단계 재생. host는 그릇 위에 놓인 상자, stage는 흔들기용 배경. 끝나는 시간(ms)을 돌려준다
  function play(host, bg, action, id, color, ok) {
    clearTimeout(clearT); host.innerHTML = '';
    const c = COLORS[id] || color;
    const T = { steam: 2800, crack: 1700, drop: 1100, pour: 1500, stir: 1500, mash: 1400, bake: 3600, shake: 1200, sprinkle: 1400, spin: 1500, top: 1100, flip: 1400 }[action] || 1100;
    if (action === 'drop') {
      const n = id === 'berry' ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const d = el('ing falling', ing(id), `left:${50 + (i - (n - 1) / 2) * 22}%;animation-delay:${i * .18}s`);
        host.appendChild(d);
      }
      setTimeout(() => splash(host, c === '#FFFFFF' ? '#DCEBFF' : c, 7), 520 + (n - 1) * 180);
    } else if (action === 'crack') {
      // 그릇 가장자리에 톡톡 → 껍질이 둘로 갈라지고 노른자가 쏙
      const egg = el('ing egg-tap', ing('egg')); host.appendChild(egg);
      setTimeout(() => host.appendChild(el('tok', '톡!')), 330);
      setTimeout(() => host.appendChild(el('tok t2', '톡!')), 640);
      setTimeout(() => {
        egg.remove();
        host.appendChild(el('ing shell sl', S('0 0 64 64', PX() ? pimg('shell_l', 0, 0, 64, 64) : SHELL_L)));
        host.appendChild(el('ing shell sr', S('0 0 64 64', PX() ? pimg('shell_r', 0, 0, 64, 64) : SHELL_R)));
        host.appendChild(el('yolk', S('0 0 64 64', PX() ? pimg('yolk', 0, 0, 64, 64) : '<ellipse cx="32" cy="34" rx="22" ry="16" fill="#fff" opacity=".9"/><circle cx="32" cy="32" r="11" fill="#FFC23D" stroke="#F0A51E" stroke-width="2"/><circle cx="28" cy="28" r="3" fill="#FFE59A"/>')));
      }, 820);
      setTimeout(() => splash(host, '#FFD866', 5), 1300);
    } else if (action === 'pour') {
      host.appendChild(el('ing pouring', ing(id)));
      host.appendChild(el('stream', '', `background:linear-gradient(${c},${c === '#FFFFFF' ? '#EAF2FF' : c})`));
      setTimeout(() => splash(host, c === '#FFFFFF' ? '#DCEBFF' : c, 5), 900);
    } else if (action === 'stir') {
      host.appendChild(el('swirl', S('0 0 100 40', `<ellipse cx="50" cy="20" rx="38" ry="12" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="18 10" opacity=".9"/><ellipse cx="50" cy="20" rx="22" ry="7" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="12 8"/>`)));
      host.appendChild(el('ing stirring', ing('whisk')));
    } else if (action === 'mash') {
      host.appendChild(el('ing mashing', ing('masher')));
      [350, 750, 1150].forEach(t => setTimeout(() => splash(host, color, 4), t));
    } else if (action === 'steam') {
      // 대나무 찜기가 그릇 위로 내려앉고 → 뚜껑이 들썩이며 김이 모락모락 → 뚜껑이 열린다
      host.appendChild(el('steamer', S('0 0 120 110', PX() ? pimg('steamer', 0, 0, 120, 110, 'xMidYMax meet') : STEAMER)));
      const lid = el('steamlid', S('0 0 120 50', PX() ? pimg('lid', 4, 0, 112, 50, 'xMidYMax meet') : LID)); host.appendChild(lid);
      for (let i = 0; i < 7; i++) host.appendChild(el('steamwisp', S('0 0 20 60', '<path d="M10 58 c-8 -10 8 -18 0 -28 c-8 -10 8 -18 0 -28" fill="none" stroke="#C9C2E6" stroke-width="9" stroke-linecap="round" opacity=".55"/><path d="M10 58 c-8 -10 8 -18 0 -28 c-8 -10 8 -18 0 -28" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'), `left:${18 + i * 10}%;animation-delay:${.7 + (i % 4) * .28}s`));
      setTimeout(() => host.appendChild(el('tok', '보글보글~', 'left:68%;top:4%')), 900);
      setTimeout(() => host.appendChild(el('tok t2', '모락모락', 'left:-6%;top:10%')), 1500);
    } else if (action === 'bake') {
      // 오븐이 내려오고 → 그릇째 오븐 안으로 → 문이 닫히고 노릇노릇 → 띵! → 문이 열리고 그릇이 나온다
      const g = bg.querySelector('.bowlg');
      host.appendChild(el('oven2', S('0 0 120 100', PX() ? pimg('oven', 0, 0, 120, 100, 'xMidYMid meet') : OVEN)));
      if (g) {
        // 진짜 그릇과 똑같은 자리에 겹치는 복사본(cook-fx 상자 = 부엌 그림의 270~450, 115~316 영역)
        const fb = el('fakebowl', `<svg viewBox="270.24 115.48 179.52 200.64" preserveAspectRatio="none" aria-hidden="true">${g.outerHTML.replace(/ id="[^"]*"/g, '')}</svg>`);
        host.appendChild(fb); bg.classList.add('bowl-away');
        setTimeout(() => bg.classList.remove('bowl-away'), T - 40);
      }
      host.appendChild(el('ovendoor', S('0 0 84 56', PX() ? pimg('oven_door', 0, 0, 84, 56, 'none') + '<rect class="glow" x="10.5" y="12.5" width="63" height="34" rx="3" fill="#FFB25A" opacity=".85"/>' : OVEN_DOOR)));
      setTimeout(() => host.appendChild(el('tok', '지글지글~', 'left:62%;top:-4%')), 1700);
      host.appendChild(el('ding', '띵!'));
    } else if (action === 'shake') {
      bg.classList.remove('shaking'); void bg.offsetWidth; bg.classList.add('shaking');
      setTimeout(() => bg.classList.remove('shaking'), T);
      [200, 600].forEach(t => setTimeout(() => splash(host, color, 3), t));
    } else if (action === 'sprinkle') {
      // 병을 그릇 바로 위에 거꾸로 들고 흔든다. 흔들어 내려올 때마다 뚜껑 구멍에서 가루가 그릇으로 떨어진다
      const H = host.clientHeight || 200, W = host.clientWidth || 180, sw = W * .3;
      const tool = el('shaking-tool', `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(180 32 32)">${ingIn('shaker')}</g></svg>`, `width:${sw}px;height:${sw}px;left:${W / 2 - sw / 2}px;top:${H * .04}px`);
      host.appendChild(tool);
      const hy = H * .04 + sw * .76 + 7, fall = H * .8 - hy; // 구멍 높이 → 그릇 테두리까지
      const cols = ['#F7A0C1', '#8FE0C9', '#FFD36E', '#B9A7F5'];
      for (let i = 0; i < 20; i++) {
        const k = i % 4, dl = .18 + k * .35 + Math.random() * .12, dx = (Math.random() - .5) * sw * .28;
        host.appendChild(el('sprk', '', `left:${W / 2 + dx - 3}px;top:${hy}px;--fall:${fall + Math.random() * 10}px;--dx:${(Math.random() - .5) * 14}px;background:${cols[i % 4]};animation-delay:${dl}s`));
      }
    } else if (action === 'spin') {
      host.appendChild(el('spinner', S('0 0 100 100', `<g fill="none" stroke-width="7" stroke-linecap="round"><circle cx="50" cy="50" r="40" stroke="#E6DDF7" stroke-dasharray="40 20"/><circle cx="50" cy="50" r="28" stroke="${color}" stroke-dasharray="30 14"/><circle cx="50" cy="50" r="15" stroke="#FFC7D9" stroke-dasharray="18 10"/></g>`)));
    } else if (action === 'top') {
      host.appendChild(el('ing topping', ing(id)));
      setTimeout(() => splash(host, '#fff', 5), 600);
    } else if (action === 'flip') {
      host.appendChild(el('ing panbase', ing('pan')));
      host.appendChild(el('ing flipping', ing('pancake')));
    }
    if (!ok) setTimeout(() => { splash(host, color, 5, true); host.appendChild(el('oops', '앗, 조금 흘렸다!')); }, T * .6);
    clearT = setTimeout(() => { host.innerHTML = ''; }, T + 150);
    return T;
  }
  // 재봉 동작: 자르기 · 바느질 · 대칭 무늬 · 리본 달기
  const SCISSORS = `<g fill="none" stroke="#8D9AB0" stroke-width="4" stroke-linecap="round"><path d="M10 34 L44 18"/><path d="M10 18 L44 34"/></g><circle cx="10" cy="14" r="7" fill="#F7A0C1" stroke="#E5679A" stroke-width="2.4"/><circle cx="10" cy="38" r="7" fill="#F7A0C1" stroke="#E5679A" stroke-width="2.4"/>`;
  const NEEDLE = `<path d="M8 52 L48 12" stroke="#A8A3B8" stroke-width="3" stroke-linecap="round"/><ellipse cx="46" cy="14" rx="2" ry="4" transform="rotate(45 46 14)" fill="none" stroke="#6E6A86" stroke-width="1.4"/><path d="M47 13 q10 -6 6 10 q-4 10 -14 4" stroke="#F28DB2" stroke-width="1.8" fill="none"/>`;
  function sew(host, action, ok) {
    host.innerHTML = '';
    const T = { cut: 1600, stitch: 1700, pattern: 1800, ribbon: 1400 }[action] || 1400;
    if (action === 'cut') {
      host.appendChild(el('cutline', ''));
      host.appendChild(el('ing scissors', S('0 0 54 52', PX() ? sewImg('scissors', 0, 0, 54, 52) : SCISSORS)));
      [300, 700, 1100].forEach(t => setTimeout(() => host.appendChild(el('tok', '싹둑', `left:${20 + t / 30}%;top:12%`)), t));
    } else if (action === 'stitch') {
      host.appendChild(el('stitchline', ''));
      host.appendChild(el('ing needle', S('0 0 60 60', PX() ? sewImg('needle', 0, 0, 60, 60) : NEEDLE)));
    } else if (action === 'pattern') {
      host.appendChild(el('axis', ''));
      [[30, 40], [22, 60], [34, 74]].forEach(([x, y], i) => {
        host.appendChild(el('motif l', '★', `left:${x}%;top:${y}%;animation-delay:${.2 + i * .2}s`));
        host.appendChild(el('motif r', '★', `left:${100 - x}%;top:${y}%;animation-delay:${.9 + i * .2}s`));
      });
      setTimeout(() => host.appendChild(el('tok', '똑같이 겹쳐요!', 'left:20%;top:0')), 1100);
    } else if (action === 'ribbon') {
      host.appendChild(el('ing ribbonfx', S('-16 -12 32 24', PX() ? `<image href="img/wear/bow.webp?v=${VERSION.slice(1)}" x="-16" y="-12" width="32" height="24" preserveAspectRatio="xMidYMid meet"/>` : '<path d="M0 0 C-6 -9 -13 -7 -12 0 C-13 7 -6 9 0 0 Z M0 0 C6 -9 13 -7 12 0 C13 7 6 9 0 0 Z" fill="#FF9CC0" stroke="#C9578A" stroke-width="1.3"/><circle r="3.2" fill="#D9628E"/>')));
      [0, 1, 2].forEach(i => host.appendChild(el('button-pop', '', `left:${40 + i * 10}%;top:${58 + (i % 2) * 6}%;animation-delay:${.6 + i * .2}s`)));
    }
    if (!ok) setTimeout(() => host.appendChild(el('oops', '앗, 삐뚤빼뚤해졌다!')), T * .6);
    clearT = setTimeout(() => { host.innerHTML = ''; }, T + 150);
    return T;
  }

  // 완성: 그릇 위로 간식이 솟아오른다
  function done(host, foodSvg) {
    clearTimeout(clearT); host.innerHTML = '';
    host.appendChild(el('dish', foodSvg));
    const cols = ['#FFD36E', '#F7A0C1', '#B9A7F5', '#8FE0C9'];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; host.appendChild(el('drop-p star-p', '', `background:${cols[i % 4]};--dx:${Math.cos(a) * 90}px;--dy:${Math.sin(a) * 70 - 40}px;animation-delay:.5s`)); }
    setTimeout(() => host.appendChild(el('tok done-tok', '완성!', 'left:50%;top:-14%')), 700);
    return 3200;
  }
  return { play, done, ing, land, sew };
})();
