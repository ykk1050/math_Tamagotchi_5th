// 구름 둥지 · 수학 친구 키우기 (VERSION은 js/version.js)
(() => {
  const $ = (id) => document.getElementById(id);
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  document.querySelectorAll('.ver').forEach(e => (e.textContent = VERSION));
  const { FOODS, PLACES, ITEMS, CARE, TASTE, TASTE_LINE, STORY, FRIEND_XP } = DATA;

  // ---------- 저장 ----------
  const KEY = 'cloudnest.v1';
  const fresh = () => ({
    kind: null, name: null, stage: 1, xp: 0, candy: 0, fxp: 0, flv: 1,
    total: 0, correct: 0, best: 0, combo: 0, stats: {}, review: [], rot: {},
    last: 0, day: '', today: 0, days: 0, sound: true, lowfx: false,
    needs: { full: 80, mood: 80, clean: 80, energy: 80 }, needT: Date.now(), sched: null, gBase: 0, gAnchor: Date.now(),
    wishes: [], foods: {}, items: [], acc: null, decor: [], known: { food: {}, place: {}, acc: {} },
    seen: [], log: [], diary: [], pokeToday: 0, weather: 'sun', playToday: 0
  });
  let S = fresh();
  try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); S = Object.assign(fresh(), o); S.needs = Object.assign(fresh().needs, o.needs || {}); S.known = Object.assign(fresh().known, o.known || {}); } } catch (e) {}
  const save = () => { try { noteFirsts(); } catch (e) {} try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  if (S.acc) { S.wear = S.wear || {}; const SL = { flower: 'head', crown: 'head', berryhat: 'head', phat: 'head', bow: 'head', scarf: 'neck' }; S.wear[SL[S.acc] || 'head'] = S.acc; S.acc = null; }

  // ---------- 돌봄 시간표 · 게임 시계 ----------
  // 정해 둔 요일·시간(돌봄 시간)에만 게이지가 줄고, 간식도 그 시간에만 상한다. 시간표 밖에서도 놀 수는 있다(게이지는 그대로).
  // S.sched = { days: [요일 0=일…6=토], iv: [[시작분, 끝분], …] }  (null 이면 아직 안 정함 → 처음 들어올 때 꼭 고르게 한다)
  // 게임 시계 gnow() = 지금까지 쌓인 돌봄 시간(ms). 시간표가 바뀔 때마다 gRebase()로 끊어서 센다.
  const DAYN = ['일', '월', '화', '수', '목', '금', '토'];
  const SCHED_PRE = [
    { id: 'school', name: '학교용', sub: '월~금 08:30~14:20', days: [1, 2, 3, 4, 5], iv: [[510, 860]] },
    { id: 'after', name: '학교+방과후', sub: '월~금 08:30~14:20, 15:30~17:30', days: [1, 2, 3, 4, 5], iv: [[510, 860], [930, 1050]] },
    { id: 'home', name: '집용', sub: '매일 15:30~20:30', days: [0, 1, 2, 3, 4, 5, 6], iv: [[930, 1230]] },
    { id: 'off', name: '쉬는 중', sub: '방학·시험 기간, 게이지가 줄지 않아요', days: [], iv: [] }
  ];
  const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const schedOK = () => !!(S.sched && Array.isArray(S.sched.days) && Array.isArray(S.sched.iv));
  const careActive = () => schedOK() && S.sched.days.length > 0 && S.sched.iv.length > 0;
  function careMs(t0, t1) {
    if (!careActive() || !(t1 > t0)) return 0;
    t0 = Math.max(t0, t1 - 62 * 864e5);
    let tot = 0; const d = new Date(t0); d.setHours(0, 0, 0, 0);
    while (d.getTime() < t1) {
      if (S.sched.days.includes(d.getDay())) S.sched.iv.forEach(([a, b]) => {
        const s0 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, a).getTime(), e0 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, b).getTime();
        tot += Math.max(0, Math.min(e0, t1) - Math.max(s0, t0));
      });
      d.setDate(d.getDate() + 1);
    }
    return tot;
  }
  const gScale = () => 864e5 / careDayMs(); // 돌봄 하루를 '하루'로 환산 (시간표를 바꿔도 이미 쌓인 나이는 그대로)
  const gnow = () => (S.gBase || 0) + careMs(S.gAnchor || Date.now(), Date.now()) * gScale();
  function gRebase() { const now = Date.now(); S.gBase = (S.gBase || 0) + careMs(S.gAnchor || now, now) * gScale(); S.gAnchor = now; }
  const isCareDay = (d) => careActive() && S.sched.days.includes(d.getDay());
  // 돌봄 하루의 길이 (간식 상함·오래 안 온 날 세기의 '하루'). 24시간 시간표면 예전과 똑같다
  const careDayMs = () => careActive() ? Math.min(864e5, Math.max(36e5, S.sched.iv.reduce((a, [x, y]) => a + (y - x) * 60000, 0))) : 864e5;
  function careInfo() {
    if (!schedOK()) return null;
    if (!careActive()) return { off: true };
    const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), iv = S.sched.iv.slice().sort((x, y) => x[0] - y[0]);
    if (S.sched.days.includes(n.getDay())) { const c = iv.find(([a, b]) => m >= a && m < b); if (c) return { on: true, end: hm(c[1]) }; }
    for (let k = 0; k < 8; k++) {
      const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + k); if (!S.sched.days.includes(d.getDay())) continue;
      const c = iv.find(([a]) => k > 0 || a > m); if (c) return { on: false, at: (k === 0 ? '오늘' : k === 1 ? '내일' : DAYN[d.getDay()] + '요일') + ' ' + hm(c[0]) };
    }
    return { off: true };
  }
  const inCare = () => { const c = careInfo(); return !!(c && c.on); };
  function daysText(days) {
    const d = days.slice().sort((a, b) => a - b); if (d.length === 7) return '매일';
    const k = d.map(x => (x + 6) % 7); // 월=0 … 일=6
    if (d.length > 1 && k.every((v, i) => i === 0 || v === k[i - 1] + 1)) return DAYN[d[0]] + '~' + DAYN[d[d.length - 1]];
    return d.map(x => DAYN[x]).join('·');
  }
  const schedText = (sc) => (!sc || !sc.days.length || !sc.iv.length) ? '쉬는 중' : daysText(sc.days) + ' ' + sc.iv.slice().sort((a, b) => a[0] - b[0]).map(([a, b]) => hm(a) + '~' + hm(b)).join(', ');
  function renderCarePill() {
    const el = $('care-pill'); if (!el) return; const c = careInfo();
    if (!c) { el.style.display = 'none'; return; }
    el.style.display = ''; el.className = 'care-pill ' + (c.on ? 'on' : 'off');
    el.innerHTML = c.on ? '돌봄 시간 <b>' + c.end + '</b>까지' : c.off ? '쉬는 중<small>게이지가 줄지 않아요</small>' : '쉬는 시간 · 게이지가 멈춰 있어요<small>다음 돌봄 ' + c.at + '</small>';
  }

  // ---------- 친구 정보 ----------
  const MAX_STAGE = 10;
  const STAGE_XP = [0, 0, 5, 15, 35, 70, 115, 170, 235, 310, 400];
  const STAGE_NAME = { cloud: ['', '별빛 알', '톡톡 알', '솜뭉치', '몽글 구름', '새싹 날개', '무지개 구름', '금빛 날개 구름', '달빛 구름', '오로라 구름', '하늘 수호 구름'], bunny: ['', '딸기 알', '톡톡 알', '솜털 아기', '깡총 토끼', '리본 토끼', '클로버 토끼', '달님 토끼', '요정 날개 토끼', '별꼬리 토끼', '별나라 수호 토끼'],
    puppy: ['', '점박이 알', '톡톡 알', '꼬물 강아지', '멍멍 강아지', '뼈다귀 강아지', '발도장 강아지', '달빛 강아지', '날개 강아지', '별꼬리 강아지', '별나라 수호 강아지'],
    kitty: ['', '줄무늬 알', '톡톡 알', '꼬물 고양이', '야옹 고양이', '물고기 핀 고양이', '하트 고양이', '달빛 고양이', '날개 고양이', '별꼬리 고양이', '별나라 수호 고양이'],
    dragon: ['', '꽃 알', '톡톡 알', '꼬물 용', '뿔뿔 용', '꽃 용', '불꽃 용', '달빛 용', '큰 날개 용', '별꼬리 용', '별나라 수호 용'] };
  const NAMES = { cloud: ['몽실', '구름이', '솜이', '포근이', '뭉게'], bunny: ['콩이', '딸기', '보리', '말랑이', '토토'], puppy: ['뭉치', '초코', '두부', '콩떡', '댕댕이'], kitty: ['나비', '치즈', '모모', '냥냥이', '레오'], dragon: ['미르', '용용이', '꽃님이', '뀨뀨', '복숭이'] };
  const LV_MSG = {
    cloud: ['', '', '알에 금이 갔어요! 누군가 빼꼼 내다봐요.', '알에서 나왔어요! 첫마디는 "몽!"', '"좋아!" 처음으로 말을 했어요.', '"나 날개가 생겼어! 이제 하고 싶은 말 다 할 수 있어!"',
      '"내 뒤에 무지개가 떴어! 비 온 뒤처럼 마음이 반짝반짝해."', '"날개가 금빛으로 바뀌었어! 이제 더 높이 날 수 있어."', '"머리 위에 달님이 내려앉았어. 밤에도 무섭지 않아."', '"오로라 꼬리가 생겼어! 하늘에서 제일 예쁜 색이야."', '"하늘 수호 구름이 됐어! 이 왕관은 너랑 같이 받은 거야."'],
    bunny: ['', '', '알에 금이 가고 발이 쏙 나왔어요!', '알에서 나왔어요! 첫마디는 "콩!"', '"깡총!" 귀가 쭉 자랐어요.', '"리본 예쁘지? 나 이제 말 잘해!"',
      '"네잎클로버를 찾았어! 행운이 우리한테 올 거야."', '"이마에 달 모양이 생겼어. 나 진짜 달토끼 같지?"', '"등에 작은 날개가 생겼어! 깡총 뛰면 둥실 떠."', '"꼬리가 별처럼 반짝여! 어두워도 길을 찾을 수 있어."', '"별나라 수호 토끼가 됐어! 왕관은 너랑 나랑 같이 쓴 거야."'],
    puppy: ['', '', '알에 금이 가고 늘어진 귀가 쏙 나왔어요!', '알에서 나왔어요! 첫마디는 "멍!"', '"멍멍!" 귀가 길어졌어요.', '"뼈다귀 머리핀 어때? 나 이제 말 잘해!"',
      '"귀에 발도장이 생겼어! 우리 우정 도장이야."', '"이마에 달 모양이 생겼어. 밤 산책도 하나도 안 무서워!"', '"등에 작은 날개가 생겼어! 꼬리를 흔들면 둥실 떠."', '"꼬리 끝이 별처럼 반짝여! 어디서든 너를 찾아갈 수 있어."', '"별나라 수호 강아지가 됐어! 이 왕관은 너랑 같이 받은 거야."'],
    kitty: ['', '', '알에 금이 가고 뾰족한 귀가 쏙 나왔어요!', '알에서 나왔어요! 첫마디는 "냥!"', '"야옹!" 귀가 쫑긋 자랐어요.', '"물고기 머리핀 예쁘지? 나 이제 말 잘해!"',
      '"하트 무늬가 생겼어. 너를 좋아하는 마음이 보이는 거야."', '"이마에 달 모양이 생겼어. 밤에도 눈이 반짝반짝!"', '"등에 작은 날개가 생겼어! 사뿐사뿐 날 수 있어."', '"꼬리 끝이 별처럼 반짝여! 꼬리로 별을 그릴 수 있어."', '"별나라 수호 고양이가 됐어! 왕관은 너랑 나랑 같이 쓴 거야."'],
    dragon: ['', '', '알에 금이 가고 작은 뿔이 쏙 나왔어요!', '알에서 나왔어요! 첫마디는 "뀨!"', '"크앙!" 뿔이 쑥 자랐어요.', '"머리에 꽃이 폈어! 예쁘지? 나 이제 말 잘해!"',
      '"이마에 작은 무늬가 생겼어! 이제 따뜻한 불꽃을 불 수 있어."', '"이마에 달 모양이 생겼어. 밤하늘을 날아도 길을 잃지 않아."', '"날개가 크게 자랐어! 이제 너를 태우고 날 수 있을 것 같아."', '"꼬리 끝이 별처럼 반짝여! 밤하늘에 별을 그릴 수 있어."', '"별나라 수호 용이 됐어! 이 왕관은 너랑 같이 받은 거야."']
  };
  // 친구마다 다른 한마디 (구름·토끼는 원래 말 그대로)
  const KX = {
    cloud: { egg: '별빛 알', party: '내 생일을 챙겨 줘서 고마워… 구름 위로 날아갈 것 같아!', balloon: '풍선이 둥실둥실! 나랑 닮았다!', bath: '뽀송뽀송! 하얀 구름으로 돌아왔어!' },
    bunny: { egg: '딸기 알', party: '내 생일을 기억해 줬구나! 오늘이 세상에서 제일 행복한 날이야! 깡총!', balloon: '와아, 풍선이다! 진짜 파티 같아! 깡총!', bath: '뽀송뽀송! 털이 보들보들해졌어!' },
    puppy: { egg: '점박이 알', party: '내 생일을 기억해 줬구나! 꼬리가 멈추질 않아! 멍멍!', balloon: '와아, 풍선이다! 물고 뛰어다니고 싶어! 멍!', bath: '뽀송뽀송! 부르르 털었더니 보들보들해졌어!' },
    dragon: { egg: '꽃 알', party: '내 생일을 기억해 줬구나! 축하 불꽃 퐁퐁! 크앙!', balloon: '풍선이다! 나처럼 하늘을 나네!', bath: '뽀송뽀송! 비늘이 복숭아처럼 보들보들해!' },
    kitty: { egg: '줄무늬 알', party: '내 생일을 기억해 줬구나… 골골골, 너무 행복해!', balloon: '풍선이다! 냥냥 펀치 하고 싶다!', bath: '휴, 물은 무서웠지만… 뽀송뽀송해졌어!' }
  };
  const kx = (k) => (KX[S.kind] || KX.cloud)[k];
  const level = () => (S.stage <= 2 ? 'egg' : S.stage === 3 ? 'babble' : S.stage === 4 ? 'word' : 'talk');
  const bat = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; };
  const NM = () => S.name + (bat(S.name) ? '이' : ''); // 몽실 → 몽실이, 콩이 → 콩이
  const obj = (w) => w + (bat(w) ? '을' : '를');
  const SC = (t) => `<i class="sc">★${t}</i>`;
  const showAcc = () => (S.stage >= 3 ? { wear: S.wear || {}, tint: S.tint || 'base', col: S.wcol || {}, trait: S.trait || null, dirt: S.needs && S.needs.clean < 65 ? Math.min(1, Math.max(.3, Math.round((65 - S.needs.clean) / 5) / 10)) : 0, ink: S.ink ? 1 : 0 } : null);
  const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const isNight = () => { const h = new Date().getHours(); return h >= 18 || h < 6; };

  // ---------- 화면 ----------
  let cam = null; // 사진기 (열려 있을 때만)
  function show(id) { if (cam && id !== 'scr-home') closeCamera(); document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  function overlay(id, on) { $(id).classList.toggle('on', on); }
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { Snd.tap(); overlay(b.dataset.close, false); });
  function toast(t, ms = 2400) { const el = $('toast'); el.innerHTML = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms); }
  function applyFx() { document.body.classList.toggle('lowfx', !!S.lowfx); Snd.setLow(!!S.lowfx); Snd.set(!!S.sound); Snd.musicSet(S.music !== false); }
  function applyTime() { document.body.classList.toggle('night', isNight()); }
  applyFx(); applyTime();
  window.addEventListener('pointerdown', () => Snd.unlock(), { passive: true });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  // ---------- 말하기 ----------
  const lastLine = {};
  // 지금 상황(낮·밤, 날씨, 계절, 산책 장소)에 맞지 않는 대사는 고르지 않는다
  function ctxOK(t) {
    if (typeof t !== 'string') return true;
    const h = new Date().getHours(), mo = new Date().getMonth() + 1, W = S.weather;
    const night = isNight() || (typeof OUT !== 'undefined' && OUT && OUT.type === 'walk' && OUT.id === 'hill');
    if (!night && /별빛|별이 반짝|별 세|별 하나 떴|별들이|달님|밤하늘|깜깜|잘 자|별 보러|반딧불/.test(t)) return false;
    if (night && /햇님|햇살|해님|좋은 아침|아침이|점심|낮잠|파란 하늘|맑은 하늘/.test(t)) return false;
    if ((h < 16 || h >= 20) && /노을|저녁/.test(t)) return false;
    if (h >= 12 && /좋은 아침|아침이|아침 하늘/.test(t)) return false;
    if (W !== 'rain' && /비가 (와|오|내)|빗소리|비다!|비 싫어|다 젖었/.test(t)) return false;
    if (W !== 'snow' && /눈이 (와|온|펑)|하얀 눈|눈이다/.test(t)) return false;
    if (W !== 'rainbow' && /무지개다!/.test(t)) return false;
    if ((W !== 'sun' || night) && /햇님이 반짝|해님이다/.test(t)) return false;
    if (!(mo >= 3 && mo <= 5) && /봄바람|꽃잎이 날아/.test(t)) return false;
    if (!(mo >= 6 && mo <= 8) && /더워서|덥다|부채처럼/.test(t)) return false;
    if (!(mo >= 9 && mo <= 11) && /하늘이 높아|낙엽|단풍/.test(t)) return false;
    if (!(mo === 12 || mo <= 2) && /차가워졌|목도리 있으면|추워/.test(t)) return false;
    return true;
  }
  function lineFrom(arr, key) {
    if (!arr || !arr.length) return '';
    { const ok = arr.filter(ctxOK); if (ok.length) arr = ok; }
    let t, n = 0; do { t = pick(arr); n++; } while (arr.length > 1 && t === lastLine[key] && n < 6);
    lastLine[key] = t; return t;
  }
  const POS = ['wishDone', 'allWish', 'cookStart', 'cookOk', 'sewOk', 'cookDone', 'walkStart', 'walkOk', 'find', 'arrive', 'welcome', 'happy', 'wear', 'ok', 'c3', 'c5', 'c10', 'poke'];
  // 대사 고르기: 5단계부터 문장, 그 전에는 몸짓·옹알이
  function line(cat, v = {}) {
    const lv = level(); let t;
    if (lv === 'talk') {
      const a = (LINES2[S.kind][cat]) || (LINES[S.kind].talk[cat]);
      t = lineFrom(a || LINES[S.kind].talk.idle, cat);
    } else {
      const pack = LINES[S.kind][lv];
      const neg = ['cookNo', 'walkNo', 'sewNo', 'no'].includes(cat);
      // 맞혔을 때 말('또 맞혔다!')은 문제를 맞혔을 때만. 시작·도착·바람 같은 때는 따로 고른다
      const ANS = ['ok', 'cookOk', 'sewOk', 'walkOk', 'c3', 'c5', 'c10'], START = ['cookStart', 'walkStart', 'welcome'];
      const yay = lv === 'word' ? (START.includes(cat) ? ['좋아, 가자!', '두근두근!', '같이 하자!', '신난다!', '헤헤, 같이!'] : ['와아!', '좋아!', '헤헤, 좋아', '최고!', '반짝반짝!', '신난다!']) : pack.ok;
      t = lineFrom(neg ? pack.no : POS.includes(cat) ? (cat === 'poke' ? pack.poke : ANS.includes(cat) ? pack.ok : yay) : pack.idle, lv + cat);
    }
    if (v.x != null) t = fillJo(t, '{x}', v.x);
    if (v.a != null) { if (t.includes('{a}')) t = fillJo(t, '{a}', v.a); else t += `<br><small style="font-size:.8em;color:#7A6283">정답은 ${v.a}</small>`; }
    return t;
  }
  // '{x}는', '{a}였대'처럼 자리표시 바로 뒤의 조사를 앞말 받침에 맞게 바꿔 끼운다
  function fillJo(t, key, word) {
    const re = new RegExp(key.replace(/[{}]/g, '\\$&') + '(이었|였|이야|야|이래|래|이다|다|은|는|이|가|을|를|과|와)?', 'g');
    return t.replace(re, (m, p) => (p ? Prob.jo(word, p) : word));
  }
  function speak(where, html, opt = {}) {
    const b = $(where === 'out' ? 'obubble' : 'bubble'), tx = $(where === 'out' ? 'obubble-txt' : 'bubble-txt');
    tx.innerHTML = html; b.classList.remove('hide');
    b._who = opt.who === 'N' ? $('nbw') : opt.emo === 'visitor' ? $('visitor') : where === 'out' ? $('opet') : $('walker');
    $('walker').classList.toggle('talking', where === 'home'); followBubbles();
    b.classList.toggle('act', html.startsWith('('));
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    const lv = level();
    if (!opt.silent) { if (lv === 'babble' || lv === 'word') Snd.babble(lv === 'babble' ? 2 : 3, S.kind); else if (lv === 'talk') Snd.babble(1, S.kind); }
    if (where === 'home') { clearTimeout(speak.t); speak.t = setTimeout(() => { b.classList.add('hide'); $('walker').classList.remove('talking'); }, 6500); }
    if (!opt.noEmo) emoteText(opt.emo || (opt.who === 'N' ? 'nbw' : where === 'out' ? 'out' : 'home'), html);
  }
  // 말풍선 위치: 말하는 캐릭터 머리 바로 위. 화면 밖으로 나가지 않게 막고, 꼬리는 머리를 가리킨다
  function placeBubble(b) {
    const host = b.parentElement, who = b._who; if (!host || !who || who.style.display === 'none') return;
    const hr = host.getBoundingClientRect(); if (!hr.width) return;
    const art = who.querySelector('svg') || who, tr = (who.id === 'walker' ? $('pet') : who).getBoundingClientRect();
    const headX = tr.left + tr.width / 2 - hr.left, headY = tr.top - hr.top + tr.height * (who.id === 'nbw' ? .02 : .1);
    const bw = b.offsetWidth, bh = b.offsetHeight;
    const left = Math.max(8, Math.min(hr.width - bw - 8, headX - bw / 2));
    const top = Math.max(8, headY - bh - 16);
    b.style.left = left + 'px'; b.style.top = top + 'px'; b.style.right = 'auto';
    b.style.setProperty('--tx', Math.max(22, Math.min(bw - 22, headX - left)) + 'px');
    b.classList.toggle('below', headY - bh - 16 < 8 && false);
  }
  function followBubbles() {
    if (followBubbles.on) return; followBubbles.on = true;
    const tick = () => {
      let any = false;
      [['bubble', 'scr-home'], ['obubble', 'scr-out']].forEach(([id, scr]) => {
        const b = $(id); if ($(scr).classList.contains('on') && !b.classList.contains('hide') && b._who) { placeBubble(b); any = true; }
      });
      if (any) requestAnimationFrame(tick); else followBubbles.on = false;
    };
    requestAnimationFrame(tick);
  }

  // ---------- 효과 ----------
  function sparks(host, n = 10, cx = null, cy = null) {
    if (S.lowfx) n = Math.min(n, 3);
    const r = host.getBoundingClientRect(); const x0 = cx ?? r.width / 2, y0 = cy ?? r.height * .6;
    const cols = ['#FFD36E', '#F7A0C1', '#B9A7F5', '#8FE0C9'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'); s.className = 'spark'; const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
      s.style.left = x0 + 'px'; s.style.top = y0 + 'px'; s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px'); s.style.setProperty('--c', pick(cols));
      host.appendChild(s); setTimeout(() => s.remove(), 950);
    }
  }
  function heartUp(host, x, y) { const h = document.createElement('i'); h.className = 'float-heart ico heart'; h.style.left = x + 'px'; h.style.top = y + 'px'; host.appendChild(h); setTimeout(() => h.remove(), 1250); }
  function heartAtPet() { const room = $('room'), p = $('pet').getBoundingClientRect(), r = room.getBoundingClientRect(); heartUp($('fx'), p.left - r.left + p.width / 2 - 15, p.top - r.top + p.height * .2); }

  // ---------- 하루 바뀜 · 상태 ----------
  const EGG_WISH = () => [{ t: 'care', id: 'pet', done: false }, { t: 'care', id: 'sing', done: false }];
  const EGG_CARE = ['pet', 'warm', 'cool', 'sing'];
  const PET_CARE = ['pet', 'bath', 'play', 'nap']; // 알에서 나온 뒤의 돌보기 바람
  const FOOD_IDS = () => Object.keys(FOODS).filter(k => !FOODS[k].party); // 늘 만드는 간식 (생일 케이크 빼고)
  // 냉장고 간식마다 맛(별)과 만든 시각을 기억한다: S.fq[id] = [{ s: 만들 때 별, t: 만든 시각 }, …]
  // 신선도: 시간이 지나면 별이 하나씩 줄고, 0이 되면 음식물 쓰레기(먹을 수 없음)
  //   ★3 → ★2 2.5일(60시간) · ★2 → ★1 하루 · ★1 → 상함 12시간  (별 하나짜리는 금방 상한다)
  // 별 효과: ★3 특별히 맛있음(더 배부르고 더 기쁨) · ★2 보통 · ★1 배부름·기분이 아주 조금만 오름
  const FQ_STEP = { 3: 2160e5, 2: 864e5, 1: 432e5 };
  // 상함도 게임 시계(돌봄 시간)로 센다. 게임 시계는 돌봄 하루를 24시간처럼 환산해서 센다
  const fqStep = (s) => FQ_STEP[s];
  function fqStar(u, now = gnow()) { let s = u.s, t = u.t; while (s > 0 && now - t >= fqStep(s)) { t += fqStep(s); s--; } return s; }
  function fqLeft(u, now = gnow()) { let s = u.s, t = u.t; while (s > 0 && now - t >= fqStep(s)) { t += fqStep(s); s--; } return s > 0 ? fqStep(s) - (now - t) : 0; }
  function fq(id) {
    S.fq = S.fq || {}; const n = Math.max(0, (S.foods || {})[id] || 0); let a = S.fq[id] || [];
    a = a.map(u => typeof u === 'number' ? { s: u, t: gnow() } : u); // 예전 저장(별 숫자만)
    while (a.length < n) a.push({ s: 2, t: gnow() }); if (a.length > n) a.length = n; S.fq[id] = a; return a;
  }
  // 상한 간식은 냉장고에서 빼서 음식물 쓰레기로
  function fqSweep() {
    const now = gnow(), gone = {};
    Object.keys(S.foods || {}).forEach(id => { const a = fq(id); for (let i = a.length - 1; i >= 0; i--) if (fqStar(a[i], now) <= 0) { a.splice(i, 1); S.foods[id]--; S.trash = (S.trash || 0) + 1; gone[id] = (gone[id] || 0) + 1; } });
    const ks = Object.keys(gone); if (ks.length) { save(); setTimeout(() => toast(`냉장고의 ${ks.map(k => `<b>${FOODS[k] ? FOODS[k].name : k}</b> ${gone[k]}개`).join(', ')}가 상해서 <b>음식물 쓰레기</b>가 됐어요`, 3600), 600);
      setTimeout(() => { if (homeOn() && S.stage >= 3 && !sleeping) speak('home', level() === 'talk' ? pick(['으, 냉장고에서 이상한 냄새가 나! 간식이 상했나 봐.', '킁킁… 냉장고 간식이 상했어. 버려야겠다!']) : '(냉장고 쪽을 보며 코를 찡그려요)'); }, 3200); }
    return ks.length;
  }
  // 고른 별의 간식 하나 꺼내기 (같은 별이면 오래된 것부터). 꺼낸 간식의 지금 별을 돌려준다
  function takeFood(id, star) {
    const a = fq(id), now = gnow(); if (!a.length) { S.foods[id] = Math.max(0, (S.foods[id] || 0) - 1); return 2; }
    const order = a.map((u, i) => [i, fqStar(u, now), u.t]).sort((x, y) => x[1] - y[1] || x[2] - y[2]);
    const hit = (star == null ? order[0] : order.find(o => o[1] === star)) || order[0];
    a.splice(hit[0], 1); S.foods[id]--; return Math.max(1, hit[1]);
  }
  // ---------- 놀잇감·소품 도트 그림 (?nopix=1 이면 예전 SVG) ----------
  const PX = Art.pixelOn, PXV = VERSION.slice(1);
  if (PX) document.documentElement.classList.add('px');
  const pimgx = (path, x, y, w, h) => `<image href="img/${path}.webp?v=${PXV}" x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" width="${+w.toFixed(2)}" height="${+h.toFixed(2)}"/>`;
  // W×H 칸 안에 비율 그대로 (ay: 0 위, .5 가운데, 1 아래)
  const pfit = (n, W, H, ay = .5) => { const [w, h] = PIXPROPS[n], k = Math.min(W / w, H / h); return pimgx('props/' + n, (W - w * k) / 2, (H - h * k) * ay, w * k, h * k); };
  const psvg = (n, W, H, ay) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${pfit(n, W, H, ay)}</svg>`;
  const prects = (list) => list.map(([x, y, w, h, f]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`).join('');
  const STARS = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  const FQ_SPARK = PX ? `<i class="fq-spark" aria-hidden="true"><svg viewBox="0 0 10 10" shape-rendering="crispEdges">${prects([[3, 0, 4, 10, '#fff'], [0, 3, 10, 4, '#fff'], [4, 1, 2, 8, '#FFD36E'], [1, 4, 8, 2, '#FFD36E'], [3, 3, 4, 4, '#FFD36E']])}</svg></i>` : '<i class="fq-spark" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M10 1 L12.2 7.8 L19 10 L12.2 12.2 L10 19 L7.8 12.2 L1 10 L7.8 7.8Z" fill="#FFD36E" stroke="#fff" stroke-width="1.2"/></svg></i>';
  const TRASH_ART = PX ? psvg('trash', 64, 64, 1) : '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="58" rx="20" ry="4" fill="#000" opacity=".08"/><path d="M14 22 h36 l-4 34 h-28z" fill="#B7C9A8" stroke="#6F8A5E" stroke-width="2.6" stroke-linejoin="round"/><rect x="11" y="16" width="42" height="7" rx="3" fill="#9BB58A" stroke="#6F8A5E" stroke-width="2.6"/><rect x="27" y="11" width="10" height="6" rx="2" fill="#9BB58A" stroke="#6F8A5E" stroke-width="2.2"/><path d="M24 30 v20 M32 30 v20 M40 30 v20" stroke="#6F8A5E" stroke-width="2.2" stroke-linecap="round"/><path d="M18 8 q-3 -4 0 -7 M46 9 q3 -4 0 -7" stroke="#A3B88F" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/></svg>';
  let feedStar = 2;
  // 알 단계에는 쓰다듬기 바람만, 알을 깨고 나오면 그날 바람을 새로 만든다
  function fixWishes() {
    if (!S.wishes) return;
    const eggOnly = S.wishes.length && S.wishes.every(w => w.t === 'care' && EGG_CARE.includes(w.id));
    if (S.stage <= 2 && !eggOnly) S.wishes = EGG_WISH().map(w => Object.assign(w, { done: S.wishes.some(x => x.t === 'care' && x.id === w.id && x.done) }));
    else if (S.stage >= 3 && eggOnly) S.wishes = [{ t: 'food', id: pick(FOOD_IDS()), done: false }, { t: 'place', id: pick(Object.keys(PLACES)), done: false }, { t: 'care', id: pick(PET_CARE.filter(k => k !== 'pet')), done: false }];
    if (S.stage >= 3) S.wishes.forEach(w => { if (w.t === 'care' && !PET_CARE.includes(w.id)) w.id = pick(PET_CARE.filter(k => k !== 'pet' && !S.wishes.some(x => x.t === 'care' && x.id === k))); });
  }
  function newDay() {
    const t = todayStr();
    if (S.day === t) return;
    const firstDay = !S.day;
    if (S.day && S.log.length) { S.diary.unshift({ day: S.day, text: diaryText(S.log, S.day) }); S.diary = S.diary.slice(0, 14); }
    if (S.sick && isCareDay(new Date())) { S.sick.lv--; if (S.sick.lv <= 0) S.sick = null; } // 감기는 돌봄 날에만 한 단계씩 나아요
    if (S.day) { try { const L = petLetter(S.log || [], S.du || {}, S.day); if (L) addMail(L); } catch (e) {} } S.du = {};
    pcAdd(S.log || []); S.ylog = S.day ? (S.log || []).slice(-30) : []; S.day = t; S.today = 0; S.log = []; S.pokeToday = 0; if (firstDay || isCareDay(new Date())) S.days++; // 함께한 날은 돌봄 날만 센다 (맨 처음 하루는 꼭 센다) if (S.tempEv) { S.tempEv = null; S.temp = 50; }
    { const mo = new Date().getMonth() + 1, winter = mo === 12 || mo <= 2; S.weather = pick(winter ? ['sun', 'sun', 'snow', 'snow', 'rain'] : ['sun', 'sun', 'sun', 'rain', 'rain', 'rainbow']); }
    const f = pick(FOOD_IDS()), p = pick(Object.keys(PLACES)), c = pick(PET_CARE);
    S.wishes = S.stage <= 2 ? EGG_WISH() : [{ t: 'food', id: f, done: false }, { t: 'place', id: p, done: false }, { t: 'care', id: c, done: false }];
    save();
  }
  // 알이 있는 방의 온도: 밤·겨울·비·눈이면 서늘, 해 쨍쨍 여름이면 따끈. 둥지가 포근할수록 덜 식는다
  function eggEnv() {
    const mo = new Date().getMonth() + 1; let t = 50;
    if (isNight()) t -= 14; if (mo === 12 || mo <= 2) t -= 14; else if (mo >= 6 && mo <= 8) t += 14;
    if (S.weather === 'sun' && !isNight()) t += 8; else if (S.weather === 'rain') t -= 6; else if (S.weather === 'snow') t -= 12;
    return t + [0, 5, 9][S.nest || 0];
  }
  const eggTempOk = () => S.temp == null || (S.temp >= 30 && S.temp <= 70);
  // 자는 동안 기운이 1분에 차는 양: 그냥 3, 불 끄면 +1, 이불 덮으면 +2 (25에서 가득까지 12~25분)
  const sleepRate = () => 3 + (S.light === false ? 1 : 0) + (S.covered ? 2 : 0);
  function sleepEta() { return Math.max(1, Math.ceil((100 - S.needs.energy) / sleepRate())); }
  function tickNeeds() {
    const now = Date.now(), t0 = S.needT || now, hr = Math.min(48, (now - t0) / 3600000), h = Math.min(48, careMs(t0, now) / 3600000); // h: 돌봄 시간, hr: 실제 시간
    const N = S.needs;
    N.full = clamp(N.full - 6 * h, 15, 100); N.clean = clamp(N.clean - 4 * h, 15, 100);
    N.mood = clamp(N.mood - 3 * h, 20, 100);
    N.energy = S.asleep ? clamp(N.energy + sleepRate() * 60 * hr, 0, 100) : clamp(N.energy - 4 * h, 10, 100); // 기운은 돌봄 시간에 줄고, 잘 때만(실제 시간으로) 오른다
    if (S.stage <= 2) { N.full = N.clean = N.energy = 100; // 알은 먹거나 씻거나 자지 않는다. 대신 따뜻함이 바뀐다
      if (S.temp == null) S.temp = 50;
      if (!S.tempEv) { if (S.temp < 30) S.tempEv = 'cold'; else if (S.temp > 70) S.tempEv = 'hot'; else S.temp = 50; } // 옛 저장: 이미 춥거나 더우면 그 일로 바꾼다
    }
    S.needT = now; gRebase();
  }
  // 기운이 25보다 낮으면 스르르 잠들고, 자는 동안 기운이 차서 가득 차면 깬다
  // 일어난 뒤에도 덮어 둔 이불·누운 자세가 남아 같이 돌아다니는 일 방지
  function bedClean() { const wk = $('walker'); if (!wk) return; wk.querySelectorAll('.bedquilt').forEach(e => e.remove()); wk.classList.remove('inbed'); S.covered = false; }
  function syncSleep() {
    if (S.asleep && noMed()) S.asleep = false;
    if (!S.asleep && S.stage >= 3 && S.needs.energy < 25 && !noMed()) { S.asleep = true; S.sleepAt = Date.now(); S.napEnd = 0; S.log.push({ e: 'sleep' }); }
    if (S.asleep && S.napEnd && Date.now() >= S.napEnd) { S.needs.energy = 100; S.napEnd = 0; }
    if (S.asleep && (S.needs.energy >= 100 || S.stage < 3)) { if (S.stage >= 3) ensureDream(); S.asleep = false; }
    // 다락방에는 침대가 없어서 자지 않는다: 졸리면 내 방 침대로 내려가서 잔다
    if (S.asleep && S.roomId === 'attic') { S.roomId = 'main'; walkerHome(); setTimeout(() => toast('졸려서 <b>내 방 침대</b>로 내려가 잠들었어요'), 300); }
    const z = !!S.asleep; if (z === sleeping) return false; sleeping = z;
    if (!z) bedClean(); // 일어나면 이불과 침대 자세를 바로 걷는다
    if (z) { const v = $('visitor'); if (v && v.style.display !== 'none' && v.dataset.leaving !== '1') setTimeout(() => sleepyVisit(nbById(v.dataset.id)), 900); }
    return true;
  }
  // 하루 한도: 같은 활동으로 우정이 끝없이 오르지 않게 (날이 바뀌면 다시)
  function dayCap(key, n) {
    if (!S.cap || S.cap.day !== S.day) S.cap = { day: S.day };
    if ((S.cap[key] || 0) >= n) return false; S.cap[key] = (S.cap[key] || 0) + 1; return true;
  }
  // ---------- 성장 조건 ----------
  // 단원별 최근 5문제 정답 기록 (1=맞힘)
  // 날짜·주 번호 (지역 시간 기준)
  const dnum = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
  const wkey = () => Math.floor((dnum() + 3) / 7);
  // 단원별 기록: 최근 5문제, 배지, 주간 정답률(성장 앨범), 간격 복습
  function rec(u, ok, q) {
    if (!u || !Prob.UNITS[u]) return 0;
    if (ok) { S.du = S.du || {}; S.du[u] = (S.du[u] || 0) + 1; }
    setTimeout(() => badgeCheck(u), 0);
    S.ur = S.ur || {}; const a = S.ur[u] || (S.ur[u] = []); a.push(ok ? 1 : 0); if (a.length > 5) a.shift();
    S.hist = S.hist || {}; const wk = wkey(), h = S.hist[wk] || (S.hist[wk] = {}), x = h[u] || (h[u] = [0, 0]); x[ok ? 0 : 1]++;
    const ks = Object.keys(S.hist).map(Number).sort((p, r) => p - r); while (ks.length > 12) delete S.hist[ks.shift()];
    if (q && q.type >= 0) spacedNote(q, ok);
    return 0;
  }
  // ---------- 간격 복습: 틀린 문제를 1일 → 3일 → 7일 뒤에 다시 만난다 ----------
  const SP_GAP = [1, 3, 7];
  function spacedNote(q, ok) {
    S.spaced = S.spaced || []; const today = dnum(), i = S.spaced.findIndex(s => s.u === q.unit && s.t === q.type), it = S.spaced[i];
    if (ok) {
      if (!it || !(q.sp || it.at <= today)) return;
      if (it.step >= SP_GAP.length - 1) {
        S.spaced.splice(i, 1); S.spDone = (S.spDone || 0) + 1; S.log.push({ e: 'spdone', u: q.unit });
        setTimeout(() => { Snd.combo(); toast(`<b>${Prob.UNITS[q.unit].name}</b> 문제를 며칠이 지나도 기억했어요! <b>완전히 내 것</b>이 됐어요 ✦`); }, 1500);
      } else {
        it.step++; it.at = today + SP_GAP[it.step]; it.fed = 0;
        setTimeout(() => toast(`기억하고 있었어요! <b>${SP_GAP[it.step]}일 뒤</b>에 한 번만 더 만나요 (${it.step}/${SP_GAP.length})`), 1500);
      }
    } else if (it) { it.step = 0; it.at = today + SP_GAP[0]; it.fed = 0; }
    else { S.spaced.push({ u: q.unit, t: q.type, step: 0, at: today + SP_GAP[0], fed: 0 }); if (S.spaced.length > 24) S.spaced.shift(); }
  }
  // 정해진 날이 된 문제를 복습 줄에 넣는다 (한 번에 두 개까지, 같은 날 두 번 넣지 않는다)
  function spacedFeed() {
    const sp = S.spaced; if (!sp || !sp.length) return; const today = dnum(); let n = S.review.filter(r => r.sp).length;
    sp.forEach(s => { if (n >= 2 || s.at > today || s.fed === today || S.review.some(r => r.unit === s.u && r.type === s.t)) return; S.review.push({ unit: s.u, type: s.t, due: S.total, sp: 1 }); s.fed = today; n++; });
  }
  const nextQ0 = () => { spacedFeed(); return Prob.next(S.rot, S.review, S.total, weakUnits()); };
  const unitGood = (u, n) => ((S.ur || {})[u] || []).reduce((a, b) => a + b, 0) >= n;
  // 약한 단원: 2번 넘게 풀었는데 최근 정답이 3개가 안 되는 단원 → 더 자주 낸다
  const weakUnits = () => Object.keys(Prob.UNITS).filter(u => { const a = (S.ur || {})[u] || []; return a.length >= 2 && a.reduce((x, y) => x + y, 0) < Math.min(3, a.length); });
  // 단계별 조건: f=우정 단계, d=함께한 날, u=[학기(0=모두), 최근 5문제 중 맞힌 수]
  const GROW = { 4: { f: 2, d: 2 }, 5: { f: 3, d: 4 }, 6: { f: 4, d: 7, u: [1, 3] }, 7: { f: 5, d: 10, u: [2, 3] }, 8: { f: 6, d: 14, u: [0, 3] }, 9: { f: 8, d: 19, u: [0, 4] }, 10: { f: 10, d: 25, u: [0, 4] } };
  function growChecks(st) {
    const g = GROW[st] || {}, out = [{ k: 'xp', t: '자라기 막대 가득 채우기', ok: S.xp >= STAGE_XP[st] }];
    if (st <= 3) out.push({ k: 't', t: '알을 알맞게 따뜻하게 해 주기', ok: eggTempOk(), now: S.temp < 30 ? '지금 추워요' : S.temp > 70 ? '지금 더워요' : '' });
    if (g.f) out.push({ k: 'f', t: `우정 ${g.f}단계 되기`, ok: S.flv >= g.f, now: `지금 ${S.flv}단계` });
    if (g.d) out.push({ k: 'd', t: `함께한 날 ${g.d}일`, ok: S.days >= g.d, now: `지금 ${S.days}일` });
    if (g.u) {
      const us = Object.keys(Prob.UNITS).filter(u => !g.u[0] || Prob.UNITS[u].sem === g.u[0]), bad = us.filter(u => !unitGood(u, g.u[1]));
      out.push({ k: 'u', t: `${g.u[0] ? g.u[0] + '학기' : '모든'} 단원 골고루 잘하기`, ok: !bad.length, now: bad.length ? `더 풀어 볼 단원: ${bad.slice(0, 2).map(u => Prob.UNITS[u].name).join(', ')}${bad.length > 2 ? ` 외 ${bad.length - 2}개` : ''}` : '' });
    }
    if (st >= 4 && S.sick) out.push({ k: 's', t: '감기 낫기', ok: false, now: '감기 돌보기를 해 주세요' });
    if (st >= 4) { const N = S.needs, low = [['full', '배부름'], ['clean', '깨끗함'], ['energy', '기운']].filter(([k]) => N[k] < 40); out.push({ k: 'h', t: '배부름·깨끗함·기운 넉넉히', ok: !low.length, now: low.length ? `부족: ${low.map(x => x[1]).join(', ')}` : '' }); }
    return out;
  }
  const canGrow = () => S.stage < MAX_STAGE && growChecks(S.stage + 1).every(c => c.ok);
  // 막대는 찼는데 다른 조건이 남았을 때: 하루에 한 번 알려 준다
  function growHint() {
    if (S.stage >= MAX_STAGE || S.xp < STAGE_XP[S.stage + 1] || canGrow()) return;
    const key = S.day + '-' + S.stage; if (S.growHint === key) return; S.growHint = key; save();
    const miss = growChecks(S.stage + 1).filter(c => !c.ok);
    setTimeout(() => {
      if (miss.length === 1 && miss[0].k === 'h' && level() === 'talk') speak('home', S.needs.full < 40 ? '배고파서 못 자라겠어… 맛있는 거 먹고 싶어.' : S.needs.clean < 40 ? '몸이 찝찝해서 못 자라겠어… 씻고 싶어.' : '졸려서 못 자라겠어… 푹 자고 싶어.');
      toast('자랄 준비가 거의 됐어요! 위쪽 <b>자라기</b>를 눌러 남은 조건을 봐요');
    }, 1500);
  }
  // ---------- 단원 배지(동·은·금)와 영역 특성 ----------
  // 동: 그 단원 문제를 5개 맞힘 / 은: 15개 + 최근 5문제 중 4개 정답 / 금: 30개 + 최근 5문제 모두 정답
  const TIER = ['', '동', '은', '금'];
  const BADGE_SYM = { u11: '( )', u13: '→', u14: '½', u15: '+', u16: '⬠', u21: '≈', u22: '×', u23: '◇', u24: '0.1', u25: '▣', u26: '평' };
  function badgeTier(u) {
    const c = ((S.stats || {})[u] || {}).c || 0, a = (S.ur || {})[u] || [], r = a.reduce((x, y) => x + y, 0);
    return c >= 30 && a.length >= 5 && r === 5 ? 3 : c >= 15 && r >= 4 ? 2 : c >= 5 ? 1 : 0;
  }
  function badgeCheck(u) {
    if (!u || !Prob.UNITS[u]) return; S.badges = S.badges || {};
    const t = badgeTier(u), old = S.badges[u] || 0; if (t <= old) return;
    S.badges[u] = t; S.log.push({ e: 'badge', u, t }); save();
    setTimeout(() => { Snd.combo(); const pk = PERKS.find(p => p.us.includes(u) && perkLv(p.id) === t && p.d[t]); toast(`<b>${Prob.UNITS[u].name}</b> ${TIER[t]} 배지를 받았어요! ${t === 3 ? '최고 등급이에요 ✦' : ''}${pk ? `<br><small>특기 <b>${pk.name}</b>: ${pk.d[t]}</small>` : ''}`); }, 1600);
  }
  // ---------- 배지로 얻는 펫의 특기 (동 1 · 은 2 · 금 3) ----------
  const PERKS = [
    { id: 'blocks', name: '블록 건축가', us: ['u16'], from: '둘레와 넓이', ico: '▣', d: ['', '', '블록 놀이에서 블록이 한 줄 늘어요', '블록이 두 줄 늘어요 · 탑을 더 높이 쌓아요'] },
    { id: 'cook', name: '분수 요리사', us: ['u15', 'u22'], from: '분수의 덧셈·뺄셈 또는 곱셈', ico: '½', d: ['', '간식을 만들면 별사탕 +1', '간식을 만들면 별사탕 +2', '간식을 만들면 별사탕 +3'] },
    { id: 'walk', name: '눈썰미 탐험가', us: ['u21', 'u26'], from: '수의 범위 또는 평균과 가능성', ico: '≈', d: ['', '산책에서 반짝 발견이 더 잦아요 · 별사탕 +1', '발견이 더 잦아요 · 별사탕 +2', '발견이 아주 잦아요 · 별사탕 +3'] },
    { id: 'sew', name: '대칭 재봉사', us: ['u23', 'u24'], from: '합동과 대칭 또는 소수의 곱셈', ico: '◇', d: ['', '옷을 완성하면 별사탕 +2', '옷을 완성하면 별사탕 +4', '옷을 완성하면 별사탕 +6'] }
  ];
  const perkLv = (id) => { const P = PERKS.find(p => p.id === id); return P ? Math.max(0, ...P.us.map(u => (S.badges || {})[u] || 0)) : 0; };
  // 특기 목록 (수첩)
  function perkHTML() {
    return `<div class="perk-list">${PERKS.map(p => { const t = perkLv(p.id), nx = t < 3 ? p.d[t + 1] : ''; return `<div class="perk t${t}"><span class="pk-ico">${p.ico}</span><span class="pk-tx"><b>${p.name}</b> <small>${t ? TIER[t] + ' 배지' : '아직'}</small><br><span>${t ? p.d[t] : p.from + ' 단원의 동 배지를 받으면 시작돼요'}</span>${t && nx ? `<em>다음 ${TIER[t + 1]}: ${nx}</em>` : ''}</span></div>`; }).join('')}</div>`;
  }
  // ---------- 성장 앨범: 단원별 주간 정답률 ----------
  function growthHTML() {
    const wk = wkey(), H = S.hist || {}, rows = [];
    Object.keys(Prob.UNITS).forEach(u => {
      const ws = [wk - 3, wk - 2, wk - 1, wk].map(k => { const x = (H[k] || {})[u] || [0, 0], n = x[0] + x[1]; return { n, p: n >= 3 ? Math.round(x[0] / n * 100) : null }; });
      if (!ws.some(w => w.n)) return; const have = ws.filter(w => w.p !== null);
      rows.push({ u, ws, first: have.length ? have[0].p : null, last: have.length ? have[have.length - 1].p : null, n: ws.reduce((a, w) => a + w.n, 0), up: have.length >= 2 ? have[have.length - 1].p - have[0].p : 0 });
    });
    const tot = [wk - 3, wk - 2, wk - 1, wk].map(k => Object.values(H[k] || {}).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]));
    const best = rows.filter(r => r.up >= 15).sort((a, b) => b.up - a.up)[0];
    const kept = [`다시 이겨 낸 문제 ${S.shards || 0}개`, `며칠 뒤에도 기억한 문제 ${S.spDone || 0}개`, `다시 만날 약속 ${(S.spaced || []).length}개`, `친구를 가르쳐 준 횟수 ${S.teach || 0}번`];
    return `<div class="book-sec grow-sec"><h4>함께 자란 기록 <small>최근 4주</small></h4>${rows.length ? `
      ${best ? `<p class="grow-best">✦ <b>${Prob.UNITS[best.u].name}</b> ${best.first}% → ${best.last}% 로 쑥쑥 자랐어요!${level() === 'talk' ? ` <i>"${pick(['우리 같이 열심히 했지?', '나도 이제 좀 알 것 같아!', '네가 알려 준 덕분이야!'])}"</i>` : ''}</p>` : '<p class="sub">같은 단원을 몇 번 풀면 정답률 변화가 보여요</p>'}
      <div class="grow-rows">${rows.sort((a, b) => b.n - a.n).slice(0, 8).map(r => `<div class="gr"><span class="gn">${Prob.UNITS[r.u].name}</span><span class="gbars">${r.ws.map((w, i) => `<i class="${w.p === null ? 'na' : w.p >= 80 ? 'hi' : w.p >= 50 ? 'mid' : 'lo'}${i === 3 ? ' now' : ''}" style="height:${w.p === null ? 14 : Math.max(14, w.p)}%"></i>`).join('')}</span><span class="gp">${r.first === null ? '기록 모으는 중' : r.first === r.last ? `${r.last}%` : `${r.first}% → ${r.last}%`}</span></div>`).join('')}</div>
      <p class="sub grow-sum">이번 주 ${tot[3][0] + tot[3][1]}문제 중 ${tot[3][0]}개 맞힘 · 지난주 ${tot[2][0] + tot[2][1]}문제 중 ${tot[2][0]}개</p>` : '<p class="sub">문제를 풀면 단원별로 얼마나 자랐는지 여기에 쌓여요</p>'}
      <div class="book-items">${kept.map(k => `<span class="bi">${k}</span>`).join('')}</div></div>`;
  }
  const AREAS = { num: ['u11', 'u14', 'u15', 'u21', 'u22', 'u24'], shape: ['u16', 'u23', 'u25'], data: ['u13', 'u26'] };
  const TRAIT_NAME = { num: '반짝 별 무늬', shape: '알록달록 도형 무늬', data: '무지개 막대 무늬' };
  const AREA_NAME = { num: '수와 연산', shape: '도형과 측정', data: '규칙과 자료' };
  function pickTrait() {
    const sc = Object.fromEntries(Object.entries(AREAS).map(([k, us]) => [k, us.reduce((a, u) => a + (((S.stats || {})[u] || {}).c || 0), 0) / us.length]));
    return Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
  }
  const TRAIT_LINES = {
    num: ['숫자 세는 게 제일 재밌어! 하나, 둘, 셋…', '내 별 무늬 몇 개인지 세어 볼래?', '계산할 때 머리가 반짝반짝해!'],
    shape: ['저 창문은 직사각형이야! 저 쿠션은 동그라미!', '내 무늬에 세모, 네모, 동그라미가 다 있어!', '접으면 똑같이 겹치는 모양, 신기하지?'],
    data: ['오늘 맞힌 문제를 막대그래프로 그려 볼까?', '규칙을 찾으면 다음에 뭐가 올지 알 수 있어!', '내 무늬는 막대그래프 모양이야. 키가 다 달라!']
  };
  // ---------- 오답 회복: 다시 해서 맞히면 반짝 조각 ----------
  const plainQ = (q) => { const t = String(q.q || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > 40 ? t.slice(0, 38) + '…' : t; };
  function gainShard(q, how) {
    S.shards = (S.shards || 0) + 1; S.win = S.win || [];
    const d = new Date(); S.win.unshift({ u: q.unit, q: plainQ(q), how, d: `${d.getMonth() + 1}/${d.getDate()}` }); if (S.win.length > 30) S.win.length = 30;
    S.log.push({ e: 'shard' });
    if (S.shards % 5 === 0) { S.candy += 5; setTimeout(() => { Snd.combo(); toast(`반짝 조각 <b>${S.shards}개</b>! 틀린 문제를 이겨 낸 선물로 <b>별사탕 +5</b>`); }, 900); }
    else setTimeout(() => toast(`${how === 'review' ? '다시 만난 문제를 이겼어요!' : '다시 해서 맞혔어요!'} <b>반짝 조각 +1</b> (${S.shards % 5}/5)`), 700);
  }
  const RETRY_SAY = () => level() === 'talk' ? pick(['같이 다시 볼까? 비슷한 문제야!', '괜찮아, 한 번 더! 숫자만 바뀐 문제야.', '방금 그거, 우리 다시 해 보자!']) : '(다시 해 보자는 듯 고개를 끄덕여요)';
  const WIN_SAY = () => level() === 'talk' ? pick(['해냈다! 다시 해서 맞혔어!', '거봐, 할 수 있잖아! 반짝 조각 생겼다!', '우와, 이번엔 딱 맞혔어!']) : '(신나서 폴짝!)';
  const REVIEW_SAY = (q) => level() === 'talk' ? (q && q.sp ? pick(['며칠 전에 틀렸던 문제랑 닮았어! 이번엔 기억나?', '어제 배운 거 기억나? 다시 만난 문제야!', '이 문제 낯익다… 우리 예전에 풀었지? 이번엔 맞힐 수 있어!']) : pick(['어? 아까 틀렸던 문제랑 닮았어. 이번엔 맞힐 수 있어!', '다시 만난 문제다! 우리 기억하지?'])) : '(눈을 반짝여요)';
  function addNeed(k, v) { S.needs[k] = clamp(S.needs[k] + v, 0, 100); }
  function lowNeed() { const N = S.needs; if (N.full < 35) return 'hungry'; if (N.clean < 35) return 'dirty'; if (N.energy < 30) return 'sleepy'; return null; }

  // ---------- 우정 ----------
  function addFriend(v) {
    S.fxp += v; let up = false;
    while (S.flv < FRIEND_XP.length - 1 && S.fxp >= FRIEND_XP[S.flv + 1]) { S.flv++; up = true; }
    if (up) { Snd.level(); setTimeout(() => toast(`우정이 <b>${S.flv}단계</b>가 됐어요!`), 400); if (S.flv >= 3 && !S.atticNoted) { S.atticNoted = true; setTimeout(() => { toast('<b>다락방</b>이 열렸어요! 방 오른쪽 위 버튼으로 올라가 봐요'); if ($('scr-home').classList.contains('on')) renderRoomNav(); }, 2800); } }
    save(); hud();
  }
  function pendingStory() { if (S.stage < 5) return null; return STORY[S.kind].findIndex((s, i) => S.flv >= s.lv && !S.seen.includes(i)); }

  // ---------- HUD ----------
  function hud() {
    $('hud-name').textContent = S.name;
    $('hud-stage').textContent = `${S.stage}단계 ${STAGE_NAME[S.kind][S.stage]}`;
    $('hud-candy').textContent = S.candy;
    $('grow-fill').style.width = S.stage >= MAX_STAGE ? '100%' : Math.max(4, (S.xp - STAGE_XP[S.stage]) / (STAGE_XP[S.stage + 1] - STAGE_XP[S.stage]) * 100) + '%';
    $('hud-flv').textContent = S.flv;
    const a = FRIEND_XP[S.flv], b = FRIEND_XP[S.flv + 1] || a + 100;
    $('friend-fill').style.width = Math.max(4, (S.fxp - a) / (b - a) * 100) + '%';
    const ps = pendingStory(); $('btn-book').classList.toggle('new', ps != null && ps >= 0);
  }

  // =====================================================================
  // 시작 · 알 고르기 · 이름
  // =====================================================================
  $('title-eggs').innerHTML = Art.KINDS.map(k => `<div>${Art.draw(k, 1, 'idle')}</div>`).join('');
  $('btn-start').textContent = S.kind ? '이어하기' : '시작하기';
  $('btn-start').onclick = () => { Snd.unlock(); Snd.tap(); if (S.kind && S.name) enterHome('back'); else openChoose(); };
  let choice = null, nameSel = null;
  function openChoose() {
    Art.KINDS.forEach(k => { $('egg-' + k).innerHTML = Art.draw(k, 1, 'idle'); });
    choice = null; $('btn-pick').disabled = true; document.querySelectorAll('.egg-card').forEach(c => c.classList.remove('sel')); show('scr-choose');
  }
  document.querySelectorAll('.egg-card').forEach(card => card.onclick = () => {
    choice = card.dataset.kind; Snd.babble(2, choice);
    document.querySelectorAll('.egg-card').forEach(c => c.classList.toggle('sel', c === card)); $('btn-pick').disabled = false;
  });
  $('btn-pick').onclick = () => { if (!choice) return; Snd.tap(); openName(); };
  function openName() {
    $('name-art').innerHTML = Art.draw(choice, 1, 'idle'); nameSel = null; $('btn-name').disabled = true; $('name-chips').innerHTML = '';
    $('name-input').value = '';
    NAMES[choice].forEach(n => { const b = document.createElement('button'); b.className = 'name-chip-btn'; b.textContent = n;
      b.onclick = () => { nameSel = n; Snd.tap(); [...$('name-chips').children].forEach(x => x.classList.toggle('sel', x === b)); $('name-input').value = ''; $('btn-name').disabled = false; };
      $('name-chips').appendChild(b); });
    show('scr-name');
  }
  // 직접 짓는 이름: 한글·영어·숫자만, 8글자까지
  const cleanName = (v) => String(v || '').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8);
  const okName = (v) => /[가-힣a-zA-Z]/.test(v) && !/^[ㄱ-ㅎㅏ-ㅣ]+$/.test(v);
  $('name-input').addEventListener('input', () => {
    const v = cleanName($('name-input').value); [...$('name-chips').children].forEach(x => x.classList.remove('sel'));
    nameSel = okName(v) ? v : null; $('btn-name').disabled = !nameSel;
  });
  $('name-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('name-input').blur(); } });
  function renameOpen() { $('set-name').value = S.name || ''; $('set-me').value = S.me || ''; $('me-row').style.display = S.me || S.flv >= ME_LV ? '' : 'none'; }
  $('btn-me').onclick = () => {
    const v = cleanName($('set-me').value);
    if (!v) { if (!S.me) return; S.me = null; S.meNo = true; save(); toast('이름을 지웠어요. 친구가 다시 묻지 않아요'); return; }
    if (!okName(v)) { Snd.no(); toast('한글이나 영어로 이름을 써 주세요 (8글자까지)'); return; }
    if (v === S.me) { toast('지금과 같은 이름이에요'); return; }
    setMe(v, false); $('set-me').value = v; toast(`이제 친구가 <b>${you()}</b> 하고 불러요`);
  };
  $('set-me').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('btn-me').click(); } });
  $('btn-rename').onclick = () => {
    const v = cleanName($('set-name').value);
    if (!okName(v)) { Snd.no(); toast('한글이나 영어로 이름을 써 주세요 (8글자까지)'); return; }
    if (v === S.name) { toast('지금과 같은 이름이에요'); return; }
    S.name = v; save(); hud(); Snd.level(); $('set-name').value = v;
    toast(`이제 친구 이름은 <b>${v}</b>예요!`);
    if (level() === 'talk') setTimeout(() => speak('home', `새 이름 좋아! 나는 이제 ${v}${bat(v) ? '이야' : '야'}!`), 400);
  };
  $('set-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('btn-rename').click(); } });
  $('btn-name-back').onclick = () => { Snd.tap(); openChoose(); };
  $('btn-name').onclick = () => {
    if (!nameSel) return; nameSel = cleanName(nameSel); if (!okName(nameSel)) return;
    S = Object.assign(fresh(), { kind: choice, name: nameSel, sound: S.sound, lowfx: S.lowfx, sched: S.sched, born: Date.now() }); save(); Snd.level(); enterHome('new');
  };

  // =====================================================================
  // 친구의 방
  // =====================================================================
  let wanderT = null, idleT = null, sleeping = false, objBusy = 0, lastTouch = 0, lastObj = null;
  const ICON_SHOP = '<svg viewBox="0 0 32 32"><path d="M7 11 h18 l-1.6 15 a2 2 0 0 1 -2 1.8 H10.6 a2 2 0 0 1 -2 -1.8z" fill="#FFC7D9" stroke="#E5679A" stroke-width="2" stroke-linejoin="round"/><path d="M12 11 v-2 a4 4 0 0 1 8 0 v2" fill="none" stroke="#E5679A" stroke-width="2"/><path d="M16 14.5 l1.4 2.9 3.2 .4 -2.3 2.2 .6 3.1 -2.9 -1.5 -2.9 1.5 .6 -3.1 -2.3 -2.2 3.2 -.4z" fill="#FFD36E" stroke="#D9962E" stroke-width="1" stroke-linejoin="round"/></svg>';
  const ICON = {
    brush: `<svg viewBox="0 0 32 32"><rect x="3" y="15" width="18" height="5" rx="2.5" fill="#9CC8FF" stroke="#5D8FD0" stroke-width="1.6"/><rect x="20" y="12" width="9" height="9" rx="2" fill="#fff" stroke="#5D8FD0" stroke-width="1.6"/><path d="M22 12 v-4 M25 12 v-4 M28 12 v-4" stroke="#8FE0C9" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="9" r="3" fill="#fff" stroke="#CFE3FF"/><circle cx="14" cy="6" r="2" fill="#fff" stroke="#CFE3FF"/></svg>`,
    sick: `<svg viewBox="0 0 32 32"><rect x="12" y="3" width="8" height="19" rx="4" fill="#fff" stroke="#E5679A" stroke-width="2"/><rect x="14.5" y="9" width="3" height="13" fill="#F2678F"/><circle cx="16" cy="24" r="5" fill="#F2678F" stroke="#E5679A" stroke-width="2"/></svg>`,
    warm: `<svg viewBox="0 0 32 32"><path d="M5 12 Q16 4 27 12 L28 26 Q16 30 4 26Z" fill="#FFC7D9" stroke="#E5679A" stroke-width="2" stroke-linejoin="round"/><path d="M7 15 Q16 9 25 15" stroke="#fff" stroke-width="2" fill="none" stroke-dasharray="3 3"/><circle cx="12" cy="21" r="1.6" fill="#fff"/><circle cx="20" cy="21" r="1.6" fill="#fff"/></svg>`,
    cool: `<svg viewBox="0 0 32 32"><path d="M16 26 L5 8 Q16 2 27 8 Z" fill="#B9E3FF" stroke="#5D8FD0" stroke-width="2" stroke-linejoin="round"/><path d="M16 26 L11 6 M16 26 L21 6 M16 26 L16 4" stroke="#5D8FD0" stroke-width="1.4"/><path d="M16 26 v4" stroke="#C99A64" stroke-width="3" stroke-linecap="round"/></svg>`,
    sing: `<svg viewBox="0 0 32 32"><path d="M12 22 V7 l13 -3 v15" fill="none" stroke="#A996F0" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="9" cy="22" rx="4" ry="3.2" fill="#C9B8FF" stroke="#8F7BE0" stroke-width="1.8"/><ellipse cx="22" cy="19" rx="4" ry="3.2" fill="#FFC7D9" stroke="#E5679A" stroke-width="1.8"/></svg>`,
    cook: `<svg viewBox="0 0 64 64"><path d="M14 30 h36 v6 a18 16 0 0 1 -36 0z" fill="#fff"/><path d="M18 30 q2 -10 8 -6 q2 -10 10 -4 q6 -6 10 4 q6 -2 4 6z" fill="#fff" opacity=".8"/><path d="M10 30 h44" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
    walk: `<svg viewBox="0 0 64 64"><path d="M14 46 q18 -26 36 -10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 8"/><path d="M46 14 v24" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M46 14 l14 5 -14 5z" fill="#fff"/></svg>`,
    book: `<svg viewBox="0 0 32 32"><rect x="6" y="4" width="20" height="24" rx="4" fill="#C9B8FF" stroke="#8F7BE0" stroke-width="2"/><path d="M16 12 s-5 -3 -5 1 c0 3 5 6 5 6 s5 -3 5 -6 c0 -4 -5 -1 -5 -1z" fill="#fff"/></svg>`,
    closet: `<svg viewBox="0 0 32 32"><path d="M16 6 a3 3 0 1 1 3 3 l-3 2 L4 22 h24 L16 11" fill="none" stroke="#E5679A" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
    diary: `<svg viewBox="0 0 32 32"><rect x="6" y="4" width="20" height="24" rx="3" fill="#FFE59A" stroke="#E8A93C" stroke-width="2"/><path d="M11 11 h10 M11 16 h10 M11 21 h6" stroke="#C98A3D" stroke-width="2" stroke-linecap="round"/></svg>`,
    feed: `<svg viewBox="0 0 32 32"><circle cx="16" cy="18" r="11" fill="#FFF1E2" stroke="#E79A55" stroke-width="2"/><path d="M12 15 c3 -1 5 2 3 4 c-2 2 -5 1 -5 -1 c0 -2 1 -3 2 -3z" fill="#F2678F"/><path d="M18 14 h6 M19 19 h5" stroke="#FFB27A" stroke-width="3" stroke-linecap="round"/></svg>`,
    bath: `<svg viewBox="0 0 32 32"><path d="M4 16 h24 v4 a8 8 0 0 1 -8 8 h-8 a8 8 0 0 1 -8 -8z" fill="#DCEBFF" stroke="#7FB0EA" stroke-width="2"/><circle cx="10" cy="11" r="4" fill="#fff" stroke="#7FB0EA" stroke-width="1.6"/><circle cx="18" cy="8" r="3" fill="#fff" stroke="#7FB0EA" stroke-width="1.6"/><circle cx="23" cy="12" r="2.4" fill="#fff" stroke="#7FB0EA" stroke-width="1.6"/></svg>`,
    play: `<svg viewBox="0 0 32 32"><circle cx="13" cy="18" r="9" fill="#EEF4FF" stroke="#A996F0" stroke-width="2"/><circle cx="23" cy="9" r="5" fill="#FFEFF5" stroke="#F28DB2" stroke-width="2"/><circle cx="10" cy="15" r="2" fill="#fff"/></svg>`,
    nap: `<svg viewBox="0 0 32 32"><path d="M20 4 A12 12 0 1 0 28 22 A9.6 9.6 0 1 1 20 4Z" fill="#FFE08A" stroke="#E8A93C" stroke-width="2" stroke-linejoin="round"/><path d="M6 6 h5 l-5 5 h5" stroke="#8F7BE0" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg>`,
    pet: Art.icon('hand')
  };
  // 도트 UI 아이콘: 도트가 켜져 있으면 그림 파일로 바꾼다(끄기: 주소에 ?nopix=1)
  if (Art.pixelOn) {
    Object.keys(ICON).forEach(k => { const p = Art.uiIcon(k); if (p) ICON[k] = p; });
    [['btn-set', 'gear'], ['btn-deco', 'deco'], ['btn-cam', 'cam']].forEach(([id, n]) => { const b = $(id), sv = b && b.querySelector('svg'); if (sv) sv.outerHTML = Art.uiIcon(n); });
    document.documentElement.classList.add('pxui');
  }
  $('gi-cook').innerHTML = ICON.cook; $('gi-walk').innerHTML = ICON.walk;
  $('mi-garden').innerHTML = Art.uiIcon('garden') || `<svg viewBox="0 0 32 32"><path d="M16 26 v-10" stroke="#4FAA6C" stroke-width="2.6"/><path d="M16 17 c-8 0 -10 -6 -10 -9 c6 0 10 3 10 9 c0 -6 4 -9 10 -9 c0 3 -2 9 -10 9" fill="#9FDDB4" stroke="#4FAA6C" stroke-width="1.8"/><path d="M5 27 h22" stroke="#B98A6A" stroke-width="4" stroke-linecap="round"/></svg>`;
  $('mi-book').innerHTML = ICON.book; $('mi-closet').innerHTML = ICON.closet; $('mi-shop').innerHTML = Art.uiIcon('shop') || ICON_SHOP; $('mi-diary').innerHTML = ICON.diary;
  const wishIcon = (w) => w.t === 'food' ? Scene.food(w.id) : w.t === 'place' ? ICON.walk.replace(/#fff/g, '#55C3A3') : ICON[w.id];
  const wishText = (w) => w.t === 'food' ? `${obj(FOODS[w.id].name)} 먹고 싶어 해요` : w.t === 'place' ? `${PLACES[w.id].name}에 가 보고 싶어 해요` : { pet: '살살 쓰다듬어 주길 바라요', bath: '씻고 싶어 해요', play: '같이 놀고 싶어 해요', sing: '노래를 듣고 싶어 해요', warm: '따뜻한 담요를 바라요', cool: '시원한 바람을 바라요', nap: isNight() ? '이제 자고 싶어 해요' : '낮잠을 자고 싶어 해요' }[w.id];
  const napName = () => (isNight() ? '밤잠 재우기' : '낮잠 재우기');
  const careName = (id) => (id === 'nap' ? napName() : CARE[id].name);
  // 바람을 자란 만큼 말한다: 문장 / 짧은 말 / 옹알이 + (뜻) / 알 몸짓
  const babbleSay = (mean, sad) => pick(LINES[S.kind].babble[sad ? 'no' : 'ok'].filter(t => !t.includes('('))) + ` <small class="mean">(${mean})</small>`;
  const wishSay = (w) => {
    const lv = level(), short = w.t === 'food' ? `${FOODS[w.id].name}! 먹고 싶어!` : w.t === 'place' ? `${PLACES[w.id].name}! 가고 싶어!` : { pet: '쓰담쓰담 해 줘!', bath: '씻고 싶어!', play: '놀자! 같이 놀자!', nap: '졸려… 잘래.' }[w.id] || '이거 해 줘!';
    if (lv === 'egg') return { pet: '(알이 손길을 기다려요. 손가락으로 살살 문질러 주세요)', sing: '(알이 노래를 듣고 싶은지 살랑 흔들려요)', warm: '(알이 추운지 오들오들 떨어요)', cool: '(알이 더운지 땀을 뻘뻘 흘려요)' }[w.id] || '(알이 무언가 바라는 것 같아요)';
    if (lv === 'babble') return babbleSay(short);
    if (lv === 'word') return short;
    return w.t === 'food' ? `${obj(FOODS[w.id].name)} 먹고 싶어…` : w.t === 'place' ? `${PLACES[w.id].name}에 가 보고 싶어!` : w.id === 'nap' && isNight() ? '하암… 밤이 깊었어. 이제 자고 싶어' : CARE[w.id].wish;
  };

  function enterHome(mode) {
    if (!schedOK()) { openSched({ first: true, done: () => enterHome(mode) }); return; } // 시간표를 정하기 전에는 시작할 수 없다
    const away0 = S.last ? careMs(S.last, Date.now()) / careDayMs() : 0; // 돌봄 시간 기준으로 센다: 주말·방학엔 안 온 날로 세지 않는다
    applyTime(); newDay(); tickNeeds(); growGarden(); const bday = checkBirthday(); backfillFirsts(); const anniv = checkAnniv(); updatePers(); tempLook(); if (S.stage <= 2) { clearTimeout(tempEvent.t); tempEvent.t = setTimeout(() => { if (Math.random() < .55) tempEvent(); }, R(14000, 26000)); }
    if (S.fxp < (FRIEND_XP[S.flv] || 0)) S.fxp = FRIEND_XP[S.flv];
    if (S.stage >= 6 && !S.trait) { S.trait = pickTrait(); setTimeout(() => toast(`${AREA_NAME[S.trait]} 문제를 많이 맞혀서 <b>${TRAIT_NAME[S.trait]}</b>가 생겼어요!`), 2200); }
    S.badges = S.badges || {}; Object.keys(Prob.UNITS).forEach(u => { const t = badgeTier(u); if (t > (S.badges[u] || 0)) S.badges[u] = t; }); save();
    show('scr-home'); renderHome(); neighborVisit();
    if (bday) setTimeout(() => { toast(`오늘은 <b>${NM()}의 생일</b>이에요! 생일 카드의 버튼을 눌러 파티를 준비해요`); Snd.level(); }, 900);
    else if (canGrow()) setTimeout(() => { if (!document.querySelector('.overlay.on')) levelUp(); }, 1400); else growHint();
    if (anniv) setTimeout(() => celebrateAnniv(anniv), bday ? 5200 : 2200);
    Snd.music(isNight() ? 'night' : 'home');
    clearInterval(enterHome.iv); enterHome.iv = setInterval(() => { tickNeeds(); renderNeeds(); if (S.stage <= 2 && Math.random() < .2) tempEvent(); if (syncSleep() && $('scr-home').classList.contains('on') && !sulking && !toyOn && !editing && !hiding && !document.querySelector('.overlay.on')) renderHome(); }, 60000);
    setTimeout(() => {
      const lv = level();
      if (mode === 'new') { speak('home', `(${kx('egg')}${Prob.jo(kx('egg'), '이').slice(kx('egg').length)} 둥지에 쏙 들어갔어요. 바람을 들어주고 나들이에서 문제를 풀면 알이 자라요!)`); return; }
      if (mode === 'out') { speak('home', line('welcome')); return; }
      if (sleeping) { speak('home', lv === 'talk' ? 'Zzz… 음냐… (기운이 없어서 자고 있어요)' : '(새근새근…)', { silent: true }); return; }
      if (lv !== 'talk') { speak('home', line('idle')); return; }
      const away = away0;
      if (away >= 1 && !sleeping && !sulking) {
        const wk = $('walker'); wk.classList.add('fast'); wk.style.left = '64%'; drawPet('wide'); speak('home', '(창밖을 보며 기다리고 있었어요)', { silent: true, noEmo: true });
        setTimeout(() => { wk.classList.remove('fast'); goTo(46, () => { react('happy', 'hop'); heartAtPet(); speak('home', callYou(.7) + lineFrom(LINES[S.kind].talk.back, 'back')); }, true); }, 1800);
      }
      else { const h = new Date().getHours(), g = LINES[S.kind].talk.greet; speak('home', S.sick && S.stage >= 3 ? pick(['콜록… 왔어? 나 몸이 너무 안 좋아.', '으슬으슬 추워… 나 좀 돌봐 줘.', '머리가 뜨거워… 콜록콜록.']) : callYou(.5) + pick(h < 12 ? g.morning : h < 17 ? g.day : g.evening)); }
    }, 350);
    S.last = Date.now(); save();
    startWander(); poked();
    const ps = pendingStory(); if (ps != null && ps >= 0) setTimeout(() => toast('친구 수첩에 <b>새 이야기</b>가 열렸어요!'), 1500);
  }
  function renderHome() {
    if (toyAbort) { const f = toyAbort; toyAbort = null; f(); }
    if (hiding) hideEnd('abort');
    initRooms(); fixWishes(); fqSweep();
    syncSleep(); // 방을 그리기 전에: 다락방에서 잠들면 내 방으로 옮겨 그린다
    $('room-bg').innerHTML = roomSVG();
    renderParty(); renderRoomNav(); drawLight();
    placeHotspots(); partyBalloonCheck(); nbFrameCheck(); mailHint();
    drawPet(); drawNest(); sleepSpot(); renderNeeds(); renderWishes(); renderCare(); hud(); growHint();
  }
  // 좌우반전은 버튼에 transform을 걸지 않고 그림 안쪽 묶음(<g>)에서 한다(걷는 애니메이션과 겹치지 않고, 따로 합성되는 층이 생기지 않게)
  function flipSvg(svg, on) {
    if (!svg) return;
    let g = [...svg.children].find(c => c.classList && c.classList.contains('flipg'));
    if (!g) { if (!on) return; g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'flipg'); while (svg.firstChild) g.appendChild(svg.firstChild); svg.appendChild(g); }
    if (on) g.setAttribute('transform', 'scale(-1 1)'); else g.removeAttribute('transform');
  }
  const flipPet = () => flipSvg($('pet').querySelector('svg'), $('walker').classList.contains('flip'));
  // 산책길은 걸어가는 오른쪽, 요리·바느질은 조리대가 있는 오른쪽을 본다(알·이웃을 만나 이야기할 때는 그대로)
  const flipOut = () => { const o = $('opet'), st = $('stage'), side = st.classList.contains('cooking') || (st.classList.contains('walking-scene') && !st.classList.contains('meeting')); flipSvg(o.querySelector(':scope > svg'), side && S.stage >= 3); };
  new MutationObserver(flipOut).observe($('stage'), { attributes: true, attributeFilter: ['class'] });
  // 표정만 바꿀 때: 새 그림이 아직 풀리지 않았으면 옛 그림을 그대로 두었다가 풀리면 바꾼다 (얼굴이 잠깐 비는 것 방지). 처음 그릴 때는 바로 그린다
  function setPetHTML(el, html) {
    const t = el._pt = (el._pt || 0) + 1, r = el.querySelector('.pet-svg') ? Art.ready(html) : true;
    if (r === true) { el.innerHTML = html; return; }
    r.then(() => { if (el._pt === t) el.innerHTML = html; });
  }
  function drawPet(mood) {
    if (mood) emoLock.home = Date.now();
    mood = mood || (sulking ? 'pout' : sleeping ? 'sleep' : (S.sick && S.stage >= 3) || S.needs.mood < 35 || lowNeed() ? 'sad' : 'idle');
    const p = $('pet'); setPetHTML(p, Art.draw(S.kind, S.stage, mood, showAcc()));
    if (drawPet.m && drawPet.m !== mood && !S.lowfx) { p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); }
    drawPet.m = mood; flipPet();
    $('walker').classList.toggle('sleep', sleeping); $('walker').classList.toggle('sick', !!S.sick && S.stage >= 3);
    drawFever();
  }
  // 감기 온도계: 친구 왼쪽 위에 떠 있고(오른쪽은 사진·꾸미기 단추 자리), 나을수록 빨간 기둥과 온도가 내려간다
  const feverTemp = () => 37.6 + S.sick.lv * .3;
  const noMed = () => !!S.sick && !S.sick.med && S.stage >= 3; // 약을 먹기 전에는 잠들지 못한다
  function drawFever() {
    const wk = $('walker'); let el = wk.querySelector(':scope > .fever');
    if (!S.sick || S.stage < 3) { if (el) el.remove(); return; }
    const t = feverTemp().toFixed(1); if (el && el.dataset.t === t) return;
    if (!el) { el = document.createElement('div'); el.className = 'fever'; wk.appendChild(el); }
    el.dataset.t = t;
    const h = Math.max(3, Math.min(13, Math.round((t - 37) * 8.5))), K = '#7A3B63';
    el.innerHTML = `<svg viewBox="0 0 10 24" shape-rendering="crispEdges" aria-hidden="true">${prects([[3, 0, 4, 1, K], [2, 1, 1, 15, K], [7, 1, 1, 15, K], [3, 1, 4, 15, '#fff'], [1, 16, 8, 6, K], [2, 15, 6, 8, K], [2, 17, 6, 4, '#F2506E'], [3, 16, 4, 6, '#F2506E'], [3, 18, 1, 2, '#FFB3C1'], [8, 4, 2, 1, K], [8, 8, 2, 1, K], [8, 12, 2, 1, K]])}<g class="hg">${prects([[4, 16 - h, 2, h, '#F2506E']])}</g></svg><b>${t}°</b>`;
  }
  // 감기에 걸리면 이따금 몸을 들썩이며 기침한다
  const coughLater = () => setTimeout(() => { coughNow(); coughLater(); }, 12000 + Math.random() * 8000); // 12~20초마다
  function coughNow() {
    if (!S || !S.sick || S.stage < 3 || sleeping || toyOn || hiding || editing || sulking || document.hidden) return;
    if (!$('scr-home').classList.contains('on') || document.querySelector('.overlay.on,.mecard,.hscard') || Date.now() - (emoLock.home || 0) < 3500) return;
    const p = $('pet'), wk = $('walker');
    drawPet('cry'); emoLock.home = 0; p.classList.remove('cough'); void p.offsetWidth; p.classList.add('cough'); if (Snd.sneeze && Math.random() < .5) Snd.sneeze(); // 교실에서 시끄럽지 않게 가끔만 소리
    const c = document.createElement('i'); c.className = 'coughfx'; c.textContent = pick(['콜록!', '콜록콜록!', '에취!']); wk.appendChild(c);
    setTimeout(() => { c.remove(); p.classList.remove('cough'); if (Date.now() - (emoLock.home || 0) > 1000) { drawPet(); emoLock.home = 0; } }, 1100);
  }
  coughLater();
  // 눈이 손가락을 따라본다 (기본 눈일 때)
  function lookAt(petEl, x, y) {
    if (!petEl) return; const r = petEl.getBoundingClientRect(); if (!r.width) return;
    let dx = (x - (r.left + r.width / 2)) / r.width * 3.2, dy = (y - (r.top + r.height * .45)) / r.height * 3.2;
    dx = Math.max(-2.2, Math.min(2.2, dx)); dy = Math.max(-1.6, Math.min(1.6, dy));
    if (petEl.closest('.walker.flip')) dx = -dx;
    petEl.style.setProperty('--lx', dx.toFixed(2)); petEl.style.setProperty('--ly', dy.toFixed(2));
    clearTimeout(petEl._lookT); petEl._lookT = setTimeout(() => { petEl.style.setProperty('--lx', 0); petEl.style.setProperty('--ly', 0); }, 1600);
  }
  [['room', 'pet'], ['act-field', 'act-pet'], ['wd-mirror', 'wd-pet'], ['stage', 'opet']].forEach(([area, pet]) => {
    const a = $(area); if (!a) return;
    const f = (e) => lookAt($(pet), e.clientX, e.clientY);
    a.addEventListener('pointermove', f, { passive: true }); a.addEventListener('pointerdown', f, { passive: true });
  });
  let moodT = null;
  function react(mood, anim) {
    if (S.stage >= 3 && (sleeping || S.asleep)) return; // 자는 동안은 어떤 일로도 기뻐하거나 놀라지 않는다
    drawPet(mood); const p = $('pet'); p.classList.remove('hop', 'shake', 'squish', 'wobble', ...ACT_CLS);
    if (anim && S.stage <= 2) anim = 'wobble';
    if (anim) { void p.offsetWidth; p.classList.add(anim); }
    clearTimeout(moodT); moodT = setTimeout(() => { drawPet(); p.classList.remove('hop', 'shake', 'squish', 'wobble'); }, 1700);
  }
  function renderNeeds() {
    renderCarePill();
    if (S.stage <= 2) {
      const t = S.temp == null ? 50 : S.temp, cls = t < 30 ? 't-cold' : t > 70 ? 't-hot' : 't-good';
      $('needs').innerHTML = `<div class="need ${S.needs.mood < 35 ? 'low' : ''}" title="기분">${Scene.need('mood')}<span class="nb"><i style="width:${S.needs.mood}%"></i></span></div>
        <div class="need eggtemp ${cls}" title="따뜻함"><span class="thermo">${PX ? `<svg viewBox="0 0 12 14" shape-rendering="crispEdges" aria-hidden="true">${prects([[4, 0, 4, 10, '#B8537F'], [3, 8, 6, 6, '#B8537F'], [2, 9, 8, 4, '#B8537F'], [5, 1, 2, 8, '#fff'], [4, 9, 4, 4, cls === 't-cold' ? '#7FB0EA' : cls === 't-hot' ? '#F2678F' : '#8FE0C9'], [3, 10, 6, 2, cls === 't-cold' ? '#7FB0EA' : cls === 't-hot' ? '#F2678F' : '#8FE0C9'], [5, cls === 't-cold' ? 7 : cls === 't-hot' ? 2 : 5, 2, cls === 't-cold' ? 2 : cls === 't-hot' ? 7 : 4, cls === 't-cold' ? '#7FB0EA' : cls === 't-hot' ? '#F2678F' : '#8FE0C9'], [4, 10, 1, 1, '#fff']])}</svg>` : `<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="13" rx="3" fill="#fff" stroke="#E5679A" stroke-width="1.8"/><circle cx="12" cy="18" r="4" fill="${cls === 't-cold' ? '#7FB0EA' : cls === 't-hot' ? '#F2678F' : '#8FE0C9'}" stroke="#E5679A" stroke-width="1.8"/></svg>`}</span><span class="nb tb"><i style="left:${t}%"></i></span><b>${cls === 't-cold' ? '추워요' : cls === 't-hot' ? '더워요' : '딱 좋아요'}</b></div>`;
      return;
    }
    const L = { full: '배부름', mood: '기분', clean: '깨끗함', energy: '기운' };
    $('needs').innerHTML = Object.keys(L).map(k => `<div class="need ${S.needs[k] < 35 ? 'low' : ''}" title="${L[k]}">${Scene.need(k)}<span class="nb"><i style="width:${S.needs[k]}%"></i></span></div>`).join('');
  }
  function renderWishes() {
    const done = S.wishes.filter(w => w.done).length;
    $('wish-count').innerHTML = `${done < S.wishes.length && S.wishes.length > 1 ? SC('+10 모두') + ' ' : ''}${done} / ${S.wishes.length}`;
    $('wish-list').innerHTML = S.wishes.map((w, i) => `<div class="wish ${w.done ? 'done' : ''}" data-i="${i}"><span class="wi">${wishIcon(w)}</span><span class="wt">${NM()}는 ${wishText(w)}<small>${w.t === 'food' ? '간식 만들기 → 먹이기' : w.t === 'place' ? '산책 가기' : w.id === 'pet' ? (S.stage <= 2 ? '알을 손가락으로 살살 문질러요' : '친구를 손가락으로 쓰다듬어요') : w.id === 'sing' ? '알 돌보기 → 노래 불러 주기' : '돌보기'}${w.done ? '' : ' ' + SC('+5')}</small></span><span class="wc">${w.done ? '✓' : ''}</span></div>`).join('');
    const w = S.wishes.find(x => !x.done);
    $('think').classList.toggle('peek', !!w && w.t === 'care' && w.id === 'pet'); $('think').innerHTML = w && !sleeping ? `<span class="ti">${wishIcon(w)}</span><span>${w.t === 'food' ? FOODS[w.id].name : w.t === 'place' ? PLACES[w.id].name : careName(w.id)}</span>` : '';
  }
  function renderCare() {
    const items = S.stage <= 2 ? [['warm', '담요 덮기'], ['cool', '부채질'], ['sing', '노래 불러 주기']] : [['feed', '먹이기'], ['bath', '목욕'], ['play', '놀이'], ['nap', '재우기']].concat(S.brushDue ? [['brush', '양치']] : [], S.sick ? [['sick', '감기 돌보기']] : []);
    const want = { brush: !!S.brushDue, sick: !!S.sick, warm: S.temp != null && S.temp < 35, cool: S.temp != null && S.temp > 65, feed: S.needs.full < 40 || S.wishes.some(w => !w.done && w.t === 'food' && S.foods[w.id]), bath: S.needs.clean < 40 || !!S.ink, nap: S.needs.energy < 35 && !noMed(), play: S.needs.mood < 45 };
    S.wishes.forEach(w => { if (!w.done && w.t === 'care' && (w.id !== 'pet' || S.stage <= 2)) want[w.id] = true; });
    if (noMed()) want.nap = false;
    $('care-row').classList.toggle('egg', S.stage <= 2);
    $('care-row').innerHTML = items.map(([k, n]) => `<button class="care ${want[k] ? 'want' : ''} ${S.stage <= 2 && (k === 'warm' || k === 'cool') && !want[k] ? 'rest' : ''}" data-care="${k}">${k === 'play' ? SC('+6') : ''}<span class="ci">${ICON[k]}</span>${n}</button>`).join('');
    $('care-row').querySelectorAll('.care').forEach(b => b.onclick = () => { Snd.tap(); poked(); doCare(b.dataset.care); });
  }
  $('think').onclick = () => { const w = S.wishes.find(x => !x.done); if (!w) return; Snd.tap(); poked(); react('idle', 'squish'); speak('home', wishSay(w)); };
  $('wish-list').onclick = (e) => {
    const el = e.target.closest('.wish'); if (!el) return; const w = S.wishes[+el.dataset.i]; if (w.done) return; Snd.tap();
    if (w.t === 'food') { if (S.foods[w.id]) doCare('feed'); else $('btn-cook').click(); } else if (w.t === 'place') $('btn-walk').click(); else doCare(w.id);
  };

  // 걸어가는 쪽을 본다: 그림은 왼쪽을 보고 있으니 오른쪽으로 갈 때만 좌우반전
  const canFly = () => S.kind === 'cloud' || S.kind === 'dragon';
  function faceTo(wk, pct) {
    const cur = parseFloat(wk.style.left) || 55;
    if (S.stage >= 3 && Math.abs(pct - cur) > 1) { wk.classList.toggle('flip', pct > cur); flipPet(); }
  }
  function startWander() {
    clearTimeout(wanderT);
    const step = () => {
      if (!$('scr-home').classList.contains('on')) return;
      const wk = $('walker');
      if (!sleeping && (wk.classList.contains('inbed') || wk.querySelector('.bedquilt'))) bedClean();
      if (hiding) { wanderT = setTimeout(step, 3000); return; }
      if (sulking) { /* 구석에서 삐쳐 있음 */ }
      else if (sleeping) { sleepSpot(); wk.classList.remove('flying'); }
      else if (Date.now() < objBusy) { wanderT = setTimeout(step, objBusy - Date.now() + 300); return; }
      else if (S.sick && S.stage >= 3) { /* 아파서 웅크리고 있어요 */ }
      else if (S.stage >= 3 && Math.random() < .4 && objPlay()) { /* 물건 가지고 노는 중 */ }
      else if (S.stage >= 3) {
        const cur = parseFloat(wk.style.left) || 55; let nx = R(30, 80); if (Math.abs(nx - cur) < 8) nx = cur > 55 ? cur - 20 : cur + 20;
        faceTo(wk, nx); wk.style.left = nx + '%';
        // 날개가 생긴 구름 요정은 가끔 날아올라 방을 한 바퀴 돌다 내려온다
        if (S.kind === 'cloud' && S.stage >= 5 && !wk.classList.contains('flying') && Math.random() < .45) {
          wk.classList.add('flying'); wk.style.bottom = R(24, 40) + '%';
          clearTimeout(startWander.land); startWander.land = setTimeout(() => { wk.style.bottom = ''; setTimeout(() => wk.classList.remove('flying'), 1200); }, R(2600, 4200));
        }
        if (S.stage >= 3) { const p = $('pet'); p.classList.remove('walking'); void p.offsetWidth; p.classList.add('walking'); setTimeout(() => p.classList.remove('walking'), 2600); }
      }
      wanderT = setTimeout(step, R(4500, 8000));
    };
    if (sleeping) sleepSpot();
    wanderT = setTimeout(step, 2500);
  }
  // 잠은 침대에서: 큰 방이면 침대 위로 올라가고, 이불을 끌어다 덮어 주면 더 푹 잔다
  // 산책 전에 날씨를 보고 우산·목도리를 챙겨 달라고 한다
  // 감기: 떨고 기침하며 온도계가 뜬다. 산책·놀이는 쉬고 싶어 하고, 약을 먹기 전에는 못 잔다. 이마 짚기 → 감기약 → 푹 자기(이불)·꿀차로 낫는다
  function checkWell() {
    if (!S.sick || S.sick.lv > 0) { save(); renderCare(); return; }
    S.sick = null; save(); renderHome();
    setTimeout(() => { Snd.combo(); react('happy', 'hop'); heartAtPet(); speak('home', level() === 'talk' ? pick(['다 나았어! 돌봐 줘서 정말 고마워!', '콧물 뚝! 이제 하나도 안 아파!']) : '(반짝반짝 기운이 나요!)'); addFriend(5); toast('감기가 다 나았어요! <b>우정 +5</b>'); }, 600);
  }
  function sickCare() {
    if (!S.sick) return;
    if (S.stage >= 3 && (sleeping || S.asleep)) { speak('home', S.covered ? '(이불 덮고 새근새근 자고 있어요. 푹 자면 나아요)' : '(새근새근 자고 있어요. 이불을 덮어 주면 푹 자고 나아요)', { silent: true }); return; } // 자는 동안엔 이마 짚기·약 먹이기를 하지 않는다
    const room = $('room'), talk = level() === 'talk';
    if (!S.sick.felt) {
      const h = eggHint('친구 이마에 손을 살짝 대 보세요'); const pet = $('pet');
      const f = (e) => { if (sleeping || S.asleep) return; pet.removeEventListener('pointerdown', f, true); h.remove(); e.stopPropagation(); S.sick.felt = true; save();
        const fv = $('walker').querySelector(':scope > .fever'); if (fv) { fv.classList.add('check'); Snd.pop(); setTimeout(() => fv.classList.remove('check'), 3200); } // 떠 있는 온도계가 커지며 열을 알려 준다
        speak('home', talk ? '이마가 뜨끈뜨끈하지? 열이 나… 약 먹고 싶어.' : '(이마가 뜨끈뜨끈해요)'); renderCare(); };
      pet.addEventListener('pointerdown', f, true); return;
    }
    // 먼저 감기약, 약을 먹은 뒤에는 따뜻한 꿀차: 끌어다 입에
    const med = !S.sick.med, honey = !med && (S.pantry || {}).honey > 0, cup = document.createElement('div'); cup.className = 'dragprop teacup';
    cup.innerHTML = `<svg viewBox="0 0 60 60"><g class="steam" fill="none" stroke="#C9B6C2" stroke-width="2" stroke-linecap="round"><path class="s0" d="M24 14 q-4 -5 0 -10"/><path class="s1" d="M34 14 q-4 -5 0 -10"/></g>${PX ? pimgx('props/tea', 5, 13, 52, 52 * PIXPROPS.tea[1] / PIXPROPS.tea[0]) : `<path d="M12 20 h34 v12 a17 17 0 0 1 -34 0z" fill="#fff" stroke="#E5679A" stroke-width="2.4"/><path d="M46 24 a7 7 0 0 1 0 13" fill="none" stroke="#E5679A" stroke-width="2.4"/><ellipse cx="29" cy="21" rx="15" ry="3.4" fill="${honey ? '#F2C27B' : '#E8C9A0'}"/><ellipse cx="29" cy="54" rx="22" ry="3" fill="#F3D3E2"/>`}</svg>`;
    if (med) { cup.innerHTML = MED_ART; cup.setAttribute('aria-label', '감기약'); }
    const E = eggBox(), w = E.w * .5; Object.assign(cup.style, { width: w + 'px', height: w + 'px', left: (E.x + E.w * .6) + 'px', top: (E.y - w * .2) + 'px' }); room.appendChild(cup);
    const hint = eggHint(med ? '감기약을 끌어다 입에 대 주세요' : honey ? '따뜻한 꿀차를 끌어다 입에 대 주세요' : '따뜻한 보리차를 끌어다 입에 대 주세요');
    let drag = null;
    cup.addEventListener('pointerdown', (e) => { const [x, y] = roomPt(e); drag = { dx: x - cup.offsetLeft, dy: y - cup.offsetTop }; cup.classList.add('held'); try { cup.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    cup.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = roomPt(e); cup.style.left = (x - drag.dx) + 'px'; cup.style.top = (y - drag.dy) + 'px'; });
    const up = () => { if (!drag) return; drag = null; cup.classList.remove('held'); if (S.stage >= 3 && (sleeping || S.asleep)) { cup.remove(); hint.remove(); speak('home', '(자고 있어서 못 먹어요. 깨어나면 다시 줘요)', { silent: true }); return; } const p = $('pet').getBoundingClientRect(), r = room.getBoundingClientRect(), cx = cup.offsetLeft + cup.offsetWidth / 2 + r.left, cy = cup.offsetTop + cup.offsetHeight / 2 + r.top;
      if (Math.abs(cx - (p.left + p.width / 2)) < p.width * .4 && Math.abs(cy - (p.top + p.height * .55)) < p.height * .35) {
        cup.remove(); hint.remove(); if (honey) S.pantry.honey--; S.sick.lv--; if (med) S.sick.med = true; Snd.heart(); drawPet('sip'); setTimeout(() => drawPet(), 1600);
        speak('home', med ? (talk ? '꿀꺽… 으, 써! 그래도 이제 잠이 올 것 같아.' : '(꿀꺽… 으, 써!)') : talk ? (honey ? '후루룩… 달콤하고 따뜻해. 목이 덜 아파!' : '후루룩… 따뜻하다. 고마워!') : '(후루룩…)'); petFx('warm', $('pet'));
        save(); renderCare();
        if (S.sick.lv > 0) setTimeout(() => toast(isNight() ? '이제 <b>불을 끄고 이불을 덮어</b> 푹 재워 주면 나아요' : '<b>낮잠을 재우고 이불을 덮어</b> 주면 빨리 나아요'), 1800);
        checkWell();
      } else { Snd.tap(); hint.textContent = '조금 더 입 가까이!'; } };
    cup.addEventListener('pointerup', up); cup.addEventListener('pointercancel', up);
    setTimeout(() => { if (cup.isConnected) { cup.remove(); hint.remove(); } }, 25000);
  }
  // 감기약 병과 숟가락(코드로 찍은 도트)
  const MED_ART = `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true">${[[5, 1, 6, 3, '#7A3B63'], [6, 2, 4, 1, '#fff'], [6, 4, 4, 2, '#7A3B63'], [3, 6, 10, 13, '#7A3B63'], [4, 7, 8, 11, '#F28DB2'], [4, 10, 8, 6, '#fff'], [7, 11, 2, 4, '#E0476C'], [6, 12, 4, 2, '#E0476C'], [5, 7, 1, 3, '#FFD1E0'], [14, 9, 5, 4, '#7A3B63'], [15, 10, 3, 2, '#F28DB2'], [16, 13, 1, 6, '#7A3B63']].map(([x, y, w, h, f]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`).join('')}</svg>`;
  // ================= 4. 양치하기: 얼굴을 크게 보며 치약 짜기 → 이 닦기 → 헹구기 =================
  function brushPlay() {
    if (!S.brushDue || S.stage < 3 || toyOn || editing || hiding) return;
    if (sulking) { speak('home', L3('sulk'), { silent: true }); return; }
    if (sleeping) { sleeping = false; S.asleep = false; S.needs.energy = Math.max(S.needs.energy, 30); renderHome(); }
    poked(); toyOn = 'brush'; const tok = ++toySeq; clearTimeout(wanderT); objBusy = Date.now() + 36e5; $('bubble').classList.add('hide');
    const talk = level() === 'talk', TOP = 4, ALL = 8;
    const tooth = (i) => {
      const up = i < TOP, k = up ? i : i - TOP, w = up ? 46 : 31, x = up ? 27 + k * 46.5 : 57 + k * 31.5, y = up ? 13 : 70, h = up ? 40 : 32;
      const d = up ? `M${x} ${y} h${w} v${h - 12} q0 12 -12 12 h${-(w - 24)} q-12 0 -12 -12z` : `M${x} ${y + h} v${-(h - 10)} q0 -10 10 -10 h${w - 20} q10 0 10 10 v${h - 10}z`;
      const foam = [[.2, .3], [.5, .2], [.8, .35], [.3, .7], [.65, .65], [.5, .48]].map(([a, b], j) => `<circle cx="${x + w * a}" cy="${y + h * b}" r="${(5 + j % 3 * 1.6) * w / 46}" fill="#fff" stroke="#CFE6FF" stroke-width="1"/>`).join('');
      if (PX) {
        // 계단 모양 도트 이: 윗니는 아래가, 아랫니는 위가 둥글다
        const side = h - 12, flat = w - 18;
        const pd = up ? `M${x} ${y}h${w}v${side}h-3v6h-3v3h-3v3h-${flat}v-3h-3v-3h-3v-6h-3z` : `M${x} ${y + h}v-${side}h3v-6h3v-3h3v-3h${flat}v3h3v3h3v6h3v${side}z`;
        const pf = [[.2, .3], [.5, .2], [.8, .35], [.3, .7], [.65, .65], [.5, .48]].map(([a, b], j) => { const r = (6 + j % 3 * 1.6) * w / 46; return pimgx('props/foam', x + w * a - r, y + h * b - r, r * 2, r * 2); }).join('');
        return `<g class="tooth" data-i="${i}"><path class="tb" d="${pd}" fill="#fff" stroke="#B98DA3" stroke-width="2.4"/><path class="yel" d="${pd}" fill="#F2D98A" opacity=".7"/><rect x="${x + 5}" y="${y + 6}" width="4" height="${h - 18}" fill="#fff" opacity=".8"/><g class="bfo" opacity="0">${pf}</g><path class="ring" d="${pd}" fill="none"/></g>`;
      }
      return `<g class="tooth" data-i="${i}"><path class="tb" d="${d}" fill="#fff" stroke="#E6CFD8" stroke-width="2"/><path class="yel" d="${d}" fill="#F2D98A" opacity=".7"/><g class="bfo" opacity="0">${foam}</g><path class="ring" d="${d}" fill="none"/></g>`;
    };
    const order = [...Array(ALL).keys()];
    const card = mk('bcard', `<div class="bc-face"></div>
      <svg class="bc-mouth" viewBox="0 0 240 120" aria-hidden="true"${PX ? ' shape-rendering="crispEdges"' : ''}>${PX ? '<path d="M68 4h104v4h-104zM20 8h196v4h-196zM8 12h224v4h-224zM8 16h224v4h-224zM8 20h224v4h-224zM8 24h224v4h-224zM8 28h224v4h-224zM8 32h224v4h-224zM8 36h224v4h-224zM8 40h224v4h-224zM8 44h224v4h-224zM12 48h216v4h-216zM12 52h216v4h-216zM12 56h216v4h-216zM16 60h208v4h-208zM16 64h208v4h-208zM20 68h200v4h-200zM20 72h200v4h-200zM24 76h192v4h-192zM28 80h184v4h-184zM32 84h176v4h-176zM36 88h168v4h-168zM40 92h160v4h-160zM44 96h152v4h-152zM48 100h144v4h-144zM56 104h128v4h-128zM72 108h96v4h-96zM92 112h56v4h-56z" fill="none" stroke="#7A2442" stroke-width="8"/><path d="M68 4h104v4h-104zM20 8h196v4h-196zM8 12h224v4h-224zM8 16h224v4h-224zM8 20h224v4h-224zM8 24h224v4h-224zM8 28h224v4h-224zM8 32h224v4h-224zM8 36h224v4h-224zM8 40h224v4h-224zM8 44h224v4h-224zM12 48h216v4h-216zM12 52h216v4h-216zM12 56h216v4h-216zM16 60h208v4h-208zM16 64h208v4h-208zM20 68h200v4h-200zM20 72h200v4h-200zM24 76h192v4h-192zM28 80h184v4h-184zM32 84h176v4h-176zM36 88h168v4h-168zM40 92h160v4h-160zM44 96h152v4h-152zM48 100h144v4h-144zM56 104h128v4h-128zM72 108h96v4h-96zM92 112h56v4h-56z" fill="#B23A62"/><path d="M96 80h48v4h-48zM84 84h72v4h-72zM76 88h88v4h-88zM68 92h104v4h-104zM64 96h112v4h-112zM72 100h96v4h-96zM84 104h72v4h-72zM104 108h32v4h-32z" fill="#F28DB2"/>' : `<path d="M8 12 Q120 -4 232 12 Q238 66 190 104 Q120 128 50 104 Q2 66 8 12Z" fill="#B23A62" stroke="#8E2A4C" stroke-width="4"/><path d="M62 98 Q120 58 178 98 Q120 124 62 98Z" fill="#F28DB2"/>`}${order.map(tooth).join('')}</svg>
      <div class="bc-top"><span class="bc-dots"><i></i><i></i><i></i></span><b class="bc-hint"></b></div>
      <div class="bc-say"></div>
      <button class="bc-tube" aria-label="치약"><svg viewBox="0 0 120 60">${PX ? pfit('paste', 120, 60) : `<path d="M8 8 L14 52 L84 44 V16Z" fill="#8FE0C9" stroke="#4FB79A" stroke-width="3" stroke-linejoin="round"/><path d="M6 6 h8 l4 48 h-8z" fill="#D9F5EC" stroke="#4FB79A" stroke-width="2.4"/><rect x="84" y="20" width="18" height="20" rx="4" fill="#fff" stroke="#4FB79A" stroke-width="3"/><path d="M36 22 c-6 -6 -14 1 -6 8 l7 7 7 -7 c8 -7 0 -14 -8 -8z" fill="#fff"/>`}</svg><span>치약</span></button>
      <button class="bc-cup" aria-label="물컵"><svg viewBox="0 0 60 70">${PX ? pfit('cup', 60, 70) : `<path d="M10 8 H50 L45 64 H15Z" fill="#EAF6FF" stroke="#5D8FD0" stroke-width="3" stroke-linejoin="round"/><path d="M12.4 26 H47.6 L44 62 H16Z" fill="#9CD0FF"/><path d="M14 26 q8 -6 16 0 t16 0" stroke="#fff" stroke-width="3" fill="none"/>`}</svg><span>물컵</span></button>
      <div class="bc-brush"><svg viewBox="0 0 230 70">${PX ? pimgx('props/brush', 3, 54 - 222 * PIXPROPS.brush[1] / PIXPROPS.brush[0], 222, 222 * PIXPROPS.brush[1] / PIXPROPS.brush[0]) + `<g class="paste" shape-rendering="crispEdges">${[0, 1, 2, 3, 4, 5].map(i => `<g class="pb">${prects([[7 + i * 7, 54, 8, 12, '#5FBF9F'], [5 + i * 7, 56, 12, 8, '#5FBF9F'], [7 + i * 7, 56, 8, 8, '#fff'], [9 + i * 7, 62, 4, 2, '#BDEFE0']])}</g>`).join('')}</g>` : `<rect x="56" y="24" width="170" height="17" rx="8.5" fill="#9CC8FF" stroke="#5D8FD0" stroke-width="3"/><rect x="4" y="20" width="62" height="17" rx="8" fill="#fff" stroke="#5D8FD0" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${9 + i * 9}" y="36" width="7" height="22" rx="2.4" fill="${i % 2 ? '#8FE0C9' : '#BDEFE0'}" stroke="#4FB79A" stroke-width="1.4"/>`).join('')}<g class="paste">${[0, 1, 2, 3, 4, 5].map(i => `<ellipse class="pb" cx="${12.5 + i * 9}" cy="${61 - (i % 2) * 1.5}" rx="6.8" ry="5.4" fill="#fff" stroke="#8FE0C9" stroke-width="2"/>`).join('')}</g>`}</svg></div>
      <button class="btn small bc-quit">그만할래요</button>`);
    const q = (s) => card.querySelector(s), face = q('.bc-face'), mouth = q('.bc-mouth'), brush = q('.bc-brush'), teeth = [...card.querySelectorAll('.tooth')], clean = Array(ALL).fill(0);
    let step = 0, alive = true, unit = 1, held = false, lx = 0, ly = 0, sndT = 0, sayT = 0, saidHalf = false;
    const C = () => card.getBoundingClientRect();
    const say = (t, f) => { const b = q('.bc-say'); clearTimeout(sayT); b.textContent = talk ? t : f; b.classList.add('on'); sayT = setTimeout(() => b.classList.remove('on'), 2400); if (talk) Snd.babble(1, S.kind); };
    // 이를 닦는 동안은 입을 가리는 목도리·안경·손에 든 물건은 벗는다(모자·옷·날개는 그대로)
    const draw = (mood) => { const A = showAcc(), w = Object.assign({}, A.wear); ['neck', 'face', 'hand'].forEach(k => delete w[k]); setPetHTML(face, Art.draw(S.kind, S.stage, mood, Object.assign({}, A, { wear: w }))); };
    // 얼굴(볼 두 개 사이 = 31칸)을 재서 얼굴이 카드에 꽉 차게 놓고, 입을 얼굴 위에 맞춘다
    const PIXMOUTH = { bunny: [.48, .56], cloud: [.42, .52], puppy: [.48, .52], kitty: [.46, .5], dragon: [.42, .48] }; // 그림 크기에 대한 입 위치(비율)
    const PIXMOUTH10 = { puppy: [.48, .54], kitty: [.46, .49] }; // 10단계는 얼굴 모양이 달라 따로
    const blush = () => {
      const e = face.querySelectorAll('.face ellipse');
      // 도트 캐릭터는 얼굴이 그림 한 장이라 볼 타원이 없다: 그림 속 입 자리를 종류별로 잡는다
      if (e.length < 2) { const im = face.querySelector(`image[href*="img/${S.kind}/${S.stage}/"]`) || face.querySelector('image'), r = im.getBoundingClientRect(), c = C(), m = (S.stage >= 10 && PIXMOUTH10[S.kind] || PIXMOUTH[S.kind]) || [.47, .5], u = r.width * .23 / 30; return { pix: 1, x: r.left + r.width * m[0] - c.left, y: r.top + r.height * m[1] - c.top - 3.9 * u, u }; }
      const a = e[0].getBoundingClientRect(), b = e[1].getBoundingClientRect(), c = C(); return { x: (a.left + a.width / 2 + b.left + b.width / 2) / 2 - c.left, y: a.top + a.height / 2 - c.top, u: Math.abs(b.left + b.width / 2 - a.left - a.width / 2) / 31 };
    };
    const setBrush = (x, y) => { brush.style.transform = `translate(${x - brush.offsetWidth * .15}px, ${y - brush.offsetHeight * .82}px)`; };
    const layout = () => {
      const c = C(); face.style.cssText = `width:${c.height}px;left:0;top:0`; let b = blush(); unit = b.pix ? c.height * 1.2 * .23 / 30 : Math.min(c.height * .0148, c.width * .0112);
      face.style.width = c.height * unit / b.u + 'px'; b = blush();
      face.style.left = (c.width / 2 - b.x) + 'px'; face.style.top = (c.height * .5 - b.y) + 'px'; b = blush(); unit = b.u;
      Object.assign(mouth.style, { left: (b.x - 15 * unit) + 'px', top: (b.y - 3.6 * unit) + 'px', width: 30 * unit + 'px', height: 15 * unit + 'px' });
      brush.style.width = Math.max(120, 25 * unit) + 'px';
    };
    const HINT = ['치약을 꾹 누른 채로 칫솔 위로 끌어서 짜 주세요', '', '물컵을 끌어서 입에 갖다 주세요'];
    const left = () => clean.findIndex(v => v < 1);
    const next = () => {
      const n = left(); teeth.forEach((t, i) => t.classList.toggle('next', i === n));
      q('.bc-hint').textContent = `${n < TOP ? '윗니' : '아랫니'}를 쓱쓱 닦아요! (${clean.filter(v => v >= 1).length}/${ALL})`;
    };
    const go = (n) => {
      step = n; card.dataset.step = n; [...q('.bc-dots').children].forEach((d, i) => { d.className = i < n ? 'done' : i === n ? 'on' : ''; });
      draw(n === 1 && !face.querySelector('image') ? 'chomp' : 'happy'); if (n === 0 || n === 2) q('.bc-hint').textContent = HINT[n];
      if (n === 2) setTimeout(() => { if (alive) placeTarget(); }, 30);
      if (n === 1) { next(); say('아~ 깨끗하게 닦아 줘!', '(입을 아~ 크게 벌려요)'); }
    };
    const paint = (i) => { const v = clean[i], t = teeth[i]; t.querySelector('.yel').setAttribute('opacity', Math.max(0, .7 * (1 - v))); t.querySelector('.bfo').setAttribute('opacity', Math.min(.95, v * 1.3)); };
    const close = (ok) => {
      if (!alive) return; alive = false; clearInterval(watch); clearTimeout(sayT); card.remove(); window.removeEventListener('resize', layout);
      if (tok === toySeq) { toyOn = null; toyAbort = null; toySeq++; } objBusy = Date.now() + 2500; startWander(); lastTouch = Date.now();
      if (!ok) return;
      Snd.combo(); react('happy', 'hop'); petFx('shine', $('pet')); speak('home', talk ? pick(['이가 반짝반짝! 상쾌해~', '치카치카 끝! 이가 뽀득뽀득해!']) : '(이가 반짝반짝!)');
    };
    toyAbort = () => close(false);
    const watch = setInterval(() => { if (!homeOn()) close(false); }, 400);
    window.addEventListener('resize', layout); window.addEventListener('resize', () => { if (alive && step === 2) placeTarget(); });
    q('.bc-quit').onclick = () => { Snd.tap(); close(step === 3); };
    // 치약·물컵은 손가락으로 집어서 끌고 간다
    const TUBE_V = q('.bc-tube svg').innerHTML, CUP_V = q('.bc-cup svg').innerHTML;
    const grab = (btn, cls, html, onMove, onUp) => btn.addEventListener('pointerdown', (e) => {
      if (!alive || btn.classList.contains('using')) return; e.preventDefault(); e.stopPropagation(); poked();
      const g = document.createElement('div'); g.className = 'bc-held ' + cls; g.innerHTML = html; card.appendChild(g); btn.classList.add('using');
      const st = { lx: e.clientX, ly: e.clientY, moved: 0 };
      const pos = (ev) => { const c = C(); g.style.left = (ev.clientX - c.left) + 'px'; g.style.top = (ev.clientY - c.top) + 'px'; };
      pos(e); Snd.tap();
      const mv = (ev) => { if (!alive) return; pos(ev); const d = Math.hypot(ev.clientX - st.lx, ev.clientY - st.ly); st.moved += d; st.lx = ev.clientX; st.ly = ev.clientY; onMove(ev, d, g); };
      const end = (ev) => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
        btn.classList.remove('using'); if (alive && onUp(ev, st.moved, g) === 'keep') return; g.remove();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    });
    // ① 치약: 꾹 누른 채로 칫솔 솔 위를 지나가야 치약이 조금씩 나온다
    let paste = 0, sqT = 0;
    const blobs = [...card.querySelectorAll('.pb')];
    const pasteZone = () => { const r = q('.paste').getBoundingClientRect(), pad = Math.max(22, r.height * .9); return { l: r.left - pad, r: r.right + pad, t: r.top - pad * 1.4, b: r.bottom + pad * .6, w: r.width }; };
    grab(q('.bc-tube'), 'tube', `<svg viewBox="0 0 60 120"><g transform="translate(60 0) rotate(90)">${TUBE_V}</g></svg>`, (e, d, g) => {
      if (step !== 0) return; const z = pasteZone(), on = e.clientX > z.l && e.clientX < z.r && e.clientY > z.t && e.clientY < z.b;
      g.classList.toggle('near', on); if (!on || d < .5) return;
      paste += d / Math.max(170, z.w * 3.4); const n = Math.min(6, Math.floor(paste * 6 + .15));
      blobs.forEach((b, k) => b.classList.toggle('on', k < n)); g.classList.add('press');
      const now = Date.now(); if (now - sqT > 260) { sqT = now; Snd.squirt(); }
      if (paste >= 1) {
        step = .5; blobs.forEach(b => b.classList.add('on')); card.classList.add('pasted'); Snd.heart(); say('치약 듬뿍! 냄새 좋다~', '(킁킁, 치약 냄새를 맡아요)');
        setTimeout(() => { if (alive) go(1); }, 900);
      }
    }, (e, moved) => {
      if (step !== 0) return;
      if (moved < 12) { say('치약을 꾹 누른 채로 칫솔 위로 쭉 끌어 줘!', '(칫솔을 가리켜요)'); q('.bc-hint').textContent = HINT[0]; }
      else if (paste > 0) q('.bc-hint').textContent = `조금 더 짜 주세요! (${Math.round(paste * 100)}%)`;
      else q('.bc-hint').textContent = '치약 입구를 칫솔 솔 위에 대고 끌어요';
    });
    // ③ 물컵: 끌어서 입에 갖다 대면 오글오글 헹군다
    const mouthAt = () => { const b = blush(), c = C(); return { x: c.left + b.x, y: c.top + b.y + 4 * b.u, rx: Math.max(56, 17 * b.u), ry: Math.max(46, 13 * b.u), u: b.u }; };
    const target = document.createElement('div'); target.className = 'bc-target'; target.innerHTML = '<span>여기!</span>'; card.appendChild(target);
    const placeTarget = () => { const m = mouthAt(), c = C(); Object.assign(target.style, { left: (m.x - c.left) + 'px', top: (m.y - c.top) + 'px', width: m.rx * 1.3 + 'px', height: m.ry * 1.3 + 'px' }); };
    let nearT = 0;
    const atMouth = (e) => { const m = mouthAt(); return Math.abs(e.clientX - m.x) < m.rx && Math.abs(e.clientY - m.y) < m.ry; };
    grab(q('.bc-cup'), 'cup', `<svg viewBox="0 0 60 70">${CUP_V}</svg>`, (e, d, g) => {
      if (step !== 2) return; const on = atMouth(e); g.classList.toggle('near', on); target.classList.toggle('hot', on);
      if (on && !nearT) nearT = setTimeout(() => { nearT = 0; if (alive && step === 2) { const c = C(), m = mouthAt(); rinse(g, m.x - c.left, m.y - c.top); } }, 450);
      if (!on && nearT) { clearTimeout(nearT); nearT = 0; }
    }, (e, moved, g) => {
      clearTimeout(nearT); nearT = 0; target.classList.remove('hot');
      if (g.classList.contains('drink')) return 'keep';
      if (step !== 2) return;
      if (atMouth(e)) { const c = C(), m = mouthAt(); rinse(g, m.x - c.left, m.y - c.top); return 'keep'; }
      say(moved < 12 ? '물컵을 꾹 잡고 내 입까지 가져다줘!' : '조금만 더 위로! 입까지 가져다줘~', '(입을 가리켜요)');
    });
    const rinse = (g, x, y) => {
      if (step !== 2 || card.classList.contains('rinse')) return; step = 2.5;
      card.classList.add('rinse'); target.classList.remove('hot'); g.classList.add('drink'); g.classList.remove('near'); Object.assign(g.style, { left: (x + 8) + 'px', top: (y + 10) + 'px' });
      q('.bc-hint').textContent = '오글오글오글… 퉤!'; draw('chew'); Snd.gargle(); say('꿀꺽… 오글오글오글~', '(오글오글오글~)');
      setTimeout(() => { if (!alive) return; g.remove(); draw('sip'); Snd.spit(); const c = C(); for (let i = 0; i < 9; i++) { const d = document.createElement('i'); d.className = 'bc-drop'; Object.assign(d.style, { left: c.width / 2 + 'px', top: c.height * .55 + 'px' }); d.style.setProperty('--dx', R(-70, 70) + 'px'); d.style.setProperty('--dy', R(70, 150) + 'px'); card.appendChild(d); setTimeout(() => d.remove(), 800); } }, 1500);
      setTimeout(() => {
        if (!alive) return; go(3); draw('chomp'); card.classList.add('shine'); teeth.forEach(t => { t.querySelector('.bfo').setAttribute('opacity', 0); t.classList.remove('next'); }); q('.bc-hint').textContent = '이가 반짝반짝해졌어요!';
        S.brushDue = 0; addNeed('clean', 6); addNeed('mood', 4); save(); renderNeeds(); renderCare(); Snd.chime(); sparks(card, 16, C().width / 2, C().height * .55); say('봐 봐, 이~ 반짝반짝!', '(이~ 하고 웃어요)');
        setTimeout(() => close(true), 2200);
      }, 2300);
    };
    // 손가락이 칫솔 솔이 된다: 카드 어디를 눌러도 칫솔이 따라온다
    card.addEventListener('pointerdown', (e) => {
      if (step !== 1 || e.target.closest('button')) return; e.preventDefault(); try { card.setPointerCapture(e.pointerId); } catch (x) {}
      held = true; const c = C(); lx = e.clientX - c.left; ly = e.clientY - c.top; setBrush(lx, ly); poked();
    });
    card.addEventListener('pointermove', (e) => {
      if (!held || step !== 1) return; const c = C(), x = e.clientX - c.left, y = e.clientY - c.top, d = Math.hypot(x - lx, y - ly); lx = x; ly = y; setBrush(x, y);
      if (d < .5) return; let hit = false;
      teeth.forEach((t, i) => {
        if (clean[i] >= 1) return; const r = t.querySelector('.tb').getBoundingClientRect(), px = Math.max(r.width * .3, 8);
        if (e.clientX < r.left - px || e.clientX > r.right + px || e.clientY < r.top - px * .8 || e.clientY > r.bottom + px * .8) return;
        hit = true; clean[i] = Math.min(1, clean[i] + d / (r.width * 4.2)); paint(i);
        if (clean[i] >= 1) { Snd.heart(); t.classList.add('ok'); setTimeout(() => t.classList.remove('ok'), 600); if (left() >= 0) next(); }
      });
      if (hit) { const now = Date.now(); if (now - sndT > 120) { sndT = now; Snd.brush(); const f = document.createElement('i'); f.className = 'bc-foam'; Object.assign(f.style, { left: (x + R(-18, 18)) + 'px', top: (y + R(-10, 10)) + 'px' }); card.appendChild(f); setTimeout(() => f.remove(), 900); } }
      if (!saidHalf && clean.slice(0, TOP).every(v => v >= 1)) { saidHalf = true; say('윗니 끝! 간질간질해~', '(간질간질해서 웃어요)'); }
      if (left() < 0) { held = false; step = 1.5; Snd.combo(); setTimeout(() => { if (alive) go(2); }, 700); }
    });
    const up = () => { held = false; }; card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    draw('happy'); layout(); go(0); setBrush(C().width * .12, C().height * .8); teeth.forEach((t, i) => paint(i));
    say('이 닦자! 나 준비됐어.', '(이 닦을 준비를 해요)');
  }
  function walkPrep() {
    if (S.stage < 3) return false;
    const mo = new Date().getMonth() + 1, cold = S.weather === 'snow' || mo === 12 || mo <= 2;
    const W0 = S.wear || {}, need = S.weather === 'rain' && W0.hand !== 'umbrella' ? 'umbrella' : cold && W0.neck !== 'scarf' ? 'scarf' : null;
    if (!need) { S.walkBare = null; return false; }
    const I = ITEMS[need], own = S.items.includes(need), talk = level() === 'talk';
    comeSay(() => speak('home', need === 'umbrella' ? (talk ? '밖에 비 와! 우산 챙겨 줄래?' : '(창밖 비를 가리켜요)') : (talk ? '밖이 추워! 목도리 해 줄래?' : '(오들오들…)')));
    const c = document.createElement('div'); c.className = 'prepcard';
    c.innerHTML = `<b>${need === 'umbrella' ? '비가 와요' : '밖이 추워요'}</b><span>${own ? `${I.name}${Prob.jo(I.name, '을').slice(I.name.length)} 챙겨 줄까요?` : `${I.name}${Prob.jo(I.name, '이').slice(I.name.length)} 없어요. 상점에서 살 수 있어요`}</span><div>${own ? `<button class="btn primary" data-p="wear">${need === 'umbrella' ? '우산 씌워 주기' : '목도리 해 주기'}</button>` : '<button class="btn primary" data-p="shop">상점 가기</button>'}<button class="btn" data-p="go">그냥 가기</button></div>`;
    $('room').appendChild(c);
    c.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
      Snd.tap(); c.remove(); const k = b.dataset.p;
      if (k === 'wear') { initWear(); S.wear[I.slot] = need; S.walkBare = null; save(); react('happy', 'hop'); speak('home', talk ? (need === 'umbrella' ? '고마워! 이제 비 와도 괜찮아!' : '목도리 따뜻하다! 고마워!') : '(헤헤)'); setTimeout(openWalk, 1100); }
      else if (k === 'shop') { wdFromEdit = false; openWardrobe('shop'); }
      else { S.walkBare = need; save(); openWalk(); }
    });
    return true;
  }
  function sleepSpot() {
    const wk = $('walker'); wk.querySelectorAll('.bedquilt').forEach(e => e.remove()); setTimeout(dreamTick, 900);
    if (sleeping && S.stage >= 3 && !S.napEnd && S.sleepHint !== (S.sleepAt || 1)) { S.sleepHint = S.sleepAt || 1; setTimeout(() => toast(`기운이 다 차면 일어나요 (약 <b>${sleepEta()}분</b>). 불을 끄고 이불을 덮어 주면 더 빨리 차요`, 4200), 2600); }
    if (!sleeping || S.stage <= 2) { wk.classList.remove('inbed'); if (!sleeping) S.covered = false; return; }
    if ((S.roomId || 'main') !== 'main') { wk.style.left = '34%'; wk.style.bottom = ''; return; }
    const bb = roomBox(200, 380, 364, 505), rh = $('room').getBoundingClientRect().height; // 쿠션 침대 가운데, 매트리스 위
    wk.classList.add('fast', 'inbed'); wk.style.left = bb.cx + '%'; wk.style.bottom = (rh - bb.top - bb.height * .62) + 'px'; setTimeout(() => wk.classList.remove('fast'), 700);
    const q = document.createElement('div'); q.className = 'bedquilt' + (S.covered ? ' on' : '') + (pxp() ? ' px' : ''); q.innerHTML = quiltH().replace('<svg ', '<svg preserveAspectRatio="none" '); wk.appendChild(q);
    if (S.covered) { fitQuilt(q); setTimeout(() => fitQuilt(q), 760); return; }
    let drag = null;
    q.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; q.classList.add('held'); try { q.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); e.stopPropagation(); });
    q.addEventListener('pointermove', (e) => { if (drag) q.style.transform = `translate(${e.clientX - drag.x}px,${e.clientY - drag.y}px)`; });
    const up = (e) => { if (!drag) return; const p = $('pet').getBoundingClientRect(), r = q.getBoundingClientRect(); drag = null; q.classList.remove('held'); q.style.transform = '';
      if (Math.abs((r.left + r.width / 2) - (p.left + p.width / 2)) < p.width * .55 && Math.abs((r.top + r.height / 2) - (p.top + p.height * .6)) < p.height * .6) {
        S.covered = true; save(); q.classList.add('on'); fitQuilt(q); Snd.heart(); speak('home', '(이불을 덮어 주니 포근하게 잠들어요… 새근새근)', { silent: true }); petFx('warm', $('pet'));
        if (S.sick) { S.sick.lv--; checkWell(); }
      } };
    q.addEventListener('pointerup', up); q.addEventListener('pointercancel', up);
  }
  // 덮은 이불: 친구 몸 아래쪽 40%만 덮어서 자는 얼굴이 보이게
  // 덮은 이불: 얼굴(눈·입) 바로 아래부터 침대 매트리스까지 덮는다. 날개·무지개 같은 장식 크기와 상관없이 얼굴이 보인다
  function fitQuilt(q) {
    if (!q || !q.isConnected) return; const w = $('walker').getBoundingClientRect(), fe = $('pet').querySelector('.face');
    const f = fe && fe.getBoundingClientRect(); if (!f || !f.width) return;
    const top = f.bottom + f.height * .1, cx = f.left + f.width / 2, qw = f.width * 2.5, bot = w.bottom + w.height * .04;
    Object.assign(q.style, { left: (cx - qw / 2 - w.left) + 'px', width: qw + 'px', top: (top - w.top) + 'px', bottom: 'auto', height: Math.max(20, bot - top) + 'px' });
  }
  function poked() { lastTouch = Date.now(); clearTimeout(idleT); idleT = setTimeout(idleTalk, 16000); }
  // 친구가 먼저 앞으로 다가와서 말을 건다
  function comeSay(fn) {
    if (hiding) return;
    if (S.stage < 3 || sleeping || sulking || toyOn || editing) return fn();
    const ok = goTo(48, () => { drawPet('wide'); setTimeout(fn, 250); }, true); if (ok === false) fn();
  }
  // 어제 함께한 일 떠올리기
  function memLine() {
    const y = (S.ylog || []).filter(e => ['cook', 'walk', 'wear', 'read', 'harvest', 'photo', 'party'].includes(e.e)); if (!y.length) return '';
    const e = y[(S.days * 7 + new Date().getHours()) % y.length];
    if (e.e === 'cook' && FOODS[e.id]) return `어제 같이 만든 ${FOODS[e.id].name}, 정말 맛있었어!`;
    if (e.e === 'walk' && PLACES[e.id]) return `어제 ${PLACES[e.id].name}에 간 거 자꾸 생각나. 재밌었지?`;
    if (e.e === 'wear' && ITEMS[e.id]) return `어제 입은 ${ITEMS[e.id].name}, 오늘도 입고 싶다~`;
    if (e.e === 'read') return '어제 같이 읽은 책 이야기, 아직도 기억나!';
    if (e.e === 'harvest' && ING_NAME[e.id]) return `어제 텃밭에서 ${ING_NAME[e.id]} 거둔 거 신났지?`;
    if (e.e === 'photo') return '어제 찍은 사진 또 보고 싶어. 옷장 앨범에 있어!';
    if (e.e === 'party') return '어제 생일 파티 정말 고마웠어. 평생 기억할 거야!';
    return '';
  }
  // 하루 한 번: 너 주려고 찾았다며 작은 선물 상자를 가져온다
  function petGift() {
    comeSay(() => {
      S.giftDay = S.day; save();
      const room = $('room'), r = room.getBoundingClientRect(), pr = $('pet').getBoundingClientRect();
      const g = document.createElement('button'); g.className = 'petgift'; g.setAttribute('aria-label', '선물 상자');
      g.innerHTML = PX ? psvg('gift', 40, 40) : '<svg viewBox="0 0 40 40"><rect x="7" y="16" width="26" height="18" rx="3" fill="#FFC7D9" stroke="#E5679A" stroke-width="2"/><rect x="5" y="11" width="30" height="7" rx="2" fill="#F7A0C1" stroke="#E5679A" stroke-width="2"/><path d="M20 11v23" stroke="#FFD36E" stroke-width="4"/><path d="M20 11 C14 2 8 6 12 10 M20 11 C26 2 32 6 28 10" fill="none" stroke="#FFD36E" stroke-width="2.6" stroke-linecap="round"/></svg>';
      Object.assign(g.style, { left: (pr.left - r.left + pr.width * .78) + 'px', top: (pr.top - r.top + pr.height * .55) + 'px' });
      room.appendChild(g); react('happy', 'hop'); speak('home', callYou(.4) + pick(['짜잔! 너 주려고 찾았어. 열어 봐!', '선물이야! 몰래 숨겨 뒀던 거야.', '이거 받아! 우리 우정 선물!']));
      g.onclick = (e) => { e.stopPropagation(); Snd.combo(); const n = 2 + (S.flv >= 6 ? 1 : 0); S.candy += n; S.log.push({ e: 'gift' }); save(); hud(); sparks(room, 10); toast(`선물 상자에서 <b>별사탕 ${n}개</b>가 나왔어요!`); speak('home', '헤헤, 마음에 들어? 또 찾아 올게!'); g.remove(); };
      setTimeout(() => g.isConnected && g.remove(), 30000);
    });
  }
  function idleTalk() {
    if (hiding || document.querySelector('.mecard,.hscard')) { idleT = setTimeout(idleTalk, 22000); return; }
    if ($('scr-home').classList.contains('on') && !document.querySelector('.overlay.on')) {
      const ln = lowNeed(), w = S.wishes.find(x => !x.done);
      if (S.stage <= 2 && S.wishes.some(w => !w.done && w.t === 'care' && w.id === 'pet') && Math.random() < .55) { speak('home', pick(['(저를 쓰다듬어 주세요…)', '(알이 손길을 기다리는 것 같아요. 살살 문질러 주세요)', '(쓰담쓰담 해 줄래요?)']), { silent: true }); petFx('heart', $('pet')); }
      else if (S.stage <= 2 && S.temp != null && S.temp < 30) speak('home', pick(['(알이 바들바들 떨어요… 추운가 봐요)', '(알이 오들오들… 담요가 필요해 보여요)']), { silent: true });
      else if (S.stage <= 2 && S.temp != null && S.temp > 70) speak('home', pick(['(알이 땀을 뻘뻘… 너무 더운가 봐요)', '(알이 뜨끈뜨끈해요. 시원한 바람이 필요해 보여요)']), { silent: true });
      else if (sulking) speak('home', L3('sulk'), { silent: true });
      else if (S.sick && !sleeping && S.stage >= 3 && Math.random() < .6) { Snd.sneeze && Snd.sneeze(); speak('home', pick(['에취! 콜록콜록…', '훌쩍… 콧물이 나와.', '으슬으슬 추워… 콜록.'].concat(noMed() ? ['머리가 뜨거워… 약 먹고 싶어.', '아파서 잠도 안 와… 약 주세요.'] : ['약 먹었으니까… 푹 자고 싶어.']))); }
      else if (S.brushDue && !sleeping && S.stage >= 3 && Date.now() - S.brushDue > 60000 && Math.random() < .5) comeSay(() => speak('home', level() === 'talk' ? pick(['이 닦아 줘! 입에 간식이 남았어.', '치카치카 할 시간이야!']) : '(입을 아~ 벌려요)'));
      else if (askNameReady()) askName();
      else if (S.dream && !S.dream.told && !sleeping && !sulking && level() === 'talk' && Date.now() - (S.dream.at || 0) > 30000) tellDream();
      else if (S.stage >= 4 && !S.trickHint && !sleeping && !sulking) trickHint();
      else if (!sleeping && level() === 'talk' && isNight() && S.light !== false && S.needs.energy < 45 && Math.random() < .5) speak('home', pick(['하암… 졸린데 불 좀 꺼 줄래?', '눈이 부셔서 잠이 안 와… 불 꺼 줄래?']));
      else if (!sleeping && level() === 'talk' && !isNight() && S.light === false && Math.random() < .6) speak('home', pick(['아침이야! 불 켜 줄래?', '깜깜해서 아무것도 안 보여~ 불 켜 줘!']));
      else if (sleeping) sleepTalk();
      else if (ln && level() === 'talk') comeSay(() => { react('sad'); speak('home', line(ln)); });
      else if (level() === 'talk' && S.flv >= 3 && S.giftDay !== S.day && Math.random() < .25) petGift();
      else if (canHide() && Math.random() < (S.pers === 'play' ? .3 : .14)) hideAsk();
      else if (level() === 'talk' && S.pers && Math.random() < .3) persAct();
      else if (level() !== 'egg' && S.needs.mood >= 75 && !lowNeed() && Math.random() < .18) humming();
      else if (w && level() === 'talk' && Math.random() < .5) comeSay(() => { react('happy', 'hop'); speak('home', wishSay(w)); });
      else if (level() === 'talk' && memLine() && Math.random() < .35) comeSay(() => speak('home', memLine()));
      else if (level() === 'talk' && S.trait && Math.random() < .3) speak('home', pick(TRAIT_LINES[S.trait]));
      else if (level() === 'talk' && S.read && Object.keys(S.read).length && Math.random() < .3) speak('home', BOOKS[pick(Object.keys(S.read))].mem);
      else speak('home', level() === 'talk' && Math.random() < .4 ? line('happy') : line('idle'));
    }
    idleT = setTimeout(idleTalk, 22000);
  }
  // =====================================================================
  // 애착: 부위별 터치 · 재주 · 꿈 · 추억 앨범과 기념일 · 내 이름 · 숨바꼭질 · 성격
  // =====================================================================
  const mkEl = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const dstr = () => { const d = new Date(); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  // ---------- 내 이름: 우정이 깊어지면 친구가 물어본다 (이 기기에만 저장) ----------
  const you = () => (S.me ? S.me + (/[가-힣]$/.test(S.me) ? (bat(S.me) ? '아' : '야') : '') : '');
  const callYou = (p = .5) => (S.me && level() === 'talk' && Math.random() < p ? you() + '! ' : '');
  const ME_LV = 4;
  const askNameReady = () => level() === 'talk' && S.flv >= ME_LV && !S.me && !S.meNo && S.meAsk !== S.day && !sleeping && !sulking && !hiding && !toyOn && !editing;
  function askName() {
    S.meAsk = S.day; save();
    comeSay(() => {
      react('happy', 'squish');
      speak('home', pick(['있잖아… 우리 이렇게 친해졌는데, 나 아직 네 이름을 몰라. 알려 줄래?', '너는 이름이 뭐야? 나도 네 이름 불러 보고 싶어!']));
      document.querySelectorAll('.mecard').forEach(e => e.remove());
      const c = mkEl('div', 'prepcard mecard', `<b>${NM()}가 물어봐요: "너는 이름이 뭐야?"</b><span>친구가 부를 이름을 써 주세요 (8글자까지)<br><small>이 기기에만 저장돼요</small></span><input class="me-input" type="text" maxlength="8" autocomplete="off" enterkeyhint="done" aria-label="내 이름"><div><button class="btn primary" data-m="ok" disabled>알려 주기</button><button class="btn" data-m="later">나중에</button></div>`);
      setTimeout(() => { if (!c.isConnected) return; c.classList.add('show'); $('bubble').classList.add('hide'); }, 2400); $('room').appendChild(c);
      const inp = c.querySelector('input'), ok = c.querySelector('[data-m="ok"]');
      inp.addEventListener('input', () => { ok.disabled = !okName(cleanName(inp.value)); });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (!ok.disabled) ok.click(); } });
      ok.onclick = () => { const v = cleanName(inp.value); if (!okName(v)) return; c.remove(); setMe(v, true); };
      c.querySelector('[data-m="later"]').onclick = () => { Snd.tap(); c.remove(); drawPet('sad'); speak('home', '알았어! 다음에 꼭 알려 줘.'); };
      setTimeout(() => { if (c.isConnected && document.activeElement !== inp) c.remove(); }, 45000);
    });
  }
  function setMe(v, fromAsk) {
    const first = !S.me; S.me = v; S.meNo = false; if (first) S.log.push({ e: 'name' }); save();
    Snd.combo(); react('happy', 'hop'); heartAtPet(); setTimeout(heartAtPet, 300);
    if (level() === 'talk') speak('home', fromAsk ? `${v}! 예쁜 이름이다. 이제 '${you()}' 하고 부를게!` : `알았어! 이제 '${you()}' 하고 부를게!`);
    if (fromAsk && first) addFriend(3);
  }
  // ---------- 추억 앨범: '처음' 순간과 기념일 ----------
  const FIRST_T = { hatch: '알에서 나온 날', word: '처음 말한 날', talk: '처음 이야기한 날', walk: '첫 산책', cook: '처음 만든 간식', bath: '첫 목욕', badge: '첫 배지', party: '첫 생일 파티', makeup: '처음 화해한 날', gift: '첫 선물 받은 날', read: '처음 같이 읽은 책', photo: '첫 사진', trick: '첫 재주', name: '내 이름을 알려 준 날', hide: '첫 숨바꼭질', grow10: '다 자란 날' };
  const FIRST_IC = { hatch: '✦', word: '“', talk: '♪', walk: '✿', cook: '★', bath: '◌', badge: '✪', party: '♛', makeup: '♥', gift: '✉', read: '❦', photo: '◎', trick: '☆', name: '♡', hide: '?', grow10: '♛' };
  const firstTitle = (k) => (/^d\d+$/.test(k) ? `함께한 ${k.slice(1)}일` : FIRST_T[k] || k);
  function firstOf(e) {
    if (e.e === 'grow') return { 3: 'hatch', 4: 'word', 5: 'talk', 10: 'grow10' }[e.stage];
    if (e.e === 'care') return e.id === 'bath' ? 'bath' : null;
    return ['walk', 'cook', 'badge', 'party', 'makeup', 'gift', 'read', 'photo', 'trick', 'name', 'hide'].includes(e.e) ? e.e : null;
  }
  function noteFirsts() {
    if (!S.log || !S.kind) return; S.firsts = S.firsts || [];
    const have = new Set(S.firsts.map(f => f.k));
    S.log.forEach(e => {
      const k = firstOf(e); if (!k || have.has(k)) return; have.add(k);
      S.firsts.push({ k, d: dstr(), st: S.stage });
      setTimeout(() => toast(`추억 앨범에 '<b>${firstTitle(k)}</b>' 순간이 남았어요`), 2600);
    });
  }
  function backfillFirsts() {
    if (S.fb) return; S.fb = 1; S.firsts = S.firsts || [];
    const add = (k) => { if (!S.firsts.some(f => f.k === k)) S.firsts.push({ k, d: null }); };
    if (S.stage >= 3) add('hatch'); if (S.stage >= 4) add('word'); if (S.stage >= 5) add('talk'); if (S.stage >= 10) add('grow10');
    if ((S.album || []).length) add('photo'); if (Object.keys(S.read || {}).length) add('read'); if (Object.values(S.badges || {}).some(t => t > 0)) add('badge');
  }
  const ANNIV = [10, 30, 50, 100, 150, 200, 300, 365, 500, 730, 1000];
  function togetherDays() {
    if (!S.born) return S.days || 1;
    const a = new Date(S.born); a.setHours(0, 0, 0, 0); const b = new Date(); b.setHours(0, 0, 0, 0);
    return Math.round((b - a) / 86400000) + 1;
  }
  function checkAnniv() {
    if (!S.born) S.born = Date.now() - Math.max(0, (S.days || 1) - 1) * 86400000;
    S.anniv = S.anniv || []; const n = togetherDays(), due = ANNIV.filter(m => n >= m && !S.anniv.includes(m));
    if (!due.length) return 0;
    due.forEach(m => S.anniv.push(m)); const m = due[due.length - 1];
    S.firsts = S.firsts || []; S.firsts.push({ k: 'd' + m, d: dstr(), st: S.stage }); save(); return m;
  }
  function celebrateAnniv(m) {
    if (!$('scr-home').classList.contains('on') || document.querySelector('.overlay.on')) { setTimeout(() => celebrateAnniv(m), 4000); return; }
    Snd.level(); sparks($('room'), 18); heartAtPet(); setTimeout(heartAtPet, 350); addFriend(5);
    toast(`${NM()}${Prob.jo(NM(), '와').slice(NM().length)} 함께한 지 <b>${m}일</b>이 됐어요! <b>우정 +5</b>`, 3600);
    if (S.stage >= 3) { rainbowUnder(); react('happy', 'hop'); }
    speak('home', level() === 'talk' ? `${callYou(1)}우리 함께한 지 ${m}일이야! ${pick(['늘 같이 있어 줘서 고마워.', '앞으로도 계속 같이 있자!', '너랑 함께라서 매일 행복해.'])}` : S.stage <= 2 ? '(함께한 날을 축하하듯 알이 반짝반짝 빛나요)' : '(함께한 날을 축하하며 폴짝폴짝!)');
  }
  // ---------- 성격: 어떻게 키웠는지에 따라 ----------
  const PERS = {
    eat: { n: '먹보', d: '맛있는 걸 많이 먹어서', act: '먹이기·간식', w: .8 },
    play: { n: '장난꾸러기', d: '같이 많이 놀아서', act: '놀이·재주·숨바꼭질', w: 1.2 },
    cuddle: { n: '애교쟁이', d: '많이 쓰다듬고 만져 줘서', act: '쓰다듬기·터치', w: .45 },
    sleep: { n: '잠꾸러기', d: '푹 재워 줘서', act: '재우기', w: 1.6 },
    walk: { n: '모험가', d: '산책을 많이 다녀서', act: '산책', w: 1.4 },
    book: { n: '책벌레', d: '책을 많이 읽어 줘서', act: '책 읽기', w: 1.6 }
  };
  function pcOf(e) {
    if (e.e === 'care') return { play: 'play', pet: 'cuddle', nap: 'sleep' }[e.id] || null;
    return { feed: 'eat', cook: 'eat', walk: 'walk', read: 'book', trick: 'play', hide: 'play', touch: 'cuddle', sleep: 'sleep' }[e.e] || null;
  }
  function pcAdd(log) { S.pc = S.pc || {}; (log || []).forEach(e => { const k = pcOf(e); if (k) S.pc[k] = (S.pc[k] || 0) + 1; }); }
  function pcNow() { const c = Object.assign({}, S.pc || {}); (S.log || []).forEach(e => { const k = pcOf(e); if (k) c[k] = (c[k] || 0) + 1; }); return c; }
  function updatePers() {
    if (S.stage < 5) return; const c = pcNow(), tot = Object.values(c).reduce((a, b) => a + b, 0); if (tot < 12) return;
    const sc = (k) => (c[k] || 0) * PERS[k].w, top = Object.keys(PERS).sort((a, b) => sc(b) - sc(a))[0];
    if (top === S.pers || (S.pers && sc(top) < sc(S.pers) * 1.2)) return;
    const old = S.pers; S.pers = top; save();
    setTimeout(() => toast(old ? `요즘 ${NM()}의 성격이 바뀌었어요: <b>${PERS[top].n}</b>` : `${NM()}에게 성격이 생겼어요: <b>${PERS[top].n}</b> (${PERS[top].d})`, 3400), 3000);
  }
  const PERS_LINES = {
    eat: ['배에서 꼬르륵… 간식 생각만 나!', '오늘 간식은 뭐야? 냠냠 기대돼!', '킁킁, 어디서 맛있는 냄새 안 나?', '먹는 게 세상에서 제일 좋아!'],
    play: ['심심해~ 우리 놀자! 숨바꼭질 어때?', '히히, 장난치고 싶다!', '공 던지기 하자! 내가 다 잡을 거야.', '재주 하나 더 가르쳐 줘!'],
    cuddle: ['안아 줘! 쓰담쓰담도!', '너 옆에 있으면 제일 좋아~', '볼 만져 줘! 말랑말랑해.', '오늘도 너 좋아해!'],
    sleep: ['하암… 조금만 누워 있고 싶다…', '이불 속이 제일 포근해…', '꿈나라 가고 싶어~ 하암', '폭신한 베개 생각나…'],
    walk: ['밖에 나가고 싶어! 오늘은 어디 갈까?', '새로운 곳 탐험하고 싶어!', '창밖이 궁금해! 저기 뭐가 있을까?', '산책 가면 신나는 일이 생길 것 같아!'],
    book: ['책 읽어 줘! 그림책 좋아.', '책 속 이야기 생각하고 있었어.', '다락방 책장에 새 책 없나?', '나 글자 읽는 거 연습했어!']
  };
  function persAct() {
    const p = S.pers, ln = () => lineFrom(PERS_LINES[p], 'pers');
    if (p === 'eat') comeSay(() => { drawPet('chew'); speak('home', ln()); });
    else if (p === 'play') { react('happy', 'hop'); speak('home', ln()); }
    else if (p === 'cuddle') comeSay(() => { react('happy', 'squish'); heartAtPet(); speak('home', ln()); });
    else if (p === 'sleep') { drawPet('sleepy'); speak('home', ln()); }
    else if (p === 'walk' && (S.roomId || 'main') === 'main') { if (goTo(roomBox(550, 64, 800, 286).cx, () => { drawPet('wide'); speak('home', ln()); }) === false) speak('home', ln()); }
    else if (p === 'book' && (S.roomId || 'main') === 'main') { if (goTo(roomBox(210, 136, 445, 222).cx, () => { drawPet('smug'); speak('home', ln()); }) === false) speak('home', ln()); }
    else speak('home', ln());
  }
  // ---------- 부위별 터치 반응 ----------
  const TOUCH = {
    cheek: { mood: 'full', cls: 't-cheek', snd: 'boing', pop: '뽀잉', talk: ['볼 말랑말랑하지? 헤헤', '뽀잉~ 볼이 쭉 늘어났다!', '내 볼은 찹쌀떡이야!'], baby: '(볼이 말랑~ 늘어났어요)' },
    ear: { mood: 'happy', cls: 't-ear', snd: 'flap', pop: '파닥', talk: ['귀 간지러워! 파닥파닥!', '내 귀 보들보들하지?', '귀 만져 주면 기분 좋아~'], baby: '(귀를 파닥파닥!)' },
    head: { mood: 'smug', cls: 't-pat', snd: 'heart', pop: '쓰담', talk: ['머리 쓰담쓰담 좋아~', '헤헤, 칭찬받는 것 같아!', '더 해 줘! 기분 좋아.'], baby: '(눈을 지그시 감고 좋아해요)' },
    nose: { mood: 'wide', cls: 't-boop', snd: 'boop', pop: '톡!', talk: ['앗, 코 톡! 깜짝이야~', '코가 간질간질해!', '코 누르면 뿅 소리 나지?'], baby: '(코를 톡! 눈이 동그래졌어요)' },
    belly: { mood: 'tickle', cls: 't-tickle', snd: 'giggle', pop: '까르르', talk: ['까르르! 배 간지러워!', '히히히, 거기는 간지럼 타!', '으하하, 그만그만!'], baby: '(까르르 몸을 배배 꼬아요)' },
    hand: { mood: 'happy', cls: 't-hand', snd: 'heart', pop: '꼭!', talk: ['손 꼭! 우리 손잡았다!', '네 손 따뜻하다~', '손잡으니까 든든해!'], baby: '(작은 손으로 손가락을 꼭 잡아요)' },
    foot: { mood: 'tickle', cls: 't-tickle', snd: 'giggle', pop: '간질', talk: ['발바닥은 안 돼~ 까르르!', '히힛, 발가락 간지러워!'], baby: '(발을 꼼지락꼼지락)' },
    wing: { mood: 'happy', cls: 't-wing', snd: 'flap', pop: '파닥', talk: ['날개 파닥파닥! 날아 볼까?', '날개 만지면 간질간질해!'], baby: '(날개를 파닥파닥!)' },
    side: { mood: 'tickle', cls: 't-tickle', snd: 'giggle', pop: '까르르', talk: ['옆구리는 간지러워! 까르르!', '히히, 거기 만지면 웃음이 나!'], baby: '(간지러워서 까르르)' }
  };
  const TCLS = ['t-cheek', 't-ear', 't-pat', 't-boop', 't-tickle', 't-hand', 't-wing', 'tr-jump', 'tr-spin', 'tr-bow', 'tr-paw', 'tr-oops'];
  // 누른 곳을 친구 그림 좌표로 바꿔서 어느 부위인지 알아낸다
  function zoneOf(cx, cy) {
    const svg = $('pet').querySelector('svg'); if (!svg) return 'head';
    const r = svg.getBoundingClientRect(), k = Math.min(r.width / 160, r.height / 156); if (!k) return 'head';
    const vx = (cx - (r.left + (r.width - 160 * k) / 2)) / k - 80, vy = (cy - (r.top + (r.height - 156 * k) / 2)) / k - 92;
    const F = Art.frame(S.kind, S.stage), lx = Math.abs(vx / F.s), ly = (vy - F.ty) / F.s;
    if (S.kind !== 'cloud') {
      if (S.kind === 'puppy' ? lx >= 22 && ly > -24 && ly < 14 : S.kind === 'dragon' ? lx >= 20 && ly > -20 && ly < 6 : ly < -20) return 'ear';
      if (ly < 18) { if (lx < 6 && ly > 3 && ly < 12) return 'nose'; if (lx >= 8 && ly >= 2) return 'cheek'; return 'head'; }
      if (ly > 35) return 'foot';
      return lx >= 9 && ly < 33 ? 'hand' : 'belly';
    }
    const fy = ly - 4; // 구름 얼굴은 4만큼 아래
    if (lx > 28) return S.stage >= 5 ? 'wing' : 'side';
    if (fy < -9) return 'head';
    if (lx < 6 && fy > 0 && fy < 13) return 'nose';
    if (lx >= 9 && fy >= 2 && fy <= 17) return 'cheek';
    if (fy > 15) return 'belly';
    return 'head';
  }
  function tpop(x, y, txt, cls = '') {
    const room = $('room'), r = room.getBoundingClientRect(), e = mkEl('span', 'tpop ' + cls, txt);
    Object.assign(e.style, { left: (x - r.left) + 'px', top: (y - r.top) + 'px' }); room.appendChild(e); setTimeout(() => e.remove(), 1100);
  }
  function handPop(x, y) {
    const room = $('room'), r = room.getBoundingClientRect(), e = mkEl('span', 'thand', Art.icon('hand'));
    Object.assign(e.style, { left: (x - r.left) + 'px', top: (y - r.top) + 'px' }); room.appendChild(e); setTimeout(() => e.remove(), 1300);
  }
  function petAnim(cls, ms = 1400, mood) {
    const p = $('pet'); if (mood) drawPet(mood);
    p.classList.remove('hop', 'shake', 'squish', 'wobble', ...TCLS); void p.offsetWidth; p.classList.add(cls);
    clearTimeout(moodT); moodT = setTimeout(() => { p.classList.remove(...TCLS); drawPet(); }, ms);
  }
  function touchZone(ev) {
    const z = zoneOf(ev.clientX, ev.clientY), T = TOUCH[z] || TOUCH.head;
    petAnim(T.cls, 1500, T.mood);
    Snd[T.snd] && Snd[T.snd](S.kind); tpop(ev.clientX, ev.clientY - 10, T.pop);
    if (z === 'hand') handPop(ev.clientX, ev.clientY);
    speak('home', level() === 'talk' ? lineFrom(T.talk, 'tz' + z) : T.baby, { noEmo: true, silent: true });
    heartAtPet(); if (S.pokeToday < 10) S.log.push({ e: 'touch', z });
  }
  function humming() {
    Snd.hum && Snd.hum(S.kind); drawPet('smug'); petFx('note', $('pet'));
    speak('home', level() === 'talk' ? pick(['흥얼흥얼~ ♪ 기분 좋아!', '랄라라~ ♪', '룰루~ 오늘 기분 최고야 ♪']) : '(기분이 좋아서 흥얼흥얼~ ♪)', { silent: true });
  }
  // ---------- 재주 가르치기: 손가락 동작으로 ----------
  const TRICK = {
    paw: { n: '손!', how: '친구를 꾹 길게 누르기', cls: 'tr-paw', mood: 'happy', ok: ['손! 여기 있어!', '손 줄게! 꼭 잡아 줘!'] },
    jump: { n: '점프', how: '친구 위에서 위로 휙 쓸어 올리기', cls: 'tr-jump', mood: 'happy', ok: ['점프! 영차!', '하늘까지 뛰어 볼게!'] },
    spin: { n: '빙글빙글', how: '친구 위에 동그라미 그리기', cls: 'tr-spin', mood: 'happy', ok: ['빙글빙글~ 한 바퀴!', '빙그르르! 멋있지?'] },
    bow: { n: '꾸벅 인사', how: '친구 위에서 아래로 휙 쓸어내리기', cls: 'tr-bow', mood: 'smug', ok: ['꾸벅! 안녕하세요~', '공손하게 인사! 꾸벅!'] }
  };
  const TRICK_NEED = 5;
  const trickKnown = (k) => ((S.tricks || {})[k] || 0) >= TRICK_NEED;
  function gestureOf(P) {
    if (!P || !P.length) return null;
    const A = P[0], Z = P[P.length - 1], t = Z[2] - A[2], dx = Z[0] - A[0], dy = Z[1] - A[1];
    let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    if (len < 15 && t >= 650) return 'paw';
    if (t < 800 && len > 50) {
      if (dy < -50 && Math.abs(dx) < -dy * .7 && len < -dy * 1.6) return 'jump';
      if (dy > 50 && Math.abs(dx) < dy * .7 && len < dy * 1.6) return 'bow';
    }
    if (len > 140 && t < 3000) {
      const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; let sw = 0;
      for (let i = 1; i < P.length; i++) { let d = Math.atan2(P[i][1] - cy, P[i][0] - cx) - Math.atan2(P[i - 1][1] - cy, P[i - 1][0] - cx); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; sw += d; }
      if (Math.abs(sw) >= 5.6) return 'spin';
    }
    return null;
  }
  let lastTrick = 0;
  function tryTrick(g) {
    if (S.stage < 4 || sleeping || sulking || hiding || toyOn || editing || Date.now() - madeAt < 2500) return false;
    if (Date.now() - lastTrick < 1400) return true; lastTrick = Date.now(); poked(); doTrick(g); return true;
  }
  function trickShow(k, ms = 1200) { const T = TRICK[k]; petAnim(T.cls, ms, T.mood); if (k === 'paw') { const p = $('pet').getBoundingClientRect(); handPop(p.left + p.width * .62, p.top + p.height * .62); } if (k === 'spin') Snd.pop(); else if (k === 'jump') Snd.boing(); else Snd.heart(); }
  function doTrick(k) {
    S.tricks = S.tricks || {}; const n = S.tricks[k] || 0, T = TRICK[k], talk = level() === 'talk';
    if (n >= TRICK_NEED) { trickShow(k); tpop(...petTop(), T.n); speak('home', talk ? callYou(.3) + lineFrom(T.ok, 'trk' + k) : `(${T.n} 짜잔! 뿌듯한 얼굴이에요)`, { noEmo: true, silent: true }); heartAtPet(); addNeed('mood', 2); renderNeeds(); S.log.push({ e: 'trick', id: k }); save(); return; }
    if (!dayCap('trickp', 16)) { refuse('trick', talk ? '오늘은 재주 연습 많이 했어… 힘들어. 내일 또 하자!' : '(지쳐서 털썩 주저앉아요)', 'sleepy'); return; }
    if (Math.random() < .35 + n * .12) {
      S.tricks[k] = n + 1; trickShow(k); heartAtPet(); addNeed('mood', 2); renderNeeds(); S.log.push({ e: 'trick', id: k });
      if (dayCap('trickf', 3)) addFriend(1);
      if (n + 1 >= TRICK_NEED) {
        setTimeout(() => { Snd.combo(); sparks($('room'), 14); toast(`재주 <b>${T.n}</b>를 다 배웠어요! 이제 언제든 할 수 있어요`, 3200); }, 700);
        addFriend(3); speak('home', talk ? `${T.n} 다 배웠다! ${S.me ? you() + ' 덕분이야!' : '네 덕분이야!'}` : `(${T.n}! 이제 척척 해내요)`, { noEmo: true, silent: true });
      } else { speak('home', talk ? pick(['이렇게? 맞았어?', '해냈다! 칭찬해 줘!', '조금씩 알 것 같아!']) : '(해냈다는 듯 뿌듯해해요)', { noEmo: true, silent: true }); toast(`<b>${T.n}</b> 배우는 중 ${'●'.repeat(n + 1)}${'○'.repeat(TRICK_NEED - n - 1)}`); }
      save(); return;
    }
    // 아직 헷갈려서 엉뚱한 걸 한다
    const other = pick(Object.keys(TRICK).filter(x => x !== k));
    if (Math.random() < .5) { petAnim(TRICK[other].cls, 1200, 'wide'); setTimeout(() => { petFx('q', $('pet')); }, 900); }
    else { petAnim('tr-oops', 1200, 'dizzy'); petFx('q', $('pet')); }
    speak('home', talk ? pick(['어… 이렇게 하는 거 맞아?', '어라? 이게 아닌가?', '헷갈려~ 다시 해 줘!']) : '(고개를 갸웃갸웃)', { noEmo: true, silent: true });
    toast(`<b>${T.n}</b> 배우는 중 ${'●'.repeat(n)}${'○'.repeat(TRICK_NEED - n)} · 다시 해 봐요`); save();
  }
  const petTop = () => { const p = $('pet').getBoundingClientRect(); return [p.left + p.width / 2, p.top + p.height * .12]; };
  function trickHint() {
    S.trickHint = true; save();
    comeSay(() => { react('happy', 'hop'); speak('home', level() === 'talk' ? '나 재주 배우고 싶어! 가르쳐 줄래?' : '(뭔가 배우고 싶은 눈치예요)'); });
    setTimeout(() => toast('친구를 <b>꾹 길게 누르거나</b> 위로 <b>휙 쓸어 올리면</b> 재주를 가르칠 수 있어요. 방법은 수첩에 있어요', 4200), 1600);
  }
  // 이웃이 놀러 오면 배운 재주를 자랑한다
  function showOff(N) {
    const ks = Object.keys(TRICK).filter(trickKnown); if (!ks.length || sleeping || sulking || hiding || S.stage < 4 || Math.random() > .55) return false;
    const k = pick(ks); poked();
    speak('home', level() === 'talk' ? `${N.name}! 내 재주 볼래? ${TRICK[k].n}!` : `(${N.name}에게 재주를 보여 줘요)`, { noEmo: true });
    setTimeout(() => trickShow(k), 700);
    setTimeout(() => { Snd.babble(2, 'bunny'); speak('home', `<b>${N.name}</b>: ${pick(['우와! 정말 대단하다!', '나도 가르쳐 줘!', '최고야! 박수 짝짝짝!'])}`, { silent: true, emo: 'visitor' }); }, 2300);
    return true;
  }
  // ---------- 꿈과 잠꼬대 ----------
  const DREAM_GEN = [
    { k: 'candy', t: '하늘에서 별사탕 비가 내리는' }, { k: 'moon', t: '달님이랑 그네 타는' }, { k: 'bubble', t: '비눗방울 타고 둥둥 떠다니는' }, { k: 'heart', t: '너랑 손잡고 하늘을 나는' }
  ];
  function nbById(id) { return Object.values(NEIGH).find(n => n.id === id); }
  function dreamPool() {
    const L = (S.log || []).concat(S.ylog || []), out = [];
    L.forEach(e => {
      if ((e.e === 'cook' || e.e === 'feed') && FOODS[e.id]) out.push({ k: 'food', id: e.id, t: `우리 둘이 구름 위에서 ${obj(FOODS[e.id].name)} 산더미만큼 만드는`, talk: `음냐… ${FOODS[e.id].name}… 하나만 더…` });
      else if (e.e === 'walk' && PLACES[e.id]) out.push({ k: 'place', id: e.id, t: `${PLACES[e.id].name}에서 너랑 술래잡기하는`, talk: `음냐… ${PLACES[e.id].name}… 또 가자…` });
      else if (e.e === 'help' && nbById(e.id)) { const N = nbById(e.id); out.push({ k: 'nb', id: e.id, t: `${N.name}${Prob.jo(N.name, '와').slice(N.name.length)} 같이 소풍 가는`, talk: `음냐… ${N.name}… 같이 놀자…` }); }
      else if (e.e === 'wear' && ITEMS[e.id]) out.push({ k: 'wear', id: e.id, t: `${ITEMS[e.id].name} 입고 무도회에 가는`, talk: '음냐… 나 예쁘지…' });
      else if (e.e === 'read') out.push({ k: 'book', t: '그림책 속으로 쏙 들어가는', talk: '음냐… 그래서… 어떻게 됐어…' });
      else if (e.e === 'hide') out.push({ k: 'heart', t: '너랑 숨바꼭질하는', talk: '음냐… 나 찾아 봐라… 히히…' });
    });
    return out;
  }
  function dreamIc(d) {
    if (!d) return Art.icon('moon');
    if (d.k === 'food' && FOODS[d.id]) return Scene.food(d.id);
    if (d.k === 'place') return ICON.walk.replace(/#fff/g, '#55C3A3');
    if (d.k === 'nb' && NB_ART[d.id]) return NB_ART[d.id];
    if (d.k === 'wear' && ITEMS[d.id]) return Art.wearIcon(d.id, S.kind);
    if (d.k === 'book') return ICON.book;
    if (d.k === 'heart' && Art.uiHas('heart')) return Art.uiIcon('heart');
    if (d.k === 'heart') return '<svg viewBox="0 0 32 32"><path d="M16 27 C4 19 3 11 8 7.5 C11.5 5 14.5 6.5 16 9.5 C17.5 6.5 20.5 5 24 7.5 C29 11 28 19 16 27Z" fill="#F7A0C1" stroke="#E5679A" stroke-width="2"/></svg>';
    return Art.icon(d.k === 'candy' ? 'candy' : d.k === 'bubble' ? 'bubble' : 'moon');
  }
  function newDream() {
    const P = dreamPool(), d = P.length && Math.random() < .75 ? pick(P) : pick(DREAM_GEN);
    return Object.assign({}, d, { told: false, at: Date.now(), night: isNight() });
  }
  function ensureDream() { if (S.stage >= 3 && (!S.dream || S.dream.told)) { S.dream = newDream(); save(); } }
  function dreamTick() {
    const wk = $('walker'); let b = wk.querySelector('.dreamb');
    const on = $('scr-home').classList.contains('on') && sleeping && S.stage >= 3 && !document.querySelector('.overlay.on');
    if (!on) { if (b) b.remove(); return; }
    ensureDream();
    if (!b) { b = mkEl('div', 'dreamb', '<i class="d1"></i><i class="d2"></i><span class="cl"></span><span class="ic"></span>'); wk.appendChild(b); dreamTick.i = 0; b.querySelector('.ic').innerHTML = dreamIc(S.dream); }
    else {
      dreamTick.i = (dreamTick.i || 0) + 1; const i = dreamTick.i % 3, ic = b.querySelector('.ic');
      b.classList.add('sw'); setTimeout(() => { ic.innerHTML = i ? dreamIc(S.dream) : dreamIc(pick(DREAM_GEN)); b.classList.remove('sw'); }, 420);
    }
    if (dreamTick.i % 2 === 0) Snd.breath && Snd.breath();
  }
  setInterval(dreamTick, 4200);
  function sleepTalk() {
    if (S.stage <= 2) { speak('home', '(새근새근…)', { silent: true, noEmo: true }); return; }
    if (level() !== 'talk') { speak('home', pick(['(쿨쿨… 입을 오물오물)', '(새근새근… 꿈을 꾸나 봐요)']), { silent: true, noEmo: true }); return; }
    ensureDream(); const d = S.dream;
    const t = S.me && Math.random() < .3 ? `음냐… ${you()}… 고마워…` : d && d.talk && Math.random() < .7 ? d.talk : pick(['Zzz… 음냐…', '음냐… 둥실둥실…', '음냐… 별사탕… 냠냠…']);
    speak('home', t, { silent: true, noEmo: true });
  }
  function tellDream() {
    const d = S.dream; d.told = true; save();
    const h = new Date().getHours(), when = d.night && h >= 5 && h < 12 ? '어젯밤에' : '아까 자면서';
    comeSay(() => { react('happy', 'hop'); speak('home', `${callYou(.6)}있잖아, ${when} ${d.t} 꿈 꿨어!`); });
  }
  // ---------- 숨바꼭질 ----------
  let hiding = null;
  const HS_SVG = {
    box: Art.pixelOn ? `<svg viewBox="0 0 100 80" aria-hidden="true"><image href="img/props/box.webp?v=${VERSION.slice(1)}" width="100" height="80"/></svg>` : '<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M8 26 L2 12 L44 12 L50 26Z M92 26 L98 12 L56 12 L50 26Z" fill="#F2CA9C" stroke="#B9875A" stroke-width="3" stroke-linejoin="round"/><path d="M8 26 L92 26 L88 76 L12 76Z" fill="#E7B98A" stroke="#B9875A" stroke-width="3" stroke-linejoin="round"/><path d="M34 46 h32" stroke="#B9875A" stroke-width="3" stroke-linecap="round" opacity=".45"/></svg>',
    get quilt() { return PX ? quiltH() : '<svg viewBox="0 0 160 70" aria-hidden="true"><path d="M6 66 C10 30 40 10 80 12 C120 10 150 30 154 66 Z" fill="#FFC7D9" stroke="#E5679A" stroke-width="3"/><path d="M30 42 q20 -8 40 0 q20 8 40 0 q10 -4 20 0" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="4 5"/><circle cx="48" cy="54" r="3" fill="#fff"/><circle cx="112" cy="54" r="3" fill="#fff"/></svg>'; },
    curtain: () => { if (PX) return psvg('curtain_' + (PIXPROPS['curtain_' + S.kind] ? S.kind : 'cloud'), 60, 200, 1); const [f, k] = Scene.kcol(S.kind).bed; return `<svg viewBox="0 0 60 200" preserveAspectRatio="none" aria-hidden="true"><path d="M8 2 C2 60 14 120 4 196 Q30 188 56 196 C50 130 58 60 52 2Z" fill="${f}" stroke="${k}" stroke-width="2.4" opacity=".97"/><path d="M22 6 C18 70 26 130 20 190 M38 6 C42 70 34 130 40 190" stroke="${k}" stroke-width="1.6" fill="none" opacity=".35"/></svg>`; }
  };
  const canHide = () => !(S.hs && S.hs.no === S.day) && level() === 'talk' && S.stage >= 5 && S.flv >= 2 && !sleeping && !S.sick && !sulking && !toyOn && !editing && !hiding && (S.roomId || 'main') === 'main' && !(S.hs && S.hs.day === S.day && S.hs.n >= 3) && !document.querySelector('.prepcard');
  function hideAsk() {
    S.hs = S.hs && S.hs.day === S.day ? S.hs : { day: S.day, n: 0 }; S.hs.n++; save();
    comeSay(() => {
      react('happy', 'hop'); speak('home', pick(['우리 숨바꼭질 하자! 내가 숨을게. 열까지 세어 줘!', '심심해~ 숨바꼭질 할래? 내가 꼭꼭 숨을게!']));
      const c = mkEl('div', 'prepcard hscard', '<b>숨바꼭질 할까요?</b><span>버튼을 눌러 천천히 열까지 세면 친구가 방 어딘가에 숨어요</span><div><button class="btn primary" data-h="go">좋아! 열 세기</button><button class="btn" data-h="no">다음에</button></div>');
      $('room').appendChild(c); setTimeout(() => { if (!c.isConnected) return; c.classList.add('show'); $('bubble').classList.add('hide'); }, 2200);
      c.querySelector('[data-h="go"]').onclick = () => { Snd.tap(); c.remove(); hideStart(); };
      c.querySelector('[data-h="no"]').onclick = () => { Snd.tap(); c.remove(); drawPet('sad'); speak('home', '힝, 알았어. 다음에 꼭 하자!'); };
      setTimeout(() => c.isConnected && c.remove(), 20000);
    });
  }
  function hideStart() {
    if (hiding) return; const room = $('room'), wk = $('walker');
    hiding = { spots: [], at: null, ready: false, iv: [], to: [], miss: 0 };
    S.hs = S.hs && S.hs.day === S.day ? S.hs : { day: S.day, n: 0 };
    clearTimeout(wanderT); clearTimeout(idleT); objBusy = Date.now() + 600000; $('bubble').classList.add('hide');
    hideCount();
    setTimeout(() => hiding && wk.classList.add('hs-hidden'), 150);
    const W = room.clientWidth;
    const defs = [{ k: 'box', b: roomBox(680, 440, 780, 520) }, { k: 'quilt', b: roomBox(205, 402, 365, 472) }, { k: 'curtain', b: roomBox(572, 60, 628, 478) }];
    defs.forEach(d => {
      const left = Math.max(6, Math.min(W - d.b.width - 6, d.b.left)), sv = HS_SVG[d.k], e = mkEl('button', 'hspot hs-' + d.k, typeof sv === 'function' ? sv() : sv);
      e.setAttribute('aria-label', { box: '상자', quilt: '이불 더미', curtain: '커튼' }[d.k]);
      Object.assign(e.style, { left: left + 'px', top: d.b.top + 'px', width: d.b.width + 'px', height: d.b.height + 'px' });
      e.onclick = (ev) => { ev.stopPropagation(); hideTap(d, e); }; room.appendChild(e);
      Object.assign(d, { el: e, left, cx: (left + d.b.width / 2) / W * 100 });
    });
    hiding.spots = defs; const at = pick(defs); hiding.at = at.k;
    if (at.k === 'box') {
      const w = at.b.width, pk = mkEl('div', 'hs-peek', `<div>${Art.draw(S.kind, S.stage, 'happy', showAcc())}</div>`), h = w * .62;
      Object.assign(pk.style, { left: (at.left + w * .1) + 'px', width: w * .8 + 'px', height: h + 'px', top: (at.b.top + at.b.height * .33 - h) + 'px' }); room.appendChild(pk); hiding.peek = pk;
    }
  }
  // 열까지 세기: 버튼을 한 번 누를 때마다 하나씩, 꾹 누르면 천천히 센다. 너무 빨리 세면 친구가 튀어나와 다시 세라고 하고,
  // 세 번 잇달아 그러면 화가 나서 우정이 줄고 삐져 오늘은 숨바꼭질을 하지 않는다.
  const HS_NUM = ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const HS_LONG = ['하~나', '두~울', '세~엣', '네~엣', '다~섯', '여~섯', '일~곱', '여~덟', '아~홉', '여~얼'];
  const HS_HOLD = 450, HS_GAP = 520, HS_FAST = 3; // 이만큼 눌렀거나 앞 숫자와 이만큼 떨어지면 천천히 센 것, 빠른 숫자가 잇달아 3개면 다시
  function hideCount() {
    let veil = hiding.veil;
    if (!veil) { veil = hiding.veil = mkEl('div', 'hsveil'); $('scr-home').appendChild(veil); }
    veil.className = 'hsveil';
    veil.innerHTML = `<span>눈 감고 천천히 열까지 세어 주세요</span><b class="hs-said">…</b><div class="hs-dots">${'<i></i>'.repeat(10)}</div>
      <button class="hs-count" type="button"><em></em><strong>${HS_NUM[0]}</strong><small>눌러서 세기 · 꾹 누르면 천천히</small></button><button class="btn hs-quit" type="button">그만할래</button>`;
    const btn = veil.querySelector('.hs-count'), said = veil.querySelector('.hs-said'), dots = veil.querySelectorAll('.hs-dots i');
    let n = 0, down = 0, last = 0, fast = 0, longT = 0;
    const press = () => { if (down || n >= 10) return; down = Date.now(); btn.classList.add('on'); Snd.tap(); longT = setTimeout(() => { said.textContent = HS_LONG[n]; btn.classList.add('long'); }, HS_HOLD); };
    const cancel = () => { down = 0; clearTimeout(longT); btn.classList.remove('on', 'long'); };
    const release = () => {
      if (!down || !hiding) return; const now = Date.now(), held = now - down; cancel(); poked();
      fast = last && held < HS_HOLD && now - last < HS_GAP ? fast + 1 : 0; // 천천히 한 번 세면 처음부터
      last = now; said.textContent = held >= HS_HOLD ? HS_LONG[n] : HS_NUM[n]; said.classList.remove('pop'); void said.offsetWidth; said.classList.add('pop');
      dots[n].classList.add('on'); n++;
      if (fast >= HS_FAST) { hideTooFast(); return; }
      if (n < 10) { btn.querySelector('strong').textContent = HS_NUM[n]; return; }
      btn.disabled = true; S.hs.fail = 0; save();
      hiding.to.push(setTimeout(() => { if (!hiding) return; hiding.veil.remove(); hiding.veil = null; hideReady(); }, 700));
    };
    btn.onpointerdown = (e) => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (x) { } press(); };
    btn.onpointerup = release; btn.onpointercancel = cancel; btn.oncontextmenu = (e) => e.preventDefault();
    btn.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } };
    btn.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } };
    veil.querySelector('.hs-quit').onclick = () => { Snd.tap(); hideEnd('quit'); };
  }
  function hideTooFast() {
    const veil = hiding.veil, fail = S.hs.fail = (S.hs.fail || 0) + 1, mad = fail >= 3;
    const text = mad ? '흥! 자꾸 엉터리로 세고! 이제 너랑 숨바꼭질 안 해!' : fail === 2 ? '또 빨리 셌지! 한 번만 더 그러면 나 정말 삐질 거야!' : '너무 빨라! 아직 숨지도 못했어. 천천히 다시 세어 줘!';
    veil.className = 'hsveil mad' + (mad ? ' angry' : '');
    veil.innerHTML = `<div class="hs-say">${text}</div><div class="hs-pet"><div class="hs-face">${Art.draw(S.kind, S.stage, 'pout', showAcc())}</div>
      <svg class="hs-vein" viewBox="0 0 40 40" aria-hidden="true"><path d="M16 3 Q18 17 3 17 M24 3 Q22 17 37 17 M16 37 Q18 23 3 23 M24 37 Q22 23 37 23" fill="none" stroke="#FF4F6D" stroke-width="5" stroke-linecap="round"/></svg></div>
      <button class="btn primary hs-ok" type="button" disabled>${mad ? '미안해…' : '다시 천천히 셀게'}</button>`;
    Snd.ouch(); if (mad) setTimeout(() => Snd.ouch(), 260);
    const ok = veil.querySelector('.hs-ok');
    hiding.to.push(setTimeout(() => { ok.disabled = false; }, 1200)); // 마구 누르다가 그냥 넘기지 않게
    if (mad) { S.hs.no = S.day; S.hs.fail = 0; ok.onclick = () => { Snd.tap(); hideSulk(); }; hideAngry(); }
    else ok.onclick = () => { Snd.tap(); hideCount(); };
    save();
  }
  // 화가 난 순간 벌을 매긴다(창을 그냥 닫거나 다른 화면으로 가도 남게)
  function hideAngry() {
    const down = loseFriend(8); addNeed('mood', -12); S.log.push({ e: 'sulk' }); renderNeeds(); save();
    hiding.mad = true;
    setTimeout(() => toast(`친구가 단단히 삐졌어요. <b>${down ? '우정이 줄었어요' : '친구가 속상해해요'}</b>`), 900);
  }
  const HS_SULK = ['흥! 말 걸지 마.', '숫자도 제대로 안 세고… 흥!', '오늘은 숨바꼭질 안 해!'];
  function hideSulk() { hideEnd('angry'); }
  function sulkNow() {
    sulking = true; sulkWhy = 'count'; taps = []; clearTimeout(sulkT); clearTimeout(moodT); clearTimeout(wanderT);
    drawPet('pout'); runAway(); $('walker').classList.add('sulk');
    speak('home', pick(HS_SULK), { silent: true });
    setTimeout(() => toast('삐졌어요. <b>살살 문질러서</b> 달래 주세요. 숨바꼭질은 내일 다시!'), 2600);
    sulkT = setTimeout(sulkEnd, 60000);
  }
  function hideTell(strong) {
    if (!hiding || !hiding.ready) return; const d = hiding.spots.find(s => s.k === hiding.at);
    d.el.classList.remove('wig'); void d.el.offsetWidth; d.el.classList.add('wig');
    if (hiding.peek) { hiding.peek.classList.add('up'); hiding.to.push(setTimeout(() => hiding && hiding.peek && hiding.peek.classList.remove('up'), strong ? 1300 : 800)); }
    if (strong) { const r = d.el.getBoundingClientRect(); tpop(r.left + r.width / 2, r.top + r.height * .2, '키득', 'soft'); }
  }
  function hideReady() {
    if (!hiding) return; hiding.ready = true;
    toast('친구가 어디 숨었을까요? 숨을 만한 곳을 눌러 봐요', 3200);
    hiding.iv.push(setInterval(() => hideTell(false), 2900));
    hiding.to.push(setTimeout(() => { if (!hiding) return; toast('키득키득… 어디선가 웃음소리가 들려요'); Snd.giggle(S.kind); hiding.iv.push(setInterval(() => hideTell(true), 1700)); }, 15000));
    hiding.to.push(setTimeout(() => hideEnd($('scr-home').classList.contains('on') ? 'timeout' : 'abort'), 45000));
  }
  function hideTap(d, e) {
    if (!hiding || !hiding.ready) return; poked();
    if (d.k === hiding.at) { hideEnd('found'); return; }
    Snd.tap(); e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); hiding.miss++;
    const r = e.getBoundingClientRect(); tpop(r.left + r.width / 2, r.top + Math.min(r.height * .3, 60), pick(['여기는 없네!', '텅 비었어', '없다~']), 'soft');
    setTimeout(() => hideTell(true), 600);
  }
  function hideEnd(how) {
    if (!hiding) return; const H = hiding; hiding = null;
    H.iv.forEach(clearInterval); H.to.forEach(clearTimeout); H.veil && H.veil.remove(); H.peek && H.peek.remove();
    const d = H.spots.find(s => s.k === H.at); H.spots.forEach(s => s.el && s.el.remove());
    const wk = $('walker'); objBusy = 0;
    if (H.mad && how === 'angry') { wk.classList.remove('hs-hidden'); sulkNow(); return; }
    if (how === 'quit') { wk.classList.remove('hs-hidden'); react('sad'); speak('home', '힝, 벌써 그만해? 다음에 또 하자!'); poked(); startWander(); return; }
    if (d && how !== 'abort') { wk.classList.add('fast'); wk.style.left = d.cx + '%'; wk.style.bottom = ''; setTimeout(() => wk.classList.remove('fast'), 700); }
    wk.classList.remove('hs-hidden');
    if (how === 'found') {
      Snd.giggle(S.kind); react('happy', 'hop'); heartAtPet(); setTimeout(heartAtPet, 300); sparks($('room'), 10);
      speak('home', callYou(.5) + pick(['들켰다! 까르르~ 어떻게 알았어?', '찾았다! 히히, 너 정말 잘 찾는다!', '에이~ 들켰네! 다음엔 더 꼭꼭 숨을 거야!']), { noEmo: true });
      S.log.push({ e: 'hide' }); addNeed('mood', 6); renderNeeds();
      if (dayCap('hide', 2)) { addFriend(3); setTimeout(() => toast('숨바꼭질 성공! <b>우정 +3</b>'), 900); }
      save();
    } else if (how === 'timeout') { react('happy', 'hop'); speak('home', pick(['여기 있었지롱! 다음엔 꼭 찾아 줘~', '짜잔! 나 여기 있었어. 못 찾았지? 히히']), { noEmo: true }); }
    poked(); setTimeout(() => { if (!hiding) startWander(); }, 1600);
  }
  // ---------- 누르기 · 쓰다듬기 · 마구 두드리기 ----------
  // 한 번 누르면 반가워하고, 문지르면 좋아하고, 짧은 시간에 여러 번 두드리면 아파서 울며 도망간다.
  // 울고 나면 한동안 삐쳐 있고, 살살 문질러 달래 주면 화해한다(벌은 기분이 조금 떨어지는 것뿐).
  let lastPoke = 0, taps = [], sulking = false, sulkWhy = '', sulkT = null, sulkHint = false, ouchAt = 0, madeAt = 0;
  const L3 = (cat) => (cat === 'sulk' && sulkWhy === 'count' ? pick(HS_SULK) : lineFrom(LINES3[S.kind][level()][cat], 'l3' + cat));
  function runAway(fromX) {
    const wk = $('walker'), cur = parseFloat(wk.style.left) || 55;
    wk.classList.remove('flying'); wk.style.bottom = ''; wk.classList.add('run'); wk.classList.toggle('egg', S.stage <= 2);
    const rx = fromX != null ? (fromX > 50 ? R(14, 22) : R(78, 86)) : (cur > 50 ? R(14, 22) : R(78, 86)); faceTo(wk, rx); wk.style.left = rx + '%';
    setTimeout(() => wk.classList.remove('run', 'egg'), 800);
  }
  function ouch() {
    ouchAt = Date.now(); Snd.ouch(); react('sad', 'ouch'); speak('home', L3('ouch'), { silent: true }); addNeed('mood', -2); renderNeeds();
  }
  function cry(fromX) {
    sulking = true; sulkWhy = ''; taps = []; clearTimeout(sulkT); clearTimeout(moodT);
    Snd.cry(S.kind); drawPet('cry'); runAway(fromX);
    $('walker').classList.add('sulk');
    speak('home', L3('cry'), { silent: true });
    addNeed('mood', -10); S.log.push({ e: 'cry' }); renderNeeds(); save();
    setTimeout(() => { if (sulking) drawPet('pout'); }, 2600);
    if (!sulkHint) { sulkHint = true; setTimeout(() => toast('아파서 울고 있어요. <b>살살 문질러서</b> 달래 주세요'), 1400); }
    sulkT = setTimeout(sulkEnd, 22000);
  }
  function sulkEnd() {
    if (!sulking) return; sulking = false; $('walker').classList.remove('sulk');
    drawPet(); speak('home', L3('end')); startWander();
  }
  function makeUp() {
    if (!sulking) return; sulking = false; madeAt = Date.now(); clearTimeout(sulkT); sulkHint = false; $('walker').classList.remove('sulk');
    react('happy', 'hop'); heartAtPet(); setTimeout(heartAtPet, 250); Snd.heart(); Snd.combo();
    const ml = L3('makeup'); speak('home', ml); addNeed('mood', 8); addFriend(2); S.log.push({ e: 'makeup' }); renderNeeds(); renderWishes(); save();
    if (/무지개/.test(ml)) { rainbowUnder(); objBusy = Date.now() + 4200; setTimeout(() => { if (!sulking) startWander(); }, 4200); } else startWander();
  }
  // 친구 발밑에 진짜 무지개가 떴다가 사라진다
  function rainbowUnder() {
    const wk = $('walker'); wk.querySelectorAll('.rbow').forEach(e => e.remove());
    const C = ['#F58A8A', '#F8B46A', '#F7DC6F', '#8ED79A', '#7FB8F0', '#B39AF0'];
    const el = document.createElement('div'); el.className = 'rbow';
    el.innerHTML = `<svg viewBox="0 0 200 92" aria-hidden="true">${C.map((c, i) => `<path d="M${8 + i * 8} 90 A${92 - i * 8} ${82 - i * 8} 0 0 1 ${192 - i * 8} 90" fill="none" stroke="${c}" stroke-width="8.4" stroke-linecap="round"/>`).join('')}
      <g fill="#fff" stroke="#E4E0F5" stroke-width="2"><circle cx="16" cy="86" r="10"/><circle cx="30" cy="88" r="8"/><circle cx="6" cy="89" r="7"/><circle cx="184" cy="86" r="10"/><circle cx="170" cy="88" r="8"/><circle cx="194" cy="89" r="7"/></g></svg>`;
    wk.insertBefore(el, wk.firstChild); Snd.chime && Snd.chime();
    setTimeout(() => el.classList.add('out'), 3600); setTimeout(() => el.remove(), 4400);
  }
  // 자는 친구를 건드리거나 깨우면 속상해한다: 기분이 내려가고 우정이 조금 준다(20초 안에 여러 번 건드려도 한 번만 셈)
  let wakeAt = 0;
  function wakeFuss(kind) {
    if (S.stage <= 2 || !(sleeping || S.asleep)) return false;
    const now = Date.now(), talk = level() === 'talk';
    const say = { touch: ['으음… 자는데 왜 건드려…', '졸려… 깨우지 마…', '음냐… 나 자고 있었는데…'], light: ['으앙, 눈부셔! 자고 있었는데…', '으음… 불 켜면 잠이 깨잖아…'],
      care: ['하암… 자고 있었는데 깨웠어…', '졸린데… 꼭 지금 해야 돼?'], out: ['하암… 자고 있었는데 나가자고? 아직 졸린데…', '졸린데… 꼭 지금 가야 돼?'] }[kind];
    speak('home', talk ? pick(say) : '(잠에서 깨서 칭얼거려요)', { silent: !talk });
    if (now - wakeAt < 20000) return true; wakeAt = now;
    addNeed('mood', -4); renderNeeds();
    if (dayCap('wake', 6)) { const down = loseFriend(2); setTimeout(() => toast(`자고 있는 친구를 깨웠어요. <b>${down ? '우정이 조금 줄었어요' : '친구가 속상해해요'}</b>`), 500); }
    save(); return true;
  }
  function onTap(x, ev) {
    poked(); const now = Date.now();
    taps = taps.filter(t => now - t < 1800); taps.push(now);
    if (sulking) { Snd.ouch(); speak('home', L3('sulk'), { silent: true }); drawPet('pout'); if (taps.length >= 3) { taps = []; runAway(x); } return; }
    if (sleeping) { if (now - lastPoke > 900 && !wakeFuss('touch')) speak('home', '(알이 꿈틀… 다시 새근새근)', { silent: true }); lastPoke = now; return; }
    if (taps.length >= 5 || (taps.length >= 3 && now - ouchAt < 4000)) { cry(x); return; }
    if (taps.length >= 3) { ouch(); return; }
    if (now - lastPoke < 700) return; lastPoke = now;
    if (S.stage >= 3 && ev) touchZone(ev); else { react('happy', 'squish'); speak('home', line('poke')); heartAtPet(); }
    addNeed('mood', 3);
    if (S.pokeToday < 10) { S.pokeToday++; addFriend(1); }
    renderNeeds(); save();
  }
  (() => {
    const pet = $('pet'); let down = false, cred = false, fussed = false, lx = 0, ly = 0, moved = 0, rub = 0, nextHeart = 220, rubLog = [], tiredT = 0, tiredSaid = 0, path = [], fl = 0;
    pet.addEventListener('pointerdown', (e) => { down = true; cred = false; fussed = false; lx = e.clientX; ly = e.clientY; moved = 0; path = [[e.clientX, e.clientY, Date.now()]]; fl = 0; try { pet.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    pet.addEventListener('pointermove', (e) => {
      if (!down) return; const d = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; moved += d; path.push([e.clientX, e.clientY, Date.now()]);
      if (moved < 15) return;
      if (sleeping) { if (!fussed) { fussed = true; wakeFuss('touch'); } return; }
      rub += d; poked();
      if (rub - fl > 90) { fl = rub; Snd.fluff && Snd.fluff(); }
      const now = Date.now(), petWish = wished('care', 'pet');
      if (petWish && !cred) tiredT = 0;
      if (!sulking && now < tiredT) { if (now - tiredSaid > 2500) { tiredSaid = now; speak('home', S.stage <= 2 ? '(알이 기분 좋게 반짝여요. 이제 조금 쉬게 해 줘요)' : level() === 'talk' ? pick(['간지러워! 이제 그만~', '털이 다 헝클어지겠어!']) : '(몸을 배배 꼬아요)', { silent: level() !== 'talk' }); }
        rub = 0; nextHeart = 220; return; }
      rubLog.push([now, d]); rubLog = rubLog.filter(([t]) => now - t < 12000);
      if (!sulking && !petWish && rubLog.reduce((a, [, v]) => a + v, 0) > 2800) {
        // 12초 안에 너무 많이 문지르면 싫어서 몸을 빼고, 20초 동안은 쓰다듬어도 좋아하지 않는다
        tiredT = now + 20000; tiredSaid = now; rubLog = []; rub = 0; nextHeart = 220;
        if (S.stage <= 2) { react('idle', 'wobble'); speak('home', '(알이 데굴 흔들려요. 조금 쉬게 해 줘요)', { silent: true }); }
        else { petNo('tickle'); speak('home', level() === 'talk' ? pick(['으앙, 너무 많이 쓰다듬었어! 조금 쉬자.', '간지러워! 이제 그만~']) : '(몸을 배배 꼬아요)', { silent: level() !== 'talk' }); addNeed('mood', -2); renderNeeds(); }
        return;
      }
      if (rub > nextHeart) { nextHeart = rub + 220; heartAtPet(); Snd.heart(); if (!sulking && Date.now() - madeAt > 2500) { react('happy'); addNeed('mood', 2); renderNeeds(); } }
      if (sulking && rub > 900) { rub = 0; nextHeart = 220; makeUp(); }
      if (!sulking && !cred && rub > 600 && Date.now() - madeAt > 2500) { cred = true; rubCredit(); }
    });
    function rubCredit() { if (S.pokeToday < 10) { S.pokeToday++; addFriend(1); } S.log.push({ e: 'care', id: 'pet' }); speak('home', line('poke')); if (fulfill('care', 'pet')) { renderWishes(); renderCare(); hud(); } save(); }
    const up = (e) => {
      if (!down) return; down = false;
      if (e && e.type === 'pointerup') { path.push([e.clientX, e.clientY, Date.now()]); const g = gestureOf(path); if (g && tryTrick(g)) { rub = 0; nextHeart = 220; return; } }
      if (moved < 15) { const r = $('room').getBoundingClientRect(), p = pet.getBoundingClientRect(); onTap((p.left + p.width / 2 - r.left) / r.width * 100, e); }
      else if (!sleeping && !sulking && !cred && rub > 600 && Date.now() - madeAt > 2500) { rub = 0; nextHeart = 220; rubCredit(); }
      if (cred) { rub = 0; nextHeart = 220; }
    };
    pet.addEventListener('pointerup', up); pet.addEventListener('pointercancel', up);
    pet.addEventListener('click', (e) => e.preventDefault());
  })();

  // =====================================================================
  // 방 안 물건 놀이: 공 던지기, 책장 수수께끼, 창문 날씨, 침대·쿠션
  // =====================================================================
  const L4 = (cat, v = {}) => level() === 'talk' ? fillJo(lineFrom(LINES4[S.kind][cat], 'l4' + cat), '{a}', v.a || '') : (cat === 'riddleNo' ? line('no', v) : cat === 'rain' && S.kind !== 'cloud' ? L3('sulk') : L3('care'));
  // 방 그림(1000×640, 아래 가운데 맞춤으로 잘림) 좌표 → 방 상자 안 픽셀
  function roomBox(x0, y0, x1, y1) {
    const r = $('room').getBoundingClientRect(), sc = Math.max(r.width / 1000, r.height / 640), ox = (r.width - 1000 * sc) / 2, oy = r.height - 640 * sc;
    return { left: ox + x0 * sc, top: oy + y0 * sc, width: (x1 - x0) * sc, height: (y1 - y0) * sc, cx: (ox + (x0 + x1) / 2 * sc) / r.width * 100 };
  }
  const HOTS = [
    { id: 'window', box: [550, 64, 800, 286], name: '창문' },
    { id: 'shelf', box: [210, 136, 445, 222], name: '책장' },
    { id: 'bed', box: [170, 380, 390, 505], name: '침대' },
    { id: 'cushion', box: [615, 470, 720, 566], name: '쿠션', need: 'cushion' }
  ];
  // ---------- 방 불 켜고 끄기 ----------
  // 벽 스위치를 누르면 방이 어두워진다. 밤에 끄면 친구가 스르르 잠들고 더 푹 잔다. 낮에 끄면 깜짝 놀란다.
  const SWITCH = (on) => `<svg viewBox="0 0 40 56" aria-hidden="true"><rect x="3" y="3" width="34" height="50" rx="9" fill="#FFF9FC" stroke="#E2CFE3" stroke-width="2.4"/><rect x="12" y="12" width="16" height="32" rx="6" fill="#F3E6F0"/><rect x="13.5" y="${on ? 13.5 : 27.5}" width="13" height="15" rx="5" fill="${on ? '#FFD36E' : '#B9A7C4'}" stroke="${on ? '#E8A93C' : '#9C86B0'}" stroke-width="1.6"/>${on ? '<circle cx="20" cy="8" r="2" fill="#FFD36E"/>' : ''}</svg>`;
  function drawLight() {
    const room = $('room'), main = (S.roomId || 'main') === 'main';
    let sw = $('lightsw'); if (!sw) { sw = document.createElement('button'); sw.id = 'lightsw'; sw.className = 'lightsw'; room.appendChild(sw); sw.onclick = (e) => { e.stopPropagation(); toggleLight(); }; }
    let dk = $('darkness'); if (!dk) { dk = document.createElement('div'); dk.id = 'darkness'; dk.className = 'darkness'; room.insertBefore(dk, $('walker')); }
    const on = S.light !== false; sw.innerHTML = Art.pixHas(S.kind) ? `<svg viewBox="0 0 36 54" aria-hidden="true"><image href="img/room/kit/sw_${on ? 'on' : 'off'}.webp?v=${VERSION.slice(1)}" width="36" height="54"/></svg>` : SWITCH(on); sw.setAttribute('aria-label', on ? '불 끄기' : '불 켜기'); sw.style.display = main ? '' : 'none';
    const b = roomBox(482, 236, 516, 290); Object.assign(sw.style, { left: (b.left + b.width / 2) + 'px', top: (b.top + b.height / 2) + 'px' });
    room.classList.toggle('lights-off', !on && main);
    if (!on && main) {
      // 어둠 속 빛: 창문(밤엔 달빛, 낮엔 햇빛)과 별 조명이 있으면 그 둘레만 은은하게
      const w = roomBox(550, 64, 800, 286), r = room.getBoundingClientRect(), lights = [`radial-gradient(ellipse ${w.width * .9}px ${w.height * 1.1}px at ${w.left + w.width / 2}px ${w.top + w.height / 2}px, rgba(255,250,230,${isNight() ? .22 : .5}), transparent 70%)`];
      const lp = (S.place.main || {}).lamp; if (lp) { const L = roomBox(...Scene.itemBox('lamp', lp[0], lp[1])); lights.push(`radial-gradient(circle ${L.width * 1.6}px at ${L.left + L.width / 2}px ${L.top + L.height / 2}px, rgba(255,226,150,.55), transparent 70%)`); }
      dk.style.background = lights.join(',') + `, rgba(${isNight() ? '22,18,60,.62' : '40,30,80,.32'})`;
    }
  }
  function toggleLight() {
    poked(); S.light = S.light === false; Snd.tap(); setTimeout(() => Snd.pop(), 60); drawLight(); save();
    const talk = level() === 'talk', night = isNight();
    if (!S.light) {
      if (sleeping || S.asleep) { speak('home', S.stage <= 2 ? '(알이 어둠 속에서 새근새근)' : '(불을 꺼 주니 더 푹 자요… 새근새근)', { silent: true }); return; }
      if (S.stage <= 2) { speak('home', night ? '(깜깜해지니 알이 새근새근 잠들어요)' : '(알이 깜짝! 낮인데 어두워졌어요)', { silent: true }); return; }
      if (noMed()) { speak('home', talk ? '콜록… 불을 꺼도 잠이 안 와. 약 먹고 싶어.' : '(콜록콜록… 뒤척뒤척)'); return; }
      if (night && S.needs.energy < 70) { speak('home', talk ? pick(['불 끄니까 스르르 졸려… 잘 자!', '하암… 깜깜하니까 눈이 감겨. 잘 자!']) : '(하암… 스르르)'); setTimeout(() => { if (S.light === false) { S.asleep = true; S.sleepAt = Date.now(); S.napEnd = 0; save(); renderHome(); } }, 2200); return; }
      speak('home', night ? (talk ? '아직 안 졸린데… 깜깜해서 아무것도 안 보여!' : '(두리번두리번)') : (talk ? (S.kind === 'cloud' ? '어? 낮인데 깜깜해! 깜짝 놀랐잖아.' : '깜짝이야! 낮인데 왜 불을 꺼?') : '(깜짝!)'));
    } else {
      if (sleeping || S.asleep) { if (!wakeFuss('light')) speak('home', '(알이 움찔… 눈부신가 봐요)', { silent: true }); return; }
      speak('home', S.stage <= 2 ? '(방이 환해졌어요)' : talk ? pick(['밝아졌다! 이제 잘 보여.', '불 켜니까 기분도 환해져!']) : '(반짝!)');
    }
  }
  function placeHotspots() {
    const h = $('hots'); h.innerHTML = ''; initRooms();
    const attic = S.roomId === 'attic';
    const list = attic ? [{ id: 'window', box: [410, 80, 590, 260], name: '동그란 창문' }] : HOTS.map(o => {
      if (o.id !== 'cushion') return o; const p = S.place.main.cushion; if (!p) return null;
      return Object.assign({}, o, { box: Scene.itemBox('cushion', p[0], p[1]) });
    }).filter(Boolean);
    list.forEach(o => {
      const b = roomBox(...o.box); const el = document.createElement('button'); el.className = 'hot'; el.setAttribute('aria-label', o.name);
      Object.assign(el.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
      el.onclick = () => { Snd.tap(); poked(); useObject(o.id, b.cx); };
      h.appendChild(el);
    });
    const PT = S.place[S.roomId || 'main'] || {};
    let th = $('toyhots'); if (!th) { th = document.createElement('div'); th.id = 'toyhots'; th.className = 'toyhots'; $('room').appendChild(th); } th.innerHTML = '';
    TOYS.filter(k => PT[k]).forEach(k => {
      const b = roomBox(...Scene.itemBox(k, PT[k][0], PT[k][1])), el = document.createElement('button'); el.className = 'hot toy'; el.dataset.toy = k; el.setAttribute('aria-label', ITEMS[k].name);
      Object.assign(el.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
      el.addEventListener('pointerdown', (e) => toyDown(k, e, el, b)); th.appendChild(el);
    });
    if (!ballState.flying) resetBall();
    $('ball').style.display = attic || S.stage < 3 ? 'none' : '';
  }
  window.addEventListener('resize', () => { if ($('scr-home').classList.contains('on')) placeHotspots(); });
  // 창 크기는 그대로인데 방 크기만 바뀔 때(폰·세로 화면에서 아래 카드가 늘거나 줄 때)도 누를 자리를 그림에 다시 맞춘다
  let hotsLater = false, hotsT = 0, roomWH = '';
  function refitHots() {
    const r = $('room').getBoundingClientRect(), wh = Math.round(r.width) + 'x' + Math.round(r.height);
    if (wh === roomWH || !r.width) return; roomWH = wh;
    if (!$('scr-home').classList.contains('on') || editing) return;
    if (toyOn || ballState.flying) { hotsLater = true; return; } // 노는 중에는 끝난 뒤에
    placeHotspots(); drawLight();
  }
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(hotsT); hotsT = setTimeout(refitHots, 80); }).observe($('room'));

  // 친구를 방의 어느 위치(가로 %)로 데려간다. 도착하면 cb
  function goTo(pct, cb, quick) {
    const wk = $('walker'); if (sulking) { speak('home', L3('sulk'), { silent: true }); return false; }
    if (S.stage <= 2) { cb && cb(); return true; } // 알은 제자리에 가만히
    clearTimeout(wanderT); wk.classList.remove('flying'); wk.style.bottom = '';
    const cur = parseFloat(wk.style.left) || 55, dist = Math.abs(pct - cur);
    // 날개가 있는 구름·용만 휙 날아가듯 빠르게, 나머지는 발로 달려가니까 속도를 낮춘다
    const spd = canFly() ? (quick ? 90 : 55) : (quick ? 48 : 38), dur = Math.max(.35, dist / spd);
    wk.classList.add('wmove'); wk.style.transitionDuration = dur + 's';
    faceTo(wk, pct); wk.style.left = pct + '%';
    const p = $('pet'); if (S.stage >= 3) { p.classList.remove('walking'); void p.offsetWidth; p.classList.add('walking'); }
    setTimeout(() => { wk.classList.remove('wmove'); wk.style.transitionDuration = ''; p.classList.remove('walking'); cb && cb(); startWander(); }, dur * 1000);
    return true;
  }
  function useObject(id, cx) {
    if (editing) return;
    if (sleeping && id !== 'bed') { speak('home', level() === 'egg' ? '(새근새근…)' : '음냐… 지금은 졸려…', { silent: true }); return; }
    if (S.stage <= 2 && (id === 'bed' || id === 'cushion')) { speak('home', '(알은 둥지에서 꼼짝하지 않아요. 살살 쓰다듬어 줄까요?)', { silent: true }); return; }
    if (id === 'window') {
      // 창밖 구경: 오늘 날씨를 이야기한다 (날씨는 하루에 한 번 정해진다)
      goTo(Math.min(78, cx), () => {
        if (isNight()) { react('happy', 'hop'); speak('home', level() === 'talk' ? pick(['밤하늘에 별이 반짝반짝…', '달님, 안녕! 오늘도 고마웠어.', '깜깜한 밤이야. 별 세어 볼까? 하나, 둘…']) : L3('care')); return; }
        const sad = S.kind !== 'cloud' && S.weather === 'rain';
        react(sad ? 'sad' : 'happy', sad ? 'shake' : 'hop'); speak('home', L4(S.weather));
        if (S.kind === 'cloud' && S.weather === 'rain') addNeed('mood', 4);
        renderNeeds(); save();
      });
    } else if (id === 'shelf') {
      const rn = readNo(); if (rn) { refuse('read', rn[1], rn[0]); return; }
      goTo(Math.max(26, cx), () => { react('happy', 'squish'); speak('home', level() === 'talk' ? pick(['같이 책 읽자!', '오늘은 무슨 책 읽을까?']) : L3('care')); setTimeout(openShelf, 500); });
    } else if (id === 'bed') {
      goTo(cx, () => {
        // 침대 위로 올라가서 뒹군다
        const wk = $('walker'), bb = roomBox(170, 380, 390, 505), rh = $('room').getBoundingClientRect().height;
        clearTimeout(wanderT); wk.style.bottom = (rh - bb.top - bb.height * .47) + 'px'; setTimeout(() => { wk.style.bottom = ''; startWander(); }, 2400);
        const p = $('pet'); p.classList.remove('roll'); void p.offsetWidth; p.classList.add('roll');
        drawPet('happy'); speak('home', L4('bed')); addNeed('mood', 3); renderNeeds();
        setTimeout(() => { p.classList.remove('roll'); drawPet(); }, 2200);
      });
    } else if (id === 'cushion') {
      const pc = S.place[S.roomId || 'main'].cushion; if (!pc) return;
      const b = roomBox(...Scene.itemBox('cushion', pc[0], pc[1])); lastObj = 'cushion';
      goTo(b.cx, () => objReact('cushion', OBJ_PLAY.cushion, b));
    }
  }

  // ---------- 혼자 돌아다니다 방 물건을 가지고 논다 ----------
  // pet: 친구 몸짓, it: 물건 움직임, fx: 떠오르는 것, at: 'under'(벽 물건 아래) | 'side'(옆에 서기) | 'on'(위에 올라가기)
  const OBJ_PLAY = {
    shell:   { pet: 'squish', it: 'wiggle', fx: 'wave', snd: 'wave', at: 'under' },
    plant:   { pet: 'squish', it: 'grow', fx: 'drop', snd: 'drip', at: 'side' },
    lamp:    { pet: 'hop', it: 'glow', fx: 'star', snd: 'chime', at: 'under' },
    cushion: { pet: 'boing', it: 'squash', fx: 'heart', snd: 'pop3', at: 'on', up: .8 },
    rug:     { pet: 'roll', it: '', fx: 'heart', snd: 'pop', at: 'on', up: 0 },
    frame:   { pet: 'hop', it: 'tilt', fx: 'heart', snd: 'heart', at: 'under' },
    chair:   { pet: 'squish', it: 'squash', fx: 'star', snd: 'pop', at: 'on', up: .8 },
    table:   { pet: 'squish', it: '', fx: '', snd: 'sip', at: 'side', cup: true },
    teddy:   { pet: 'squish', it: 'squash', fx: 'heart', snd: 'heart', at: 'side' },
    books:   { pet: 'squish', it: 'wiggle', fx: 'star', snd: 'pop', at: 'side' },
    cactus:  { pet: 'shake', it: 'wiggle', fx: 'prick', snd: 'prick', at: 'side', mood: 'sad' },
    heart:   { pet: 'boing', it: 'squash', fx: 'heart', snd: 'heart', at: 'side' },
    mobile:  { pet: 'hop', it: 'swing', fx: 'star', snd: 'chime', at: 'under' },
    lights:  { pet: 'hop', it: 'twinkle', fx: 'star', snd: 'chime', at: 'under' },
    piano:   { pet: 'dance', it: 'bounce', fx: 'note', snd: 'piano', at: 'side' },
    vase:    { pet: 'squish', it: 'wiggle', fx: 'petal', snd: 'pop', at: 'side' },
    toybox:  { pet: 'hop', it: 'bounce', fx: 'toy', snd: 'pop', at: 'side' },
    mirror:  { pet: 'hop', it: 'glow', fx: 'star', snd: 'chime', at: 'under' },
    window:  { pet: 'hop', it: '', fx: '', snd: 'tap', at: 'under', box: [550, 64, 800, 286] },
    shelf:   { pet: 'squish', it: '', fx: 'star', snd: 'pop', at: 'under', box: [210, 136, 445, 222] },
    bed:     { pet: 'roll', it: '', fx: 'zz', snd: 'pop', at: 'on', up: .47, box: [170, 380, 390, 505] }
  };
  function objPlay(force) {
    if (toyOn || sulking || sleeping || editing || S.stage < 3 || ballState.flying || ballState.fetching) return false;
    if (document.querySelector('.overlay.on') || Date.now() - lastTouch < 6000) return false;
    const wk = $('walker'); if (wk.classList.contains('flying')) return false;
    const R0 = S.roomId || 'main', P = S.place[R0] || {};
    let ids = Object.keys(P).filter(k => OBJ_PLAY[k]);
    if (R0 === 'main') ids.push('window', 'shelf', 'bed');
    ids = ids.filter(k => k !== lastObj); if (!ids.length) return false;
    const id = force || pick(ids), o = OBJ_PLAY[id];
    const box = o.box || Scene.itemBox(id, P[id][0], P[id][1]);
    const b = roomBox(...box), rw = $('room').getBoundingClientRect().width;
    let x = b.cx;
    if (o.at === 'side') { const half = b.width / rw * 100 / 2 + 6; x = b.cx > 55 ? b.cx - half : b.cx + half; }
    x = Math.max(12, Math.min(86, x)); lastObj = id;
    objBusy = Date.now() + 9000;
    return goTo(x, () => objReact(id, o, b), false) !== false;
  }
  if (/[?&]dev/.test(location.search)) window.__objPlay = (id) => { lastTouch = 0; lastObj = null; objBusy = 0; return objPlay(id); };
  if (/[?&]dev/.test(location.search)) window.__makeUp = () => { sulking = true; makeUp(); };
  if (/[?&]dev/.test(location.search)) window.__head = () => headSpot();
  if (/[?&]dev/.test(location.search)) window.__diaryAs = (kind, pers, log, day) => { const o = [S.kind, S.pers, S.day]; S.kind = kind; S.pers = pers; S.day = day; try { return diaryText(log); } finally { [S.kind, S.pers, S.day] = o; } };
  if (/[?&]dev/.test(location.search)) window.__petNo = (k) => petNo(k);
  if (/[?&]dev/.test(location.search)) window.__emoOf = (t) => emoOf(t);
  if (/[?&]dev/.test(location.search)) window.__petGift = () => petGift();
  if (/[?&]dev/.test(location.search)) window.__bond = { tempEvent, askName, hideAsk, hideStart, hideEnd, trickHint, tellDream, persAct, humming, doTrick, zoneOf, celebrateAnniv, sleepTalk, dreamTick, get hiding() { return hiding; }, speak, emoteText };
  if (/[?&]dev/.test(location.search)) window.__q = () => ({ cur, gq, rq, step: OUT && OUT.step, res: OUT && OUT.res });
  if (/[?&]dev/.test(location.search)) window.__dev = { openCamera, neighborVisit, rhythmDance, react, runAct, careMs, gnow, setSched, openSched, schedOK, careInfo, tickNeeds, newDay, fq, fqStar, SCHED_PRE, paintQ: () => paintQ, curTeach: () => nq && nq.teach, startPaint: () => { paintQ = { tint: Object.keys(Art.TINT_DEF[S.kind])[1], got: 0, miss: 0 }; renderPaint(); }, startSew, nextGardenQ, neighborScene, openBook2, startWalk, startCook2, finishOut, curAns: () => nq && nq.ans, openNeighbor, nbQuestion, S: () => S, nextQ0, maybeTeach, spacedNote, spacedFeed, perkLv, dnum, wkey, rec };
  if (/[?&]dev/.test(location.search)) window.__nbArt = (id, m) => nbArt(id, m);
  function objReact(id, o, b) {
    if (toyOn) return; // 놀잇감으로 노는 중이면 물건 놀이는 그만
    if (sulking || sleeping || document.querySelector('.overlay.on')) { objBusy = 0; return; }
    const wk = $('walker'), p = $('pet'), room = $('room'), rh = room.getBoundingClientRect().height, DUR = 2600;
    objBusy = Date.now() + DUR + 600; clearTimeout(wanderT);
    if (o.at === 'on' && o.up) wk.style.bottom = (rh - b.top - b.height * o.up) + 'px';
    // 물건이 움직인다
    const g = $('room-bg').querySelector(`[data-it="${id}"]`);
    if (g && o.it && !S.lowfx) { g.classList.remove('it-' + o.it); void g.getBoundingClientRect(); g.classList.add('it-' + o.it); setTimeout(() => g.classList.remove('it-' + o.it), DUR); }
    // 친구 몸짓
    const anim = o.pet === 'dance' ? 'hop' : o.pet;
    drawPet(o.mood || 'happy'); p.classList.remove('hop', 'shake', 'squish', 'roll', 'boing'); void p.offsetWidth; p.classList.add(anim);
    if (o.pet === 'dance') setTimeout(() => { p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); }, 1100);
    if (o.mood) setTimeout(() => drawPet('happy'), 1200);
    // 소리와 떠오르는 것
    if (o.snd === 'pop3') { Snd.pop(); setTimeout(() => Snd.pop(), 420); setTimeout(() => Snd.pop(), 840); }
    else if (id === 'vase' && S.kind !== 'cloud') setTimeout(() => Snd.sneeze(), 700);
    else if (Snd[o.snd]) Snd[o.snd]();
    objFx(o.fx, b);
    if (o.cup) objCup(b, parseFloat(wk.style.left) < b.cx);
    // 말
    let t;
    if (level() === 'talk') {
      t = (lineFrom(LINES5[S.kind][id], 'l5' + id) || '헤헤.').replace('{d}', S.days || 1);
      if (id === 'mirror') { const w = Object.values(S.wear || {}).filter(Boolean); if (w.length && Math.random() < .6) t = `거울아 거울아, 오늘 ${Prob.jo(ITEMS[pick(w)].name, '이')} 잘 어울리지?`; }
      if (id === 'window' && isNight()) t = pick(['밤하늘에 별이 반짝반짝…', '달님, 안녕! 잘 자요.']);
    } else t = LINES5.baby[id] || '(헤헤)';
    if (Math.random() < .8 || level() !== 'talk') speak('home', t, { silent: level() !== 'talk' });
    if (!S.objT) S.objT = {};
    if (Date.now() - (S.objT[id] || 0) > 5 * 60000) { S.objT[id] = Date.now(); addNeed('mood', 2); renderNeeds(); save(); }
    setTimeout(() => {
      p.classList.remove(anim); wk.style.bottom = ''; drawPet(); objBusy = Date.now() + 300; startWander();
    }, DUR);
  }
  // 물건 둘레에 떠오르는 것 (음표, 하트, 별, 물방울 …)
  function objFx(kind, b) {
    if (!kind) return;
    const room = $('room'), n = S.lowfx ? 2 : kind === 'drop' ? 6 : 5;
    const CH = { note: ['♪', '♫', '♬'], heart: ['♥'], star: ['✦', '★'], drop: ['●'], petal: ['✿', '❀'], zz: ['z', 'Z'], wave: ['∿', '~'], prick: ['!', '✱'], steam: ['∿'], toy: ['★'] }[kind] || ['✦'];
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span'); e.className = 'objfx fx-' + kind; e.textContent = pick(CH);
      const x = b.left + b.width * (.2 + Math.random() * .6), y = kind === 'drop' ? b.top + b.height * .05 : b.top + b.height * (.1 + Math.random() * .3);
      Object.assign(e.style, { left: x + 'px', top: y + 'px', animationDelay: (i * .22) + 's' });
      room.appendChild(e); setTimeout(() => e.remove(), 2400 + i * 220);
    }
    if (kind === 'toy') {
      const t = document.createElement('div'); t.className = 'objtoy'; t.innerHTML = Scene.item(pick(['teddy', 'heart', 'cushion', 'books'].filter(k => !(S.place[S.roomId || 'main'] || {})[k]).concat(['heart'])));
      Object.assign(t.style, { left: (b.left + b.width / 2) + 'px', top: (b.top + b.height * .2) + 'px', width: b.width * .45 + 'px', height: b.width * .45 + 'px' });
      room.appendChild(t); setTimeout(() => t.remove(), 2400);
    }
  }
  // 탁자 위에 찻잔이 놓이고 김이 오른다
  function objCup(b, petLeft) {
    // 탁자 윗면(그림 64칸 중 y 13~31, 가운데 꽃병)에서 친구가 서 있는 쪽 가장자리에 찻잔을 내려놓는다
    const c = document.createElement('div'); c.className = 'objcup';
    c.innerHTML = `<svg viewBox="0 -18 40 48"><g class="steam" fill="none" stroke="#C9B6C2" stroke-width="1.8" stroke-linecap="round"><path class="s0" d="M13 6 q-3 -4 0 -8 q3 -4 0 -8"/><path class="s1" d="M21 6 q-3 -4 0 -8 q3 -4 0 -8"/></g>
      <ellipse cx="17" cy="27.4" rx="15" ry="2.4" fill="#F3D3E2" stroke="#E5679A" stroke-width="1"/><path d="M6 10 h22 v8 a11 11 0 0 1 -22 0z" fill="#fff" stroke="#E5679A" stroke-width="2"/><path d="M28 12 a5 5 0 0 1 0 9" fill="none" stroke="#E5679A" stroke-width="2"/><ellipse cx="17" cy="11" rx="10" ry="2.4" fill="#C98B5A"/></svg>`;
    const w = b.width * .3, h = w * 48 / 40, surf = b.top + b.height * (24 / 64);
    const cx = b.left + b.width * (petLeft ? .24 : .76);
    Object.assign(c.style, { left: (cx - w * 17 / 40) + 'px', top: (surf - h * (47.5 / 48)) + 'px', width: w + 'px', height: h + 'px' });
    $('room').appendChild(c); setTimeout(() => c.remove(), 2700);
  }

  // ---------- 공: 손가락으로 던지면 굴러가고, 친구가 쫓아가 물어 온다 ----------
  const ballState = { x: 0, y: 0, vx: 0, vy: 0, flying: false, raf: 0, hist: [] };
  const ballSize = () => Math.max(46, $('room').getBoundingClientRect().width * .055);
  function floorY() { const r = $('room').getBoundingClientRect(); return r.height * .94 - ballSize(); }
  function drawBall() { const b = $('ball'); b.style.transform = `translate(${ballState.x}px,${ballState.y}px) rotate(${ballState.carry ? 0 : ballState.x * 2}deg) scale(${ballState.sc || 1})`; }
  function resetBall(x) {
    const r = $('room').getBoundingClientRect(), b = $('ball'); b.innerHTML = Scene.ball(); b.style.width = b.style.height = ballSize() + 'px';
    ballState.x = x != null ? x : r.width * .7; ballState.y = floorY(); b.style.display = S.stage >= 3 ? '' : 'none'; drawBall();
  }
  function stopBall() { cancelAnimationFrame(ballState.raf); cancelAnimationFrame(ballState.craf); ballState.flying = false; ballState.carry = false; ballState.sc = 1; ballState.fetching = false; }
  (() => {
    const b = $('ball'); let down = false, sx = 0, sy = 0, bx = 0, by = 0;
    b.addEventListener('pointerdown', (e) => {
      if (ballState.fetching) return; stopBall(); down = true; sx = e.clientX; sy = e.clientY; bx = ballState.x; by = ballState.y; ballState.hist = [[e.clientX, e.clientY, performance.now()]];
      try { b.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); poked();
    });
    b.addEventListener('pointermove', (e) => {
      if (!down) return; const r = $('room').getBoundingClientRect(), s = ballSize();
      ballState.x = Math.max(0, Math.min(r.width - s, bx + e.clientX - sx)); ballState.y = Math.max(0, Math.min(floorY(), by + e.clientY - sy)); drawBall();
      ballState.hist.push([e.clientX, e.clientY, performance.now()]); if (ballState.hist.length > 6) ballState.hist.shift();
    });
    const up = () => {
      if (!down) return; down = false;
      const h = ballState.hist, a = h[0], z = h[h.length - 1], dt = Math.max(16, z[2] - a[2]) / 1000;
      ballState.vx = (z[0] - a[0]) / dt; ballState.vy = (z[1] - a[1]) / dt;
      const sp = Math.hypot(ballState.vx, ballState.vy); if (sp > 2600) { ballState.vx *= 2600 / sp; ballState.vy *= 2600 / sp; }
      if (sp < 120) { ballState.vx = (Math.random() < .5 ? -1 : 1) * 500; ballState.vy = -500; } // 톡 누르기만 해도 굴러간다
      throwBall();
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  })();
  function throwBall(noFetch) {
    ballState.flying = true; let last = performance.now(), bounces = 0;
    const r = $('room').getBoundingClientRect(), s = ballSize();
    const step = (now) => {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      ballState.vy += 2200 * dt; ballState.x += ballState.vx * dt; ballState.y += ballState.vy * dt;
      if (ballState.x < 0) { ballState.x = 0; ballState.vx *= -.7; } if (ballState.x > r.width - s) { ballState.x = r.width - s; ballState.vx *= -.7; }
      if (ballState.y < 0) { ballState.y = 0; ballState.vy *= -.5; }
      const fy = floorY();
      if (ballState.y > fy) { ballState.y = fy; if (Math.abs(ballState.vy) > 160) { ballState.vy *= -.55; bounces++; Snd.pop(); } else ballState.vy = 0; ballState.vx *= .86; }
      drawBall();
      if (ballState.y >= fy && Math.abs(ballState.vx) < 25 && ballState.vy === 0) { ballState.flying = false; if (!noFetch) fetchBall(); return; }
      ballState.raf = requestAnimationFrame(step);
    };
    ballState.raf = requestAnimationFrame(step);
    if (!noFetch && !sleeping && !sulking && S.stage >= 3) speak('home', L4('ballGo'));
  }
  function fetchBall() {
    if (sleeping || sulking || S.stage < 3 || !$('scr-home').classList.contains('on')) return;
    const r = $('room').getBoundingClientRect(), pct = Math.max(12, Math.min(88, (ballState.x + ballSize() / 2) / r.width * 100));
    ballState.fetching = true;
    goTo(pct, () => {
      // 공을 입(구름이는 머리 위)에 물고 돌아온다
      react('happy', 'squish'); Snd.pop(); ballState.carry = true; ballState.sc = .8;
      const carry = () => {
        if (!ballState.carry) return;
        const rr = $('room').getBoundingClientRect(), pr = $('pet').getBoundingClientRect(), s = ballSize() * ballState.sc;
        const [mx, my] = Art.mouth(S.kind, S.stage);
        ballState.x = pr.left - rr.left + pr.width * mx - ballSize() / 2;
        ballState.y = S.kind === 'cloud' && !Art.pixHas('cloud') ? pr.top - rr.top + pr.height * (my - .34) - s * .55 : pr.top - rr.top + pr.height * my - ballSize() * .38;
        drawBall(); ballState.craf = requestAnimationFrame(carry);
      };
      carry();
      const back = R(40, 62);
      setTimeout(() => goTo(back, () => {
        // 내려놓기: 고개를 숙여 바로 앞 바닥에 살며시 놓는다
        ballState.carry = false; cancelAnimationFrame(ballState.craf);
        const rr2 = $('room').getBoundingClientRect(), pr2 = $('pet').getBoundingClientRect();
        const [mx2, my2] = Art.mouth(S.kind, S.stage), s0 = .8, side = Math.random() < .5 ? -1 : 1;
        const x0 = pr2.left - rr2.left + pr2.width * mx2 - ballSize() / 2;
        const y0 = S.kind === 'cloud' && !Art.pixHas('cloud') ? pr2.top - rr2.top + pr2.height * (my2 - .34) - ballSize() * s0 * .55 : pr2.top - rr2.top + pr2.height * my2 - ballSize() * .38;
        const x1 = Math.max(0, Math.min(rr2.width - ballSize(), pr2.left - rr2.left + pr2.width / 2 - ballSize() / 2 + side * pr2.width * .42)), y1 = floorY();
        const p2 = $('pet'); p2.classList.remove('bow'); void p2.offsetWidth; p2.classList.add('bow');
        const t0 = performance.now(), D = 650;
        const ease = (t) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const lower = (now) => {
          const t = Math.max(0, Math.min(1, (now - t0) / D)), e = ease(t);
          ballState.x = x0 + (x1 - x0) * e; ballState.y = y0 + (y1 - y0) * e - Math.sin(Math.PI * t) * 10; ballState.sc = s0 + (1 - s0) * e; drawBall();
          if (t < 1) ballState.craf = requestAnimationFrame(lower); else { ballState.sc = 1; drawBall(); setTimeout(() => p2.classList.remove('bow'), 200); }
        };
        ballState.craf = requestAnimationFrame(lower); ballState.fetching = false;
        speak('home', L4('ballBack')); heartAtPet(); addNeed('mood', 4); addNeed('energy', -2);
        if (S.playToday < 10) { S.playToday++; addFriend(1); } renderNeeds(); save();
      }, true), 500);
    }, true);
  }

  // =====================================================================
  // 놀잇감: 상점에서 사서 방에 놓으면, 손가락으로 움직여 친구와 같이 논다
  // =====================================================================
  const TOYS = ['feather', 'bubbles', 'blocks', 'plane', 'yarn'];
  let toyOn = null, toySeq = 0, toyAbort = null;
  const TOY_LINE = {
    feather: { go: ['깃털이다! 잡아 볼 거야!', '살랑살랑~ 기다려, 잡는다!'], end: ['헥헥, 재밌었다! 또 하자!', '깃털 잡기 최고야!'] },
    bubbles: { go: ['비눗방울이다! 내가 다 터뜨릴 거야!', '방울방울~ 예쁘다!'], end: ['톡톡! 방울 터뜨리기 재밌어!', '무지개 방울이었어. 또 불어 줘!'] },
    plane: { go: ['종이비행기 날리는 거야? 두근두근!', '후~ 불면 더 높이 난대!'], end: ['후~ 바람 재밌다! 또 날리자!', '비행기가 둥실둥실! 최고야!'] },
    yarn: { go: ['털실이다! 무슨 그림 그릴 거야?', '실로 그림 그려 줘!'], end: ['털실 다 감았어! 영차영차.', '털실 공이랑 노는 거 재밌어!'] },
    blocks: { go: ['블록 쌓기 하자! 너 한 번, 나 한 번!', '번갈아 쌓자! 네가 먼저 해.'], end: ['와르르! 하하, 또 쌓자!', '무너뜨리는 게 제일 재밌어!'] }
  };
  const TL = (id, k) => level() === 'talk' ? pick(TOY_LINE[id][k]) : L3('care');
  const rr = () => $('room').getBoundingClientRect();
  // 블록을 머리 위에 얹을 자리: 종류·단계별 [정수리 높이(그림 높이의 비율), 머리 가운데(그림 너비의 비율)] — 단계 3~10, 그림(idle)의 투명하지 않은 부분에서 잰 값
  const HEAD = { bunny: [null,null,[0.117,0.503],[0.055,0.467],[0.055,0.467],[0.055,0.467],[0.055,0.491],[0.055,0.514],[0.055,0.542],[0.078,0.487]], cloud: [null,null,[0.125,0.495],[0.125,0.467],[0.125,0.467],[0.125,0.467],[0.109,0.479],[0.125,0.495],[0.125,0.507],[0.102,0.503]], puppy: [null,null,[0.109,0.487],[0.109,0.479],[0.109,0.479],[0.102,0.479],[0.109,0.479],[0.109,0.479],[0.109,0.452],[0.086,0.546]], kitty: [null,null,[0.109,0.522],[0.086,0.514],[0.086,0.510],[0.086,0.514],[0.086,0.514],[0.086,0.514],[0.086,0.475],[0.055,0.530]], dragon: [null,null,[0.156,0.495],[0.156,0.503],[0.133,0.510],[0.156,0.510],[0.156,0.479],[0.156,0.507],[0.156,0.495],[0.102,0.507]] };
  // 블록을 얹을 머리 위 자리(방 좌표): 몸 그림의 실제 정수리, 머리 쓰개를 썼으면 그 위
  function headSpot() {
    const pb = petBox(), img = $('pet').querySelector(`image[href*="img/${S.kind}/${S.stage}/"]`), T = (HEAD[S.kind] || [])[S.stage];
    if (!img || !T) return { x: pb.x, y: pb.top + pb.h * .12 };
    const r = rr(), q = img.getBoundingClientRect(), flip = !!$('pet').closest('.walker.flip');
    let y = q.top - r.top + T[0] * q.height; const x = q.left - r.left + (flip ? 1 - T[1] : T[1]) * q.width, hid = (S.wear || {}).head;
    if (hid) $('pet').querySelectorAll('image').forEach(m => { const h = m.getAttribute('href') || ''; if (h.includes('/wear/') && h.includes('/' + hid) && new RegExp('/' + hid + '(@[^./]*)?\\.webp').test(h)) y = Math.min(y, m.getBoundingClientRect().top - r.top); });
    return { x, y };
  }
  function petBox() { const r = rr(), p = $('pet').getBoundingClientRect(); return { x: p.left - r.left + p.width / 2, top: p.top - r.top, w: p.width, h: p.height }; }
  // 친구가 손가락을 따라 빠르게 쫓아간다
  function chase(px) {
    const r = rr(), wk = $('walker'), pct = clamp(px / r.width * 100, 10, 88), cur = parseFloat(wk.style.left) || 55;
    if (Math.abs(pct - cur) < 2.5) { $('pet').classList.remove('walking'); return; }
    wk.style.transitionDuration = Math.max(.25, Math.abs(pct - cur) / (canFly() ? 110 : 60)) + 's'; faceTo(wk, pct); wk.style.left = pct + '%';
    const p = $('pet'); if (!p.classList.contains('walking')) { p.classList.add('walking'); setTimeout(() => p.classList.remove('walking'), 900); }
  }
  function petHop() { const p = $('pet'); p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); drawPet('happy'); }
  function toyBegin(id) {
    if (S.stage < 3) { speak('home', '(알에서 나오면 같이 놀 수 있어요)', { silent: true }); return 0; }
    if (sulking) { speak('home', L3('sulk'), { silent: true }); return 0; }
    if (sleeping) { speak('home', level() === 'talk' ? '음냐… 지금은 졸려…' : '(새근새근…)', { silent: true }); return 0; }
    if (toyOn || ballState.fetching || ballState.flying || editing) return 0;
    if (S.needs.energy < 20) { refuse('toy', level() === 'talk' ? '너무 졸려서 못 놀겠어… 먼저 재워 줘.' : '(하암…)', 'sleepy'); return 0; }
    toyOn = id; clearTimeout(wanderT); objBusy = Date.now() + 36e5;
    const wk = $('walker'); wk.classList.remove('flying'); wk.style.bottom = ''; poked();
    return ++toySeq;
  }
  function toyEnd(tok, ln) {
    if (tok !== toySeq || !toyOn) return;
    toyOn = null; toyAbort = null; toySeq++; $('room').classList.remove('toyplay');
    if (hotsLater) { hotsLater = false; setTimeout(() => { if (!toyOn && $('scr-home').classList.contains('on')) { placeHotspots(); drawLight(); } }, 0); }
    const wk = $('walker'); wk.style.transitionDuration = ''; $('pet').classList.remove('walking');
    $('room-bg').innerHTML = roomSVG();
    objBusy = Date.now() + 2500; startWander(); lastTouch = Date.now();
    if (ln) { react('happy', 'hop'); speak('home', ln); heartAtPet(); }
    addNeed('mood', 5); addNeed('energy', -3); if (S.playToday < 10) { S.playToday++; addFriend(1); } renderNeeds(); save();
  }
  const homeOn = () => $('scr-home').classList.contains('on') && !document.querySelector('.overlay.on');
  function toyDown(k, e, el, b) {
    if (k === 'bubbles' && toyOn === 'bubbles' && bubbleAgain) { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} if (bubbleAgain(e, el)) return; }
    const tok = toyBegin(k); if (!tok) return;
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {}
    Snd.tap();
    ({ feather: featherPlay, bubbles: bubblePlay, blocks: blockPlay, plane: planePlay, yarn: yarnPlay })[k](tok, e, el, b);
  }
  function listen(el, move, up) {
    const u = (ev) => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', u); el.removeEventListener('pointercancel', u); up(ev); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
  }
  const mk = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; $('room').appendChild(d); return d; };

  // ---- 1. 깃털 낚싯대: 손가락으로 흔들면 친구가 쫓아와 폴짝 뛰어 잡는다 ----
  function featherPlay(tok, e, el) {
    $('room-bg').innerHTML = roomSVG('feather');
    const f = mk('tfeather', `<svg viewBox="0 0 60 110" aria-hidden="true"><path d="M30 0 V56" stroke="#A8A3B8" stroke-width="1.6"/><g class="fsw">${PX ? pimgx('props/feather', 17, 53, 26, 26 * PIXPROPS.feather[1] / PIXPROPS.feather[0]) : `<path d="M30 56 c-13 4 -17 24 -10 42 c11 -5 17 -22 10 -42z" fill="#F7A0C1" stroke="#E5679A" stroke-width="2"/><path d="M30 58 l-8 36" stroke="#E5679A" stroke-width="1.4"/><path d="M30 56 c9 6 11 20 6 32 c-4 -6 -6 -18 -6 -32z" fill="#FFD3E4" stroke="#E5679A" stroke-width="1.4"/>`}</g></svg>`);
    let px = 0, py = 0, lastX = 0, vx = 0, held = true, catches = 0, hopT = 0, chaseT = 0;
    const move = (ev) => { const r = rr(); px = ev.clientX - r.left; py = Math.min(ev.clientY - r.top, r.height * .8); };
    move(e); lastX = px; speak('home', TL('feather', 'go'));
    const stop = () => { held = false; f.classList.add('away'); setTimeout(() => f.remove(), 300); };
    toyAbort = () => { stop(); toyEnd(tok); };
    const tick = (t) => {
      if (!held) return;
      if (!homeOn()) { toyAbort && toyAbort(); return; }
      vx = vx * .8 + (px - lastX) * .2; lastX = px;
      const fh = f.offsetHeight, fw = f.offsetWidth;
      f.style.transform = `translate(${px - fw / 2}px, ${py - 8}px) rotate(${clamp(-vx * 1.6, -38, 38)}deg)`;
      const fx = px, fy = py + fh * .75;
      if (t - chaseT > 150) { chaseT = t; chase(fx); }
      const pb = petBox();
      if (Math.abs(pb.x - fx) < pb.w * .45 && fy > pb.top - pb.h * .7 && fy < pb.top + pb.h * .9 && t - hopT > 850) {
        hopT = t; petHop(); Snd.pop();
        if (Math.random() < .65) { catches++; heartAtPet(); f.classList.remove('caught'); void f.offsetWidth; f.classList.add('caught'); if (catches % 3 === 1) speak('home', level() === 'talk' ? pick(['잡았다!', '폴짝! 잡았어!', '깃털 냠!']) : L3('care'), { silent: true }); }
        else if (Math.random() < .3) speak('home', level() === 'talk' ? '앗, 놓쳤다! 다시!' : L3('care'), { silent: true });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    listen(el, move, () => { stop(); setTimeout(() => toyEnd(tok, TL('feather', 'end') + (catches && level() === 'talk' ? ` 깃털을 ${catches}번이나 잡았어!` : '')), 350); });
  }

  // ---- 2. 비눗방울: 막대를 휘두르면 방울이 퍼지고, 친구가 쫓아가 터뜨린다 ----
  function bubblePlay(tok, e, el) {
    const wand = mk('twand', PX ? psvg('wand', 40, 80) : `<svg viewBox="0 0 40 80" aria-hidden="true"><circle cx="20" cy="14" r="11" fill="rgba(220,240,255,.4)" stroke="#F7A0C1" stroke-width="3.4"/><path d="M20 25 V78" stroke="#F7A0C1" stroke-width="4" stroke-linecap="round"/></svg>`);
    const bubs = []; let px = 0, py = 0, lx = null, ly = null, held = true, pops = 0, last = performance.now(), lastSpawn = 0, chaseT = 0, hopT = 0, ended = false;
    const move = (ev) => { const r = rr(); px = ev.clientX - r.left; py = ev.clientY - r.top; };
    move(e); speak('home', TL('bubbles', 'go'));
    const spawn = (x, y) => {
      if (bubs.length > 22) return; const s = R(26, 50), d = document.createElement('i'); d.className = 'tbub'; if (PX) d.style.backgroundImage = `url(img/props/bubble.webp?v=${PXV})`;
      d.style.width = d.style.height = s + 'px'; $('room').appendChild(d);
      bubs.push({ el: d, x, y, s, vy: R(28, 56), ph: Math.random() * 6, age: 0 });
    };
    const burst = () => { for (let i = 0; i < 4; i++) spawn(px + R(-30, 30), py - 14 - i * 16); }; // 누르자마자 방울 몇 개
    burst();
    const finish = () => { if (ended) return; ended = true; bubs.forEach(B => B.el.remove()); bubs.length = 0; wand.remove(); toyEnd(tok, TL('bubbles', 'end') + (pops && level() === 'talk' ? ` 방울을 ${pops}개나 터뜨렸어!` : '')); };
    toyAbort = () => { held = false; ended = true; bubs.forEach(B => B.el.remove()); bubs.length = 0; wand.remove(); toyEnd(tok); };
    const tick = (t) => {
      if (ended) return;
      if (!homeOn()) { toyAbort && toyAbort(); return; }
      const dt = Math.min(.05, (t - last) / 1000); last = t; const r = rr(), floor = r.height * .93;
      if (held) {
        wand.style.transform = `translate(${px - wand.offsetWidth / 2}px, ${py - wand.offsetHeight * .18}px)`;
        const dist = lx == null ? 99 : Math.hypot(px - lx, py - ly);
        // 휘두르면 많이, 가만히 누르고 있어도 후~ 하고 계속 나온다
        if ((dist > 30 && t - lastSpawn > 80) || t - lastSpawn > 300) { lastSpawn = t; lx = px; ly = py; spawn(px + R(-10, 10), py - 6); }
      }
      const pb = petBox();
      for (let i = bubs.length - 1; i >= 0; i--) {
        const B = bubs[i]; B.age += dt; B.y += B.vy * dt; B.x += Math.sin(B.age * 2.2 + B.ph) * 22 * dt;
        B.el.style.transform = `translate(${B.x - B.s / 2}px, ${B.y - B.s / 2}px)`;
        const hit = Math.abs(B.x - pb.x) < pb.w * .38 && B.y > pb.top + pb.h * .05 && B.y < pb.top + pb.h;
        if (hit || B.y > floor || B.age > 10) {
          B.el.classList.add('pop'); const d = B.el; setTimeout(() => d.remove(), 220); bubs.splice(i, 1);
          if (hit) { pops++; Snd.pop(); if (t - hopT > 450) { hopT = t; petHop(); } if (pops % 5 === 0) bubbleCandy(); }
        }
      }
      if (bubs.length && t - chaseT > 200) { chaseT = t; const tgt = bubs.reduce((a, b2) => (b2.y > a.y ? b2 : a)); chase(tgt.x); }
      if (held || bubs.length) requestAnimationFrame(tick); else finish();
    };
    requestAnimationFrame(tick);
    const release = () => { held = false; wand.classList.add('away'); };
    listen(el, move, release);
    // 방울이 떠 있는 동안 비눗방울 통을 다시 누르면 또 분다
    bubbleAgain = (ev, el2) => {
      if (ended) return false;
      held = true; wand.classList.remove('away'); move(ev); lx = null; lastSpawn = 0; Snd.tap();
      burst();
      listen(el2, move, release); return true;
    };
  }
  let bubbleAgain = null;
  function bubbleCandy() {
    if (S.bubDay !== S.day) { S.bubDay = S.day; S.bubN = 0; }
    if (S.bubN < 5) { S.bubN++; S.candy++; hud(); toast('방울 5개를 터뜨렸어요! <b>별사탕 +1</b>'); }
  }

  // ---- 3. 종이비행기: 날린 뒤 화면을 톡톡 눌러 바람을 후~ 불어 띄우고, 공중의 별을 모은다 ----
  const PLANE = PX ? psvg('plane', 100, 60) : `<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M98 30 L4 6 L30 30 Z" fill="#fff" stroke="#7FB0EA" stroke-width="2.6" stroke-linejoin="round"/><path d="M98 30 L30 30 L18 54 Z" fill="#E3EEFF" stroke="#7FB0EA" stroke-width="2.6" stroke-linejoin="round"/><path d="M60 22 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z" fill="#FFD36E"/></svg>`;
  function planePlay(tok, e, el, b) {
    $('room-bg').innerHTML = roomSVG('plane'); $('room').classList.add('toyplay');
    const N = 6, pl = mk('tplane', PLANE), st = { x: 0, y: 0, vy: 0, a: 0, dir: 1 }, hist = [], stars = [];
    const set = () => { const w = pl.offsetWidth; pl.style.transform = `translate(${st.x - w / 2}px, ${st.y - w * .3}px) scaleX(${st.dir}) rotate(${st.a}deg)`; };
    const move = (ev) => { const r = rr(); st.x = ev.clientX - r.left; st.y = Math.min(ev.clientY - r.top, r.height * .8); hist.push([st.x, st.y, performance.now()]); if (hist.length > 6) hist.shift(); set(); };
    move(e); speak('home', TL('plane', 'go'));
    let alive = true, got = 0, sky = null, hint = null;
    const clean = () => { alive = false; pl.remove(); if (sky) sky.remove(); if (hint) hint.remove(); stars.forEach(s => s.el.remove()); };
    toyAbort = () => { clean(); toyEnd(tok); };
    listen(el, move, () => {
      if (!alive) return;
      const r = rr(), z = hist[hist.length - 1], a = hist[0], vx = (z[0] - a[0]) / Math.max(16, z[2] - a[2]) * 1000;
      st.dir = Math.abs(vx) > 80 ? (vx < 0 ? -1 : 1) : st.x < r.width / 2 ? 1 : -1; st.vy = -260; Snd.wind();
      sky = mk('tsky', `<div class="tscore"><b>0</b> / ${N}</div>`); hint = eggHint('화면을 톡톡! 바람을 후~ 불어서 별을 모아요');
      for (let i = 0; i < N; i++) { const d = mk('tstar', PX ? psvg('star', 24, 24) : `<svg viewBox="-12 -12 24 24">${Art.star(0, 0, 1)}</svg>`), s = { el: d, x: r.width * (.12 + .76 * (i + .5) / N), y: r.height * (.18 + Math.random() * .36) }; d.style.left = s.x + 'px'; d.style.top = s.y + 'px'; stars.push(s); }
      sky.addEventListener('pointerdown', (ev) => {
        if (!alive) return; ev.preventDefault(); poked(); const c = rr();
        st.vy = Math.max(-300, st.vy - 250); Snd.wind(); if (hint) { hint.remove(); hint = null; }
        const p = mk('tpuff', PX ? `<svg viewBox="0 0 60 60" shape-rendering="crispEdges">${prects([[8, 32, 8, 4], [16, 28, 8, 4], [24, 32, 8, 4], [32, 36, 18, 4], [14, 46, 8, 4], [22, 42, 8, 4], [30, 46, 16, 4], [18, 18, 8, 4], [26, 14, 8, 4], [34, 18, 14, 4]].map(r => [...r, '#9CC8FF']))}</svg>` : '<svg viewBox="0 0 60 60"><path d="M8 34 q10 -10 20 0 t22 -2 M14 46 q8 -7 16 0 t16 -2 M18 20 q8 -8 15 0 t13 -2" stroke="#9CC8FF" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'); p.style.left = (ev.clientX - c.left) + 'px'; p.style.top = (ev.clientY - c.top) + 'px'; setTimeout(() => p.remove(), 600);
        const w = mk('tpuff up', PX ? `<svg viewBox="0 0 60 60" shape-rendering="crispEdges">${prects([[14, 22, 4, 28], [28, 14, 4, 40], [42, 24, 4, 26]].map(r => [...r, '#BFDCFF']))}</svg>` : '<svg viewBox="0 0 60 60"><path d="M16 50 V22 M30 54 V14 M44 50 V22" stroke="#BFDCFF" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'); w.style.left = st.x + 'px'; w.style.top = (st.y + 34) + 'px'; setTimeout(() => w.remove(), 500);
      });
      let last = performance.now(), chaseT = 0, hopT = 0; const t0 = last;
      const step = (t) => {
        if (!alive) return; if (!homeOn()) { toyAbort && toyAbort(); return; }
        const d = Math.min(.033, (t - last) / 1000); last = t; const R0 = rr(), floor = R0.height * .9, tired = t - t0 > 30000 || got === N;
        st.vy = Math.min(tired ? 230 : 190, st.vy + (tired ? 320 : 230) * d); st.x += st.dir * R0.width * .2 * d; st.y += st.vy * d;
        if (st.x < 34) { st.x = 34; st.dir = 1; } if (st.x > R0.width - 34) { st.x = R0.width - 34; st.dir = -1; }
        if (st.y < 26) { st.y = 26; st.vy = Math.max(0, st.vy); }
        st.a = clamp(st.vy / 9, -24, 24);
        stars.forEach(s => {
          if (s.got || Math.hypot(s.x - st.x, s.y - st.y) > pl.offsetWidth * .62) return;
          s.got = true; got++; s.el.classList.add('get'); setTimeout(() => s.el.remove(), 450); Snd.note(523 * Math.pow(2, [0, 2, 4, 7, 9, 12][got - 1] / 12)); sky.querySelector('b').textContent = got; if (t - hopT > 500) { hopT = t; petHop(); }
          if (got === N) speak('home', level() === 'talk' ? '별을 다 모았다! 우와아!' : L3('care')); else if (got === 3) speak('home', level() === 'talk' ? pick(['후~ 후~ 잘한다!', '벌써 별이 3개야!']) : L3('care'), { silent: true });
        });
        if (t - chaseT > 260) { chaseT = t; chase(st.x); }
        if (st.y >= floor) { st.y = floor; st.a = 0; set(); return landed(); }
        set(); requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const landed = () => {
      Snd.pop(); petHop(); if (hint) { hint.remove(); hint = null; } if (got === N) { Snd.combo(); sparks($('room'), 16, st.x, rr().height * .6); }
      setTimeout(() => {
        if (!alive || tok !== toySeq) return;
        // 비행기는 바람을 타고 스스로 제자리로 돌아간다
        pl.style.transition = 'transform .9s ease-in-out'; st.x = b.left + b.width / 2; st.y = b.top + b.height * .5; set();
        setTimeout(() => { if (!alive || tok !== toySeq) return; clean(); toyEnd(tok, level() === 'talk' ? (got === N ? '별 6개를 다 모았어! 바람 최고야!' : got ? `별을 ${got}개 모았어! 또 날리자!` : '슝~ 다음엔 후~ 불어서 별을 모으자!') : TL('plane', 'end')); }, 950);
      }, 700);
    };
  }

  // ---- 4. 털실: 손가락으로 방에 실 그림을 그리면 모양을 알아맞히고, 친구가 쫓아다니며 실을 감는다 ----
  // 그린 선을 꺾이는 점만 남겨 줄인다(라머-더글러스-포이커)
  function simplify(P, eps) {
    if (P.length < 3) return P.slice(); const [ax, ay] = P[0], [bx, by] = P[P.length - 1], L = Math.hypot(bx - ax, by - ay); let m = 0, k = 0;
    for (let i = 1; i < P.length - 1; i++) { const d = L < 1 ? Math.hypot(P[i][0] - ax, P[i][1] - ay) : Math.abs((bx - ax) * (ay - P[i][1]) - (ax - P[i][0]) * (by - ay)) / L; if (d > m) { m = d; k = i; } }
    return m <= eps ? [P[0], P[P.length - 1]] : simplify(P.slice(0, k + 1), eps).slice(0, -1).concat(simplify(P.slice(k), eps));
  }
  function yarnShape(P, len) {
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), diag = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), A = P[0], Z = P[P.length - 1];
    if (Math.hypot(A[0] - Z[0], A[1] - Z[1]) > len * .18 || len < 200) return simplify(P, diag * .05).length <= 2 ? 'line' : 'wave';
    if (len > diag * 5.2) return 'wave'; // 여러 번 겹친 낙서
    let V = simplify(P, diag * .07).slice(0, -1);
    V = V.filter((v, i) => { const a = V[(i + V.length - 1) % V.length], c = V[(i + 1) % V.length]; let t = Math.abs(Math.atan2(v[1] - a[1], v[0] - a[0]) - Math.atan2(c[1] - v[1], c[0] - v[0])); if (t > Math.PI) t = 2 * Math.PI - t; return t > .42; });
    return V.length <= 3 ? 'tri' : V.length === 4 ? 'sq' : V.length === 5 ? 'penta' : 'circle';
  }
  function yarnPlay(tok, e, el, b) {
    $('room-bg').innerHTML = roomSVG('yarn'); $('room').classList.add('toyplay');
    const ys = Math.max(38, Math.min(60, rr().width * .045));
    const yb = mk('tyarn', PX ? psvg('yarn', 40, 40) : `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#F7A0C1" stroke="#E5679A" stroke-width="2"/><path d="M5 14 q15 6 30 -2 M3 22 q17 8 34 -2 M9 32 q12 3 22 -6 M15 3 q-5 17 4 34" stroke="#E5679A" stroke-width="1.7" fill="none"/></svg>`);
    yb.style.width = yb.style.height = ys + 'px';
    const th = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); th.setAttribute('class', 'tthread draw'); th.innerHTML = PX ? '<path class="yo"/><path class="ym"/><path class="yh"/><path class="ys"/>' : '<path d=""/>'; if (PX) th.setAttribute('shape-rendering', 'crispEdges'); $('room').appendChild(th);
    let alive = true, P = [], rot = 0, pad = null, idle = null, hint = eggHint('손가락으로 바닥에 실 그림을 그려 보세요');
    const at = (x, y) => { yb.style.transform = `translate(${x - ys / 2}px, ${y - ys / 2}px) rotate(${rot}deg)`; };
    const line = (Q) => {
      if (!PX) { th.firstChild.setAttribute('d', Q.length < 2 ? '' : 'M' + Q.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')); return; }
      const c = 4, cells = [], seen = new Set();
      const dot = (x, y) => { const k = x + ',' + y; if (!seen.has(k)) { seen.add(k); cells.push([x * c, y * c]); } };
      for (let i = 1; i < Q.length; i++) {
        let x = Math.round(Q[i - 1][0] / c), y = Math.round(Q[i - 1][1] / c); const X = Math.round(Q[i][0] / c), Y = Math.round(Q[i][1] / c), dx = Math.abs(X - x), dy = -Math.abs(Y - y), sx = x < X ? 1 : -1, sy = y < Y ? 1 : -1;
        let err = dx + dy; dot(x, y);
        while (x !== X || y !== Y) { const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } dot(x, y); }
      }
      const sq = (list, off, size) => list.map(([x, y]) => `M${x + off} ${y + off}h${size}v${size}h-${size}z`).join('');
      const [yo, ym, yh, ys2] = th.children;
      yo.setAttribute('d', sq(cells, -4, 12)); ym.setAttribute('d', sq(cells, -2, 8));
      yh.setAttribute('d', sq(cells.filter((p, i) => i % 4 === 0), -2, 4)); ys2.setAttribute('d', sq(cells.filter((p, i) => i % 4 === 2), 2, 4));
    };
    const clean = () => { alive = false; clearTimeout(idle); clearInterval(watch); yb.remove(); th.remove(); if (pad) pad.remove(); if (hint) hint.remove(); };
    toyAbort = () => { clean(); toyEnd(tok); };
    const watch = setInterval(() => { if (alive && !homeOn()) toyAbort && toyAbort(); }, 400);
    const add = (ev) => { if (!alive) return; const r = rr(), x = clamp(ev.clientX - r.left, ys / 2, r.width - ys / 2), y = clamp(ev.clientY - r.top, roomBox(0, 440, 1000, 640).top + ys / 2, r.height - ys / 2), l = P[P.length - 1]; /* 털실은 바닥에서만 굴린다 */ if (l && Math.hypot(x - l[0], y - l[1]) < 5) return; if (l) rot += (x - l[0]) * 1.6; P.push([x, y]); at(x, y); line(P); if (P.length % 6 === 0) Snd.fluff(); if (P.length % 10 === 0) chase(x); };
    const L = () => P.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
    const done = () => {
      if (!alive) return; const len = L(); clearTimeout(idle);
      if (len < 90) { // 너무 짧으면 방 아무 데서나 다시 그릴 수 있게
        P = []; line(P); if (hint) { hint.classList.remove('pulse'); void hint.offsetWidth; hint.classList.add('pulse'); }
        idle = setTimeout(() => { if (alive) { clean(); toyEnd(tok); } }, 12000);
        if (!pad) { pad = mk('tsky', ''); pad.addEventListener('pointerdown', (ev) => { ev.preventDefault(); clearTimeout(idle); try { pad.setPointerCapture(ev.pointerId); } catch (x) {} P = []; add(ev); listen(pad, add, done); }); }
        return;
      }
      if (pad) { pad.remove(); pad = null; } if (hint) { hint.remove(); hint = null; }
      const k = yarnShape(P, len), cm = Math.max(10, Math.round(len / rr().width * 40) * 10), talk = level() === 'talk';
      const T = { tri: '세모다! 꼭짓점이 3개!', sq: '네모다! 꼭짓점이 4개!', penta: '오각형이다! 꼭짓점이 5개!', circle: '동그라미다! 동글동글~', line: `쭉 뻗은 줄이다! ${cm} cm쯤 돼!`, wave: `꼬불꼬불 길이다! ${cm} cm쯤 돼!` }[k];
      th.dataset.shape = k; petHop(); Snd.ok(); speak('home', talk ? T + ' 내가 돌돌 감을게!' : L3('care'));
      setTimeout(() => {
        if (!alive || tok !== toySeq) return; const D = clamp(len / .7, 1400, 4200), seg = [0]; for (let i = 1; i < P.length; i++) seg.push(seg[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
        const t0 = performance.now(); let chaseT = 0, hopT = 0;
        // 실 끝에서 처음까지 공이 실을 감으며 돌아오고, 친구가 공을 쫓아다닌다
        const wind = (t) => {
          if (!alive) return; const f = clamp((t - t0) / D, 0, 1), want = seg[seg.length - 1] * (1 - f); let i = seg.findIndex(s => s >= want); if (i < 1) i = 1;
          const g = clamp((want - seg[i - 1]) / Math.max(1, seg[i] - seg[i - 1]), 0, 1), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * g, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * g;
          line(P.slice(0, i).concat([[x, y]])); rot -= 9; at(x, y);
          if (t - chaseT > 160) { chaseT = t; chase(x); } const pb = petBox(); if (Math.abs(pb.x - x) < pb.w * .4 && t - hopT > 800) { hopT = t; petHop(); Snd.pop(); }
          if (f < 1) requestAnimationFrame(wind); else { line([]); setTimeout(() => { if (!alive || tok !== toySeq) return; clean(); toyEnd(tok, TL('yarn', 'end')); }, 350); }
        };
        requestAnimationFrame(wind);
      }, 1700);
    };
    add(e); speak('home', TL('yarn', 'go')); listen(el, add, done);
  }

  // ---- 5. 블록 쌓기: 나 한 번, 친구 한 번 번갈아 쌓는다. 어디에 쌓아도 되고, 다 쌓으면 친구가 넘어뜨려도 되는지 묻는다 ----
  function blockPlay(tok, e, el, b) {
    $('room-bg').innerHTML = roomSVG('blocks'); $('room').classList.add('toyplay');
    const r = rr(), small = r.width < 520, per = small ? 3 : 4, rows = 2 + (perkLv('blocks') >= 2 ? 1 : 0) + (perkLv('blocks') >= 3 ? 1 : 0), n = per * rows, u = clamp(Math.min(r.width * .055, r.height * .085), 34, 58), floor = r.height * .93, talk = level() === 'talk', gap = 8;
    const COL = ['#F7A0C1', '#8FE0C9', '#9EC2F2', '#FFB9A6', '#C9B8FF', '#FFD36E', '#A8DDF5', '#F9C0D9'];
    const right = b.left + b.width / 2 > r.width / 2, tw = Math.max(...Array.from({ length: rows }, (_, row) => { let w = gap; for (let i = row * per; i < (row + 1) * per; i++) w += (i % 2 ? 1 : 2) * u + gap; return w; }));
    const tx = right ? r.width - tw - 10 : 10, th = u * rows + gap * (rows + 1), zone = right ? [8, tx - 8] : [tx + tw + 8, r.width - 8];
    const lay = mk('tblocks', `<div class="ttray" style="left:${tx}px;top:${floor - th}px;width:${tw}px;height:${th}px"><i></i></div><div class="tghost"></div><button class="btn small tdone">그만할래요</button>`);
    const hint = eggHint(''), ghost = lay.querySelector('.tghost'); let alive = true, turn = 'busy', topB = null; const set = [];
    const blocks = [...Array(n)].map((_, i) => {
      const wide = i % 2 === 0, d = document.createElement('div'); d.className = 'tblk' + (wide ? '' : ' cube'); Object.assign(d.style, { width: (wide ? 2 : 1) * u + 'px', height: u + 'px', background: PX ? `url(img/props/${wide ? 'block' : 'cube'}${i % 8}.webp?v=${PXV}) center / 100% 100% no-repeat` : COL[i % 8] }); lay.appendChild(d);
      return { el: d, cube: !wide, w: (wide ? 2 : 1) * u, h: u, x: 0, y: 0, rot: 0, lv: 0 };
    });
    Array.from({ length: rows }, (_, row) => row).forEach(row => { let x = tx + gap; blocks.slice(row * per, (row + 1) * per).forEach(B => { B.hx = B.x = x; B.hy = B.y = floor - gap - u - row * (u + gap); x += B.w + gap; }); });
    const put = (B) => { B.el.style.transform = `translate(${B.x}px, ${B.y}px) rotate(${B.rot}deg)`; };
    const fly = (B, x, y, rot = 0) => { B.el.classList.add('anim'); B.x = x; B.y = y; B.rot = rot; put(B); };
    blocks.forEach(put);
    const tray = () => blocks.filter(B => !B.on), wait = (ms, f) => setTimeout(() => { if (alive && tok === toySeq) f(); }, ms);
    const ext = () => { hint.remove(); clearInterval(watch); $('room').querySelectorAll('.askfall').forEach(x => x.remove()); };
    const close = (ln) => { if (!alive) return; alive = false; ext(); lay.classList.add('away'); setTimeout(() => lay.remove(), 300); toyEnd(tok, ln); };
    toyAbort = () => { alive = false; ext(); lay.remove(); toyEnd(tok); };
    const watch = setInterval(() => { if (alive && !homeOn()) toyAbort && toyAbort(); }, 400);
    lay.querySelector('.tdone').onclick = () => { Snd.tap(); close(set.length ? (talk ? '재밌었다! 또 쌓자!' : L3('care')) : null); };
    // 이 블록을 x에 놓으면 어디에 얹히나: 아래에 겹치는 블록 중 가장 높은 것, 없으면 바닥
    const land = (B, x) => {
      const un = set.filter(q => q.x < x + B.w - 3 && q.x + q.w > x + 3), y = un.length ? Math.min(...un.map(q => q.y)) : floor, sup = un.filter(q => Math.abs(q.y - y) < 2), cx = x + B.w / 2;
      return { y: y - B.h, sup, lv: sup.length ? Math.max(...sup.map(q => q.lv)) + 1 : 1, ok: !sup.length || (cx >= Math.min(...sup.map(q => q.x)) && cx <= Math.max(...sup.map(q => q.x + q.w))) };
    };
    const settle = (B, x, p) => {
      B.on = true; B.lv = p.lv; B.el.classList.add('stacked'); fly(B, x, p.y); set.push(B); topB = B; Snd.pop();
      wait(320, () => set.forEach(q => { q.el.classList.remove('wob'); void q.el.offsetWidth; q.el.classList.add('wob'); }));
    };
    // 친구가 설 자리: 탑 옆 (자리가 넓은 쪽)
    const side = () => { const cx = topB ? topB.x + topB.w / 2 : (zone[0] + zone[1]) / 2, w = petBox().w, s = cx - zone[0] > zone[1] - cx ? -1 : 1; return clamp((cx + s * (u + w * .62)) / rr().width * 100, 8, 92); };
    const walk = (pct, f) => { if (goTo(pct, () => { if (alive && tok === toySeq) f(); }, true) === false) f(); };
    const full = () => !tray().length || (topB && topB.y < u * 1.6);
    const myTurn = () => { if (full()) return allDone(); turn = 'me'; lay.classList.add('mine'); hint.textContent = '내 차례! 블록을 끌어서 쌓고 싶은 곳에 놓아요'; };
    const petTurn = () => {
      if (full()) return allDone(); turn = 'pet'; lay.classList.remove('mine'); hint.textContent = `${NM()} 차례예요. 잘 쌓는지 봐 주세요`;
      const T = tray(), B = T[Math.floor(Math.random() * T.length)];
      walk(clamp((B.x + B.w / 2) / rr().width * 100, 8, 92), () => {
        petHop(); Snd.pop(); let on = true;
        const carry = () => { if (!on || !alive) return; B.el.classList.remove('anim'); const hs = headSpot(); B.x = hs.x - B.w / 2; B.y = hs.y - B.h + 3; put(B); requestAnimationFrame(carry); };
        wait(250, () => {
          carry(); walk(side(), () => {
            faceTo($('walker'), (topB.x + topB.w / 2) / rr().width * 100); // 플레이어가 놓은 블록 쪽을 쳐다보고
            wait(600, () => {
            on = false; const x = clamp(topB.x + topB.w / 2 - B.w / 2 + R(-10, 10) * u / 70, zone[0], zone[1] - B.w), p = land(B, x);
            fly(B, x, p.y - u * .9); wait(330, () => { settle(B, x, p); petHop(); speak('home', talk ? pick([`영차! ${B.lv}층!`, `나도 쌓았다! ${B.lv}층이야!`, '살살… 됐다! 네 차례!']) : L3('care'), { silent: true }); wait(800, myTurn); });
            });
          });
        });
      });
    };
    blocks.forEach(B => B.el.addEventListener('pointerdown', (ev) => {
      if (!alive || B.on) return; if (turn !== 'me') { hint.classList.remove('pulse'); void hint.offsetWidth; hint.classList.add('pulse'); return; }
      ev.preventDefault(); try { B.el.setPointerCapture(ev.pointerId); } catch (x) {}
      const R0 = rr(), ox = ev.clientX - R0.left - B.x, oy = ev.clientY - R0.top - B.y; B.el.classList.remove('anim'); B.el.classList.add('held'); poked(); turn = 'hold';
      const inZone = () => { const c = B.x + B.w / 2; return c > zone[0] && c < zone[1]; };
      const spot = () => clamp(B.x, zone[0], zone[1] - B.w);
      const mv = (m) => { const c = rr(); B.x = m.clientX - c.left - ox; B.y = m.clientY - c.top - oy; put(B); const z = inZone(); ghost.style.opacity = z ? 1 : 0; if (z) { const x = spot(), p = land(B, x); Object.assign(ghost.style, { transform: `translate(${x}px, ${p.y}px)`, width: B.w + 'px', height: B.h + 'px' }); ghost.classList.toggle('bad', !p.ok); } };
      listen(B.el, mv, () => {
        B.el.classList.remove('held'); ghost.style.opacity = 0; if (!alive) return;
        if (!inZone()) { fly(B, B.hx, B.hy); turn = 'me'; return; }
        const x = spot(), p = land(B, x); turn = 'busy'; lay.classList.remove('mine');
        if (p.ok) { settle(B, x, p); speak('home', talk ? pick([`${B.lv}층! 이제 내 차례야!`, '차곡차곡~ 나도 할래!', '좋아, 나도 쌓을게!']) : L3('care'), { silent: true }); wait(700, petTurn); return; }
        // 끝에 너무 걸쳐 놓으면 기우뚱하다 떨어져서 상자로 돌아온다
        const s = x + B.w / 2 < Math.min(...p.sup.map(q => q.x)) ? -1 : 1; fly(B, x, p.y);
        wait(320, () => { fly(B, clamp(x + s * u, 0, rr().width - B.w), floor - B.h, s * 90); Snd.boing(); speak('home', talk ? pick(['앗, 떨어졌다! 괜찮아, 다시!', '기우뚱! 가운데에 놓아 볼까?']) : '(앗! 하고 놀라요)', { silent: true }); wait(800, () => { fly(B, B.hx, B.hy); myTurn(); }); });
      });
    }));
    const allDone = () => {
      turn = 'end'; lay.classList.remove('mine'); hint.remove(); const H = Math.max(...set.map(q => q.lv)), c = set.filter(q => q.cube).length;
      Snd.combo(); sparks($('room'), 14, topB.x + topB.w / 2, Math.max(40, topB.y)); petHop(); speak('home', talk ? `우와, ${H}층 탑이다! 정육면체 ${c}개, 직육면체 ${set.length - c}개로 쌓았어!` : L3('care'));
      wait(2600, ask);
    };
    const ask = () => {
      speak('home', talk ? '있잖아… 이거 넘어뜨려도 돼?' : '(넘어뜨려도 되는지 탑을 빤히 바라봐요)');
      const k = mk('prepcard askfall', `<b>탑을 넘어뜨려도 될까요?</b><div><button class="btn primary small" data-k="y">응, 와르르!</button><button class="btn small" data-k="n">아니, 더 볼래</button></div>`);
      k.querySelectorAll('[data-k]').forEach(q => q.onclick = () => { Snd.tap(); k.remove(); if (q.dataset.k === 'y') knock(); else keep(); });
    };
    const keep = () => {
      speak('home', talk ? '알았어! 우리가 쌓은 탑, 더 구경하자.' : '(고개를 끄덕이고 탑을 구경해요)');
      const box = document.createElement('div'); box.className = 'tkeep'; box.innerHTML = '<button class="btn primary small" data-k="y">이제 넘어뜨리기</button><button class="btn small" data-k="t">정리하기</button>'; lay.querySelector('.tdone').remove(); lay.appendChild(box);
      box.querySelector('[data-k="y"]').onclick = () => { Snd.tap(); box.remove(); knock(); };
      box.querySelector('[data-k="t"]').onclick = () => { Snd.tap(); box.remove(); tidy(); };
      wait(90000, () => { if (box.isConnected) { box.remove(); tidy(); } });
    };
    const tidy = () => { [...set].reverse().forEach((B, i) => wait(i * 160, () => { fly(B, B.hx, B.hy); Snd.tap(); })); wait(set.length * 160 + 500, () => close(talk ? '차곡차곡 정리 끝! 또 쌓자!' : L3('care'))); };
    const knock = () => {
      const tcx = topB.x + topB.w / 2, pb = petBox(), s = pb.x < tcx ? 1 : -1, back = clamp((tcx - s * (u * 3 + pb.w * .5)) / rr().width * 100, 6, 94), dn = lay.querySelector('.tdone');
      if (dn) dn.remove(); speak('home', talk ? '간다~ 하나, 둘, 셋!' : '(두 발을 동동 굴러요)', { silent: !talk });
      walk(back, () => wait(500, () => walk(clamp((tcx - s * u * .6) / rr().width * 100, 6, 94), () => {
        petHop(); Snd.boing(); let last = performance.now(); const t0 = last;
        set.forEach(B => { B.el.classList.remove('anim', 'wob'); B.vx = s * (60 + B.lv * 55 + R(0, 120)); B.vy = -R(40, 190); B.vr = s * R(90, 360); B.hit = 0; });
        const fall = (t) => {
          if (!alive) return; const d = clamp((t - last) / 1000, 0, .033); last = t; const W = rr().width;
          set.forEach(B => {
            if (B.rest) return; B.vy += 1900 * d; B.x += B.vx * d; B.y += B.vy * d; B.rot += B.vr * d; if (B.x < 0) { B.x = 0; B.vx *= -.4; } if (B.x > W - B.w) { B.x = W - B.w; B.vx *= -.4; }
            if (B.y > floor - B.h) { B.y = floor - B.h; if (B.hit < 2 && B.vy > 160) { B.hit++; B.vy *= -.32; B.vx *= .55; B.vr *= .4; Snd.pop(); } else { B.rest = true; B.rot = Math.round(B.rot / 180) * 180; B.el.classList.add('anim'); } } put(B);
          });
          if (t - t0 < 2600 && set.some(B => !B.rest)) requestAnimationFrame(fall);
        };
        requestAnimationFrame(fall); speak('home', talk ? '와르르르!!' : L3('care'), { silent: true }); wait(2600, () => close(TL('blocks', 'end')));
      })));
    };
    speak('home', TL('blocks', 'go')); hint.textContent = '나 한 번, 친구 한 번! 번갈아 쌓아요'; walk(side(), () => wait(500, myTurn));
  }

  // ---------- 책장: 책 속 수수께끼 (문제 1개씩, 계속 읽을 수 있다) ----------
  let rq = null;
  function openRiddle() {
    $('riddle-pet').innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc());
    nextRiddle(); overlay('ov-riddle', true);
  }
  function rsay(t) { const b = $('riddle-say'); b.querySelector('span').innerHTML = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); emoteText('riddle', t); }
  // 친구가 틀린 답을 말하는 말투 / 아이가 고쳐 줬을 때 / 같이 틀렸을 때
  const TEACH_SAY = {
    bunny: (x) => `깡총! 내 생각엔 정답이 <b>${x}</b> 맞지? 확인해 줄래?`, cloud: (x) => `몽실몽실… 정답은 <b>${x}</b> 아닐까? 맞는지 봐 줘!`,
    puppy: (x) => `멍! 나는 <b>${x}</b>라고 생각해! 맞아?`, kitty: (x) => `냥~ <b>${x}</b> 아닐까? 틀렸으면 알려 줘.`, dragon: (x) => `흠, 내 계산으로는 정답이 <b>${x}</b>인 것 같군. 틀렸다면 바로잡아 주겠나?`
  };
  const TEACH_OK = { bunny: '아하, 그렇구나! 가르쳐 줘서 고마워! 이제 안 헷갈릴래.', cloud: '아~ 그렇게 하는 거였구나! 고마워, 선생님!', puppy: '우와, 네가 맞아! 가르쳐 줘서 고마워, 멍!', kitty: '…그렇네. 네가 맞아. 가르쳐 줘서 고마워, 냥.', dragon: '과연, 내가 틀렸군. 가르쳐 줘서 고맙다. 다음엔 내가 맞히겠다!' };
  const TEACH_NO = { bunny: '앗, 우리 둘 다 헷갈렸네! 정답은 <b>{a}</b>래. 같이 다시 해 보자!', cloud: '어머, 같이 틀렸네… 정답은 <b>{a}</b>래. 다음엔 같이 이기자!', puppy: '으앙, 같이 틀렸다! 정답은 <b>{a}</b>래. 다음엔 꼭 맞히자!', kitty: '…같이 틀렸네. 정답은 <b>{a}</b>래. 다음엔 안 틀려.', dragon: '크윽, 함께 틀렸군. 정답은 <b>{a}</b>라 한다. 다음엔 같이 이기자!' };
  // 가끔 친구가 일부러 틀린 답을 말하고, 아이가 바로잡아 준다 (말하는 단계부터, 6문제 이상 간격)
  function maybeTeach(q, themed) {
    q.teach = null;
    if (level() === 'talk' && S.stage >= 5 && !S.sick && !q.review && !q.retry && (q.type >= 0 || themed) && S.total - (S.teachAt || -99) >= 6 && Math.random() < (typeof window.__teachP === 'number' ? window.__teachP : .22)) { q.teach = pick(q.choices.filter(c => c !== q.ans)); S.teachAt = S.total; }
    return q.teach;
  }
  // 이웃·물감 공방 같은 곳에서 답을 낸 뒤 덧붙이는 펫의 한마디 (보상도 여기서 준다)
  function teachNote(q, ok, c) {
    if (!q || !q.teach) return '';
    if (ok) { S.candy += 1; S.teach = (S.teach || 0) + 1; S.log.push({ e: 'teach', u: q.unit }); if (dayCap('teach', 3)) addFriend(2); return `<br><b>${NM()}</b>: ${TEACH_OK[S.kind]} (별사탕 +1 더!)`; }
    return c === q.teach ? `<br><b>${NM()}</b>: ${TEACH_NO[S.kind].replace('{a}', q.ans)}` : '';
  }
  function nextRiddle() {
    rq = nextQ0(); const U = Prob.UNITS[rq.unit]; maybeTeach(rq);
    rsay(rq.teach ? TEACH_SAY[S.kind](rq.teach) : L4('read')); $('rq-more').style.display = 'none';
    const tag = $('rq-tag'); tag.innerHTML = `${U.sem}학기 · ${U.name} ${SC('+1')}${rq.teach ? ' · 친구를 도와줘요' : ''}`; tag.classList.toggle('s1', U.sem === 1);
    $('rq-fig').innerHTML = rq.fig; $('rq-text').innerHTML = rq.q; $('rq-text').classList.toggle('long', rq.q.replace(/<[^>]+>/g, '').length > 34 || !!rq.fig);
    const box = $('rq-choices'); box.innerHTML = ''; box.className = 'choices' + (rq.choices.length === 3 ? ' three' : '');
    rq.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch' + (rq.txt ? ' txt' : ''); b.innerHTML = c; b.onclick = () => riddleAnswer(b, c); box.appendChild(b); });
    rq.lock = false; save();
  }
  function riddleAnswer(btn, c) {
    if (rq.lock) return; rq.lock = true; const ok = c === rq.ans, st = S.stats[rq.unit] || (S.stats[rq.unit] = { c: 0, w: 0 }); S.total++; rec(rq.unit, ok, rq);
    const all = [...$('rq-choices').children];
    if (ok) {
      btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim')); st.c++; S.correct++; S.today++; S.candy += 1; S.xp += 1;
      Snd.ok(); rsay(rq.teach ? TEACH_OK[S.kind] + ' <small>(별사탕 +1 더!)</small>' : L4('riddleOk')); $('riddle-pet').innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc());
      if (rq.teach) { S.candy += 1; S.teach = (S.teach || 0) + 1; S.log.push({ e: 'teach', u: rq.unit }); if (dayCap('teach', 3)) addFriend(2); }
    } else {
      btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === rq.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); }); st.w++;
      if (!S.review.some(r => r.unit === rq.unit && r.type === rq.type)) S.review.push({ unit: rq.unit, type: rq.type, due: S.total + R(3, 6) });
      Snd.no(); rsay(rq.teach && c === rq.teach ? TEACH_NO[S.kind].replace('{a}', rq.ans) : L4('riddleNo', { a: rq.ans })); $('riddle-pet').innerHTML = Art.draw(S.kind, S.stage, 'sad', showAcc());
    }
    $('rq-more').style.display = ''; hud(); save();
  }
  $('rq-more').onclick = () => { Snd.tap(); nextRiddle(); };
  $('rq-close').onclick = () => {
    Snd.tap(); overlay('ov-riddle', false);
    if (canGrow()) setTimeout(() => levelUp(), 300);
  };

  // =====================================================================
  // 텃밭: 씨앗을 심고, 문제를 풀어 물을 주면 실제 하루가 지날 때마다 자란다. 수확물은 요리 재료
  // =====================================================================
  const SEEDS = {
    berry: { name: '딸기', get: 'berry', getName: '딸기' },
    carrot: { name: '당근', get: 'carrot', getName: '당근' },
    flower: { name: '꿀꽃', get: 'honey', getName: '꿀' }
  };
  const ING_NAME = { berry: '딸기', carrot: '당근', honey: '꿀' };
  const NEED = { milk: 'berry', cake: 'carrot', pancake: 'honey' }; // 요리에 필요한 재료
  const RIPE = 3; // 0 씨앗 → 1 새싹 → 2 잎 → 3 수확
  function initGarden() {
    if (!S.garden) S.garden = [null, null, null, null];
    if (!S.pantry) S.pantry = { berry: 2, carrot: 2, honey: 2 }; // 처음엔 조금 나눠 준다
  }
  // 물을 준 다음 날이 되면 한 단계 자란다
  function growGarden() {
    initGarden();
    S.garden.forEach(p => { if (p && p.stage < RIPE && p.watered != null && p.watered < S.days) { p.stage++; p.watered = null; } });
  }
  function plantSVG(seed, stage) {
    if (Art.pixHas(S.kind)) {
      // 도트 식물: 흙 위에 씨앗·새싹·잎, 다 자라면 씨앗 종류별 열매
      const GM = { soil: [28, 22], seed: [26, 24], sprout: [26, 26], leaf: [26, 26], berry: [31, 33], carrot: [30, 40], flower: [28, 41] };
      const n = !seed ? 'soil' : stage <= 0 ? 'seed' : stage === 1 ? 'sprout' : stage === 2 ? 'leaf' : seed, [w, h] = GM[n], k = 1.8;
      return `<svg viewBox="0 0 80 80"><image href="img/garden/${n}.webp?v=${VERSION.slice(1)}" x="${(40 - w * k / 2).toFixed(1)}" y="${(76 - h * k).toFixed(1)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}"/></svg>`;
    }
    const soil = `<ellipse cx="40" cy="66" rx="34" ry="10" fill="#B98A6A"/><ellipse cx="40" cy="63" rx="30" ry="7" fill="#C99A78"/>`;
    if (!seed) return `<svg viewBox="0 0 80 80">${soil}<g fill="#A37656"><circle cx="30" cy="63" r="1.6"/><circle cx="48" cy="62" r="1.6"/></g></svg>`;
    const leaf = (x, y, r, s = 1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0 C-6 -10 -2 -20 0 -22 C2 -20 6 -10 0 0Z" fill="#7FCF95" stroke="#4FAA6C" stroke-width="1.6"/>`;
    let g = '';
    if (stage === 0) g = `<ellipse cx="40" cy="60" rx="7" ry="4" fill="#8C6248"/><circle cx="40" cy="58" r="2" fill="#C9A27E"/>`;
    if (stage === 1) g = `<path d="M40 62 v-10" stroke="#4FAA6C" stroke-width="3"/>${leaf(40, 52, -40, .6)}${leaf(40, 52, 40, .6)}`;
    if (stage === 2) g = `<path d="M40 62 v-20" stroke="#4FAA6C" stroke-width="3.4"/>${leaf(40, 50, -55, .9)}${leaf(40, 50, 55, .9)}${leaf(40, 42, -20, .8)}${leaf(40, 42, 20, .8)}`;
    if (stage >= RIPE) {
      if (seed === 'berry') g = `<path d="M40 62 v-16" stroke="#4FAA6C" stroke-width="3"/>${leaf(32, 50, -60)}${leaf(48, 50, 60)}${leaf(40, 44, 0, .9)}${[[26, 54], [54, 54], [40, 36]].map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 -6 C7 -7 9 0 6 6 C4 9 -4 9 -6 6 C-9 0 -7 -7 0 -6Z" fill="#F2678F" stroke="#C9466F" stroke-width="1.4"/><path transform="translate(${x} ${y - 6})" d="M-4 0 l2 -3 2 2 2 -2 2 3z" fill="#7FCF95"/>`).join('')}`;
      if (seed === 'carrot') g = `${leaf(40, 52, -30, 1.1)}${leaf(40, 52, 30, 1.1)}${leaf(40, 52, 0, 1.2)}<path d="M33 56 h14 l-7 10z" fill="#FFA05A" stroke="#D9742F" stroke-width="1.8" stroke-linejoin="round"/>`;
      if (seed === 'flower') g = `<path d="M40 62 v-26" stroke="#4FAA6C" stroke-width="3"/>${leaf(40, 52, -50, .8)}${leaf(40, 52, 50, .8)}${[0, 72, 144, 216, 288].map(a => `<circle cx="${40 + Math.cos(a * Math.PI / 180) * 7}" cy="${30 + Math.sin(a * Math.PI / 180) * 7}" r="6" fill="#FFD36E" stroke="#E8A93C" stroke-width="1.2"/>`).join('')}<circle cx="40" cy="30" r="5" fill="#E5679A"/><g transform="translate(58 22)"><ellipse rx="5" ry="4" fill="#FFD36E" stroke="#4A3552" stroke-width="1.2"/><path d="M-1 -4 v8 M2 -4 v8" stroke="#4A3552" stroke-width="1.2"/><ellipse cx="-2" cy="-5" rx="3" ry="2" fill="#fff" opacity=".9"/></g>`;
    }
    return `<svg viewBox="0 0 80 80">${soil}${g}</svg>`;
  }
  const ingIcon = (k) => CookFX.ing(k === 'honey' ? 'honey' : k);
  let gq = null, gPlot = -1;
  function openGarden() {
    growGarden(); save(); gq = null; renderGarden(); overlay('ov-garden', true);
  }
  function renderGarden() {
    initGarden();
    $('garden-pantry').innerHTML = Object.keys(ING_NAME).map(k => `<span class="pan"><span class="pi">${ingIcon(k)}</span>${ING_NAME[k]} <b>${S.pantry[k] || 0}</b></span>`).join('');
    $('garden-quiz').style.display = gq ? '' : 'none'; $('garden-plots').style.display = gq ? 'none' : '';
    if (gq) return;
    $('garden-plots').innerHTML = S.garden.map((p, i) => {
      let st = '', btn = '';
      if (!p) { st = '빈 밭'; btn = `<button class="btn primary" data-act="plant" data-i="${i}">씨앗 심기</button>`; }
      else if (p.stage >= RIPE) { st = `${SEEDS[p.seed].name} 다 자랐어요!`; btn = `<button class="btn primary" data-act="harvest" data-i="${i}">수확하기</button>`; }
      else if (p.watered != null) { st = `${SEEDS[p.seed].name} · 물을 줬어요`; btn = `<small class="wait">내일 자라요</small>`; }
      else { st = `${SEEDS[p.seed].name} · ${['씨앗', '새싹', '잎'][p.stage]}`; btn = `<button class="btn" data-act="water" data-i="${i}">물 주기 (문제 1개) ${SC('+1')}</button>`; }
      return `<div class="plot ${p && p.watered != null ? 'wet' : ''}"><span class="pa">${plantSVG(p && p.seed, p ? p.stage : 0)}</span><b>${st}</b>${p && p.stage < RIPE ? `<span class="pbar"><i style="width:${(p.stage / RIPE) * 100}%"></i></span>` : ''}${btn}</div>`;
    }).join('');
    $('garden-plots').querySelectorAll('[data-act]').forEach(b => b.onclick = () => { Snd.tap(); gardenAct(b.dataset.act, +b.dataset.i); });
  }
  function gardenAct(act, i) {
    if (act === 'plant') {
      $('garden-plots').innerHTML = `<div class="seed-pick"><p class="sub">무엇을 심을까요?</p>${Object.keys(SEEDS).map(k => `<button class="pick" data-seed="${k}"><span class="pa">${plantSVG(k, RIPE)}</span><b>${SEEDS[k].name}</b><small>${SEEDS[k].getName} 2개 수확</small></button>`).join('')}</div>`;
      $('garden-plots').querySelectorAll('[data-seed]').forEach(b => b.onclick = () => { Snd.pop(); S.garden[i] = { seed: b.dataset.seed, stage: 0, watered: null }; S.log.push({ e: 'plant', id: b.dataset.seed }); save(); renderGarden(); toast('씨앗을 심었어요. <b>물</b>을 주면 내일 싹이 나요!'); });
    } else if (act === 'harvest') {
      const p = S.garden[i], k = SEEDS[p.seed].get; S.pantry[k] = (S.pantry[k] || 0) + 2; S.garden[i] = null;
      Snd.combo(); S.log.push({ e: 'harvest', id: k }); addFriend(2); save(); renderGarden(); toast(`<b>${ING_NAME[k]} 2개</b>를 거뒀어요! 요리에 쓸 수 있어요`);
    } else if (act === 'water') { gPlot = i; nextGardenQ(); }
  }
  // ---------- 물 주기: 물뿌리개를 손가락으로 끌어 흙 위에서 기울이면 물이 쏟아진다 ----------
  // 물뿌리개 그림: 몸통 안에 물 높이(lv 0~1)를 그린다. tap=true면 위에 수도꼭지와 물줄기까지
  let canN = 0;
  const CAN_BODY = 'M30 30 h50 a6 6 0 0 1 6 6 v40 a8 8 0 0 1 -8 8 h-46 a8 8 0 0 1 -8 -8 v-40 a6 6 0 0 1 6 -6z';
  function canSVG(tap) {
    const id = 'cnb' + (++canN);
    if (Art.pixHas(S.kind)) { // 도트 물뿌리개: 몸통 위에 물색을 곱해서(multiply) 물 높이를 보여 준다
      const im = (n, x, y, w, h) => `<image href="img/room/nest/${n}.webp?v=${VERSION.slice(1)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
      return `<svg data-px="1" viewBox="0 ${tap ? -46 : 0} 120 ${tap ? 136 : 90}" aria-hidden="true"><defs><clipPath id="${id}"><rect x="51" y="37" width="34" height="36" rx="3"/></clipPath></defs>
      ${tap ? im('tap', 22.8, -48.5, 51.2, 38.4) + '<rect class="cstream" x="53" y="-16" width="10" height="0" rx="4" fill="#7FB0EA"/>' : ''}
      ${im('can', 0, 0, 120, 90)}
      <g clip-path="url(#${id})" style="mix-blend-mode:multiply"><rect class="cw" x="51" y="73" width="34" height="0" fill="#5E9BEA"/></g><g clip-path="url(#${id})"><rect class="cws" x="51" y="73" width="34" height="2" fill="#fff" opacity="0"/></g></svg>`;
    }
    return `<svg viewBox="0 ${tap ? -46 : 0} 120 ${tap ? 136 : 90}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${CAN_BODY}"/></clipPath></defs>
    ${tap ? `<path d="M4 -36 H50 a8 8 0 0 1 8 8 v4" fill="none" stroke="#AEB9C8" stroke-width="10" stroke-linecap="round"/><rect x="48" y="-24" width="20" height="8" rx="3" fill="#8F9CAE"/><path d="M30 -36 v-6" stroke="#8F9CAE" stroke-width="4"/><rect x="22" y="-46" width="16" height="6" rx="3" fill="#F28F8F"/>
      <rect class="cstream" x="53" y="-16" width="10" height="0" rx="4" fill="#7FB0EA"/>` : ''}
    <path d="M86 40 q24 -4 24 22 q0 12 -14 16" fill="none" stroke="#5D8FD0" stroke-width="5" stroke-linecap="round"/>
    <path d="M26 44 L6 22" stroke="#5D8FD0" stroke-width="7" stroke-linecap="round"/><ellipse cx="5" cy="20" rx="6" ry="8" transform="rotate(-40 5 20)" fill="#7FB0EA" stroke="#5D8FD0" stroke-width="2.4"/>
    <path d="${CAN_BODY}" fill="#E4EFFC"/>
    <g clip-path="url(#${id})"><rect class="cw" x="20" y="84" width="72" height="0" fill="#6EA8EE"/><rect class="cws" x="20" y="84" width="72" height="3" fill="#B5D5FA" opacity="0"/></g>
    <path d="M36 40 v30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M58 52 l2 4 4.5 .6 -3.3 3.1 .8 4.5 -4 -2.2 -4 2.2 .8 -4.5 -3.3 -3.1 4.5 -.6z" fill="#FFD36E"/>
    <path d="${CAN_BODY}" fill="none" stroke="#5D8FD0" stroke-width="3"/></svg>`;
  }
  function setCan(el, lv, stream) {
    if (!el) return; const px = !!el.querySelector('[data-px]'), y = px ? 73 - 34 * Math.max(0, Math.min(1, lv)) : 84 - 54 * Math.max(0, Math.min(1, lv));
    const w = el.querySelector('.cw'), ws = el.querySelector('.cws'), sm = el.querySelector('.cstream');
    if (w) { w.setAttribute('y', y); w.setAttribute('height', (px ? 73 : 84) - y); }
    if (ws) { ws.setAttribute('y', px ? y : y - 1); ws.setAttribute('opacity', lv > .02 ? 1 : 0); }
    if (sm) sm.setAttribute('height', stream ? Math.max(0, y + 16) : 0);
  }
  let wcan = null;
  function startWatering(i) {
    const p = S.garden[i], N = 8;
    $('garden-quiz').style.display = 'none'; const box = $('garden-plots'); box.style.display = '';
    box.innerHTML = `<div class="wstage" id="wstage"><p class="sub whint">물뿌리개를 끌어다 흙 위에서 물을 뿌려 주세요</p>
      <div class="wplant">${plantSVG(p.seed, p.stage).replace(/<ellipse cx="40" cy="6[36]"[^>]*\/>/g, '')}</div>
      <div class="wsoil" id="wsoil">${'<i></i>'.repeat(N)}</div>
      <div class="wbar"><i id="wbar"></i></div>
      <div class="wcan" id="wcan">${canSVG(false)}</div></div>`;
    const st = $('wstage'), can = $('wcan'), soil = $('wsoil'), cells = [...soil.children], wet = new Array(N).fill(0);
    let drag = null, pour = false, last = 0, dripT = 0, raf = 0, done = false;
    wcan = { stop: () => { cancelAnimationFrame(raf); done = true; } };
    setCan(can, 1);
    const place = (x, y) => { can.style.left = x + 'px'; can.style.top = y + 'px'; };
    const sr = () => st.getBoundingClientRect();
    place(sr().width * .74, sr().height * .12);
    can.addEventListener('pointerdown', (e) => { const r = can.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { can.setPointerCapture(e.pointerId); } catch (x) {} can.classList.add('held'); e.preventDefault(); });
    can.addEventListener('pointermove', (e) => { if (!drag) return; const r = sr(); place(Math.max(-20, Math.min(r.width - can.offsetWidth + 20, e.clientX - r.left - drag.dx)), Math.max(0, Math.min(r.height - can.offsetHeight, e.clientY - r.top - drag.dy))); });
    const up = () => { drag = null; can.classList.remove('held', 'pour'); pour = false; };
    can.addEventListener('pointerup', up); can.addEventListener('pointercancel', up);
    const tick = (t) => {
      if (done) return; raf = requestAnimationFrame(tick);
      const r = sr(), c = can.getBoundingClientRect(), so = soil.getBoundingClientRect();
      // 물뿌리개 주둥이(왼쪽 위) 끝: 기울이면 아래쪽으로
      const sx = c.left + c.width * .06, sy = c.top + c.height * .3;
      pour = !!drag && sx > so.left - 10 && sx < so.right + 10 && sy < so.top - 10;
      can.classList.toggle('pour', pour);
      if (!pour) return;
      if (t - last > 45) {
        last = t; const d = document.createElement('i'); d.className = 'wdrop';
        const x0 = sx - r.left + (Math.random() * 14 - 7); d.style.left = x0 + 'px'; d.style.top = (sy - r.top) + 'px'; d.style.setProperty('--fall', (so.top - sy + 6) + 'px');
        st.appendChild(d); setTimeout(() => d.remove(), 520);
        const k = Math.floor((sx - so.left) / so.width * N);
        [k - 1, k, k + 1].forEach((j, q) => { if (j >= 0 && j < N) { wet[j] = Math.min(1, wet[j] + (q === 1 ? .06 : .025)); cells[j].style.setProperty('--w', wet[j]); cells[j].classList.toggle('full', wet[j] >= 1); } });
        const tot = wet.reduce((a, b) => a + b, 0) / N; $('wbar').style.width = (tot * 100) + '%'; setCan(can, 1 - tot);
        if (t - dripT > 380) { dripT = t; Snd.drip(); }
        if (wet.every(w => w >= 1)) finishWater(i);
      }
    };
    raf = requestAnimationFrame(tick);
  }
  function finishWater(i) {
    if (!wcan) return; wcan.stop(); wcan = null;
    const p = S.garden[i]; p.watered = S.days; S.log.push({ e: 'water' }); save();
    Snd.combo(); const st = $('wstage'); if (st) { st.classList.add('done'); sparks(st, 14); $('wstage').querySelector('.whint').textContent = '흙이 촉촉해졌어요! 내일 쑥 자랄 거예요'; }
    setTimeout(() => { if ($('ov-garden').classList.contains('on')) renderGarden(); }, 1800);
  }
  function nextGardenQ(q0) {
    gq = q0 || nextQ0(); renderGarden(); maybeTeach(gq);
    const U = Prob.UNITS[gq.unit]; const tag = $('gq-tag'); tag.innerHTML = `${U.sem}학기 · ${U.name} ${SC('+1')}${gq.teach ? ' · 친구를 도와줘요' : ''}`; tag.classList.toggle('s1', U.sem === 1);
    $('gq-fig').innerHTML = gq.fig; $('gq-text').innerHTML = gq.q; $('gq-text').classList.toggle('long', gq.q.replace(/<[^>]+>/g, '').length > 34 || !!gq.fig);
    if (gq.teach) $('gq-msg').innerHTML = `<b>${NM()}</b>: ${TEACH_SAY[S.kind](gq.teach)}`; else $('gq-msg').textContent = gq.retry ? '괜찮아요, 비슷한 문제로 한 번 더!' : gq.review ? '다시 만난 문제예요! 이번엔 맞힐 수 있어요' : '맞히면 물뿌리개에 물이 가득 차요!';
    $('gq-can').className = 'gcan'; $('gq-can').innerHTML = canSVG(true); setCan($('gq-can'), 0);
    const box = $('gq-choices'); box.innerHTML = ''; box.className = 'choices' + (gq.choices.length === 3 ? ' three' : '');
    gq.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch' + (gq.txt ? ' txt' : ''); b.innerHTML = c; b.onclick = () => gardenAnswer(b, c); box.appendChild(b); });
    gq.lock = false;
  }
  function gardenAnswer(btn, c) {
    if (gq.lock) return; gq.lock = true; const ok = c === gq.ans, st = S.stats[gq.unit] || (S.stats[gq.unit] = { c: 0, w: 0 }); S.total++; rec(gq.unit, ok, gq);
    const all = [...$('gq-choices').children];
    if (ok) {
      btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim')); st.c++; S.correct++; S.today++; S.xp++; S.candy++;
      Snd.ok(); $('gq-msg').textContent = '정답! 물뿌리개에 물을 받아요'; if (gq.retry || gq.review) gainShard(gq, gq.retry ? 'retry' : 'review');
      if (gq.teach) { S.candy += 1; S.teach = (S.teach || 0) + 1; S.log.push({ e: 'teach', u: gq.unit }); if (dayCap('teach', 3)) addFriend(2); $('gq-msg').innerHTML = `<b>${NM()}</b>: ${TEACH_OK[S.kind]} <small>(별사탕 +1 더!)</small>`; }
      const gc = $('gq-can'), D = 1400; let t0 = 0, dr = 0; gc.classList.add('filling');
      const fill = (t) => {
        if (!gq || !$('ov-garden').classList.contains('on')) return;
        if (!t0) t0 = t; const k = Math.min(1, (t - t0) / D); setCan(gc, 1 - Math.pow(1 - k, 2), k < 1);
        if (t - dr > 260 && k < 1) { dr = t; Snd.drip(); }
        if (k < 1) return requestAnimationFrame(fill);
        gc.classList.remove('filling'); gc.classList.add('full'); Snd.pop(); $('gq-msg').textContent = '물뿌리개에 물이 가득 찼어요!';
        setTimeout(() => { if (!gq) return; gq = null; save(); hud(); startWatering(gPlot); }, 800);
      };
      setTimeout(() => requestAnimationFrame(fill), 350);
    } else {
      btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === gq.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); }); st.w++;
      if (!S.review.some(r => r.unit === gq.unit && r.type === gq.type)) S.review.push({ unit: gq.unit, type: gq.type, due: S.total + R(3, 6) });
      Snd.no(); $('gq-msg').innerHTML = gq.teach && c === gq.teach ? `<b>${NM()}</b>: ${TEACH_NO[S.kind].replace('{a}', gq.ans)}` : `정답은 ${gq.ans}. 다른 문제로 다시 해 봐요!`; $('gq-can').classList.add('sad');
      { const ag = !gq.retry ? Prob.again(gq) : null; setTimeout(() => nextGardenQ(ag || undefined), 2200); }
    }
    save();
  }
  $('btn-garden').onclick = () => { Snd.tap(); poked(); openGarden(); };
  $('garden-close').onclick = () => {
    Snd.tap(); overlay('ov-garden', false); gq = null; if (wcan) { wcan.stop(); wcan = null; }
    if (canGrow()) setTimeout(() => levelUp(), 300);
  };

  // =====================================================================
  // 생일 파티: 함께한 지 7일째 되는 날. 케이크 만들기 · 풍선 달기 · 케이크 먹여 주기
  // =====================================================================
  function checkBirthday() {
    if (S.days >= 7 && !S.bdayDone && (!S.party || S.party.day !== S.days) && !S.partyStarted) { S.party = { day: S.days, cake: false, balloons: false, fed: false }; S.partyStarted = true; save(); return true; }
    return false;
  }
  const partyOn = () => S.party && S.party.day === S.days && !S.bdayDone;
  function renderParty() {
    const box = $('party-card');
    if (!partyOn()) { box.style.display = 'none'; return; }
    const P = S.party; box.style.display = '';
    box.innerHTML = `<div class="party-head"><b>🎂 오늘은 ${NM()}의 생일!</b><small>함께한 지 ${S.days}일째</small></div>
      ${[['cake', '생일 케이크 만들기', '만들기'], ['balloons', '방에 생일 풍선 달기', S.items.includes('partyballoon') ? '꾸미기' : '🎈 상점'], ['fed', '생일 케이크 먹여 주기', '먹이기']].map(([k, t, g]) => `<button class="pm ${P[k] ? 'done' : ''}" data-pm="${k}"><span class="wc">${P[k] ? '✓' : ''}</span><span class="pm-t">${t}</span>${P[k] ? '' : `<span class="pm-go">${g} ›</span>`}</button>`).join('')}`;
    box.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => {
      Snd.tap(); const k = b.dataset.pm; if (P[k]) return;
      if (k === 'cake') startCook('bdcake');
      else if (k === 'balloons') { if (S.items.includes('partyballoon')) enterEdit(); else { openWardrobe('shop'); toast('상점에서 <b>생일 풍선</b>을 사면 방에 달아 줘요'); } }
      else if (!S.foods.bdcake) { toast('먼저 <b>생일 케이크</b>를 만들어요'); startCook('bdcake'); }
      else doCare('feed');
    });
  }
  function partyBalloonCheck() {
    if (!partyOn() || S.party.balloons || !S.place || !(S.place.main.partyballoon || (S.place.attic || {}).partyballoon)) return;
    partyProgress('balloons'); addFriend(3);
    setTimeout(() => { if ($('scr-home').classList.contains('on') && !editing && !(S.stage >= 3 && (sleeping || S.asleep))) { react('happy', 'hop'); speak('home', level() === 'talk' ? kx('balloon') : L3('care')); } }, 500);
  }
  function partyProgress(k) {
    if (!partyOn() || S.party[k]) return; S.party[k] = true; save(); renderParty();
    if (S.party.cake && S.party.balloons && S.party.fed) setTimeout(throwParty, 1200);
  }
  function throwParty() {
    S.bdayDone = true; if (!S.items.includes('phat')) S.items.push('phat'); initWear(); S.wear.head = 'phat'; S.candy += 20; addFriend(20); S.log.push({ e: 'party' }); save();
    renderHome(); $('party-art').innerHTML = Art.draw(S.kind, S.stage, 'happy', S.stage >= 3 ? 'phat' : null);
    $('party-line').innerHTML = level() === 'talk' ? kx('party') : line('ok');
    overlay('ov-party', true); Snd.level(); setTimeout(() => Snd.combo(), 900);
    const f = $('party-fx'); f.innerHTML = ''; const cols = ['#F7A0C1', '#FFD36E', '#8FE0C9', '#B9A7F5', '#9EC2F2'];
    for (let i = 0; i < (S.lowfx ? 10 : 40); i++) { const c = document.createElement('i'); c.className = 'confetti'; c.style.left = Math.random() * 100 + '%'; c.style.background = cols[i % 5]; c.style.animationDelay = Math.random() * 1.2 + 's'; c.style.animationDuration = (2 + Math.random() * 1.5) + 's'; f.appendChild(c); }
  }
  $('party-ok').onclick = () => { Snd.tap(); overlay('ov-party', false); renderHome(); react('happy', 'hop'); };

  // 풍선 달기: 풍선 3개를 끌어서 벽 위쪽에 붙인다
  function actBalloon(field, bottom, finish) {
    $('act-hint').textContent = '풍선을 끌어서 벽 위쪽에 달아 줘요';
    actPet('happy'); let n = 0;
    ['#F7A0C1', '#FFD36E', '#9EC2F2'].forEach((c) => {
      const bl = document.createElement('div'); bl.className = 'balloon'; bl.innerHTML = BALLOON(c);
      let sx = 0, sy = 0, on = false;
      bl.addEventListener('pointerdown', (e) => { if (bl.classList.contains('stuck')) return; on = true; sx = e.clientX; sy = e.clientY; bl.classList.add('drag'); try { bl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
      bl.addEventListener('pointermove', (e) => { if (on) bl.style.transform = `translate(${e.clientX - sx}px,${e.clientY - sy}px)`; });
      const up = (e) => {
        if (!on) return; on = false; bl.classList.remove('drag');
        const f = field.getBoundingClientRect(), r = bl.getBoundingClientRect();
        if (r.top + r.height / 2 < f.top + f.height * .45) {
          const st = document.createElement('div'); st.className = 'balloon stuck'; st.innerHTML = BALLOON(c);
          st.style.left = (r.left - f.left) + 'px'; st.style.top = (r.top - f.top) + 'px'; field.appendChild(st); bl.remove();
          n++; Snd.pop(); sparks(field, 6, r.left - f.left + r.width / 2, r.top - f.top + 30);
          if (n >= 3) { actPet('happy'); setTimeout(finish, 600); }
        } else bl.style.transform = '';
      };
      bl.addEventListener('pointerup', up); bl.addEventListener('pointercancel', up);
      bottom.appendChild(bl);
    });
    actClean.push(() => field.querySelectorAll('.balloon').forEach(e => e.remove()));
  }
  const BALLOON = (c) => PX ? psvg('balloon' + Math.max(0, ['#F7A0C1', '#FFD36E', '#9EC2F2'].indexOf(c)), 60, 110, 0) : `<svg viewBox="0 0 60 110" aria-hidden="true"><path d="M30 70 q-6 14 4 24 q-8 8 -2 16" fill="none" stroke="#B9A7C4" stroke-width="2"/><ellipse cx="30" cy="34" rx="24" ry="30" fill="${c}"/><path d="M26 64 h8 l-4 6z" fill="${c}"/><ellipse cx="21" cy="22" rx="6" ry="9" fill="#fff" opacity=".5"/></svg>`;

  // =====================================================================
  // 산책길 이웃: 장소마다 사는 동물이 이야기 속 수학 부탁을 한다
  // =====================================================================
  const NEIGH = {
    garden: { id: 'squirrel', name: '다람쥐 토리', gift: ['honey', 1], hi: '안녕! 나는 꽃밭에 사는 다람쥐 토리야. 부탁 하나만 들어줄래?', thx: '고마워! 덕분에 셈이 딱 맞았어. 이건 꽃밭에서 모은 꿀이야.', miss: '괜찮아, 같이 생각해 줘서 고마워!' },
    beach: { id: 'penguin', name: '펭귄 펭이', gift: ['candy', 5], hi: '어서 와! 나는 바닷가 펭귄 펭이야. 이것 좀 도와줄래?', thx: '우와, 정답이야! 바닷가에서 주운 별사탕 줄게!', miss: '헤헤, 괜찮아. 다음에 또 같이 풀자!' },
    berry: { id: 'hedgehog', name: '고슴도치 도치', gift: ['berry', 2], hi: '반가워! 나는 딸기밭 주인 고슴도치 도치야. 계산 좀 도와줄래?', thx: '고마워! 내 딸기 두 개 가져가!', miss: '괜찮아! 도와주러 와 준 것만으로도 기뻐.' },
    hill: { id: 'owl', name: '부엉이 박사', gift: ['candy', 5], hi: '부엉~ 별빛 언덕에 온 걸 환영하네. 내 수수께끼를 풀어 보겠나?', thx: '훌륭하군! 별사탕을 선물로 주겠네.', miss: '부엉, 괜찮네. 틀리면서 배우는 법이지.' }
  };
  // 이웃 표정: 눈(과 부리가 없는 이웃은 입)을 감정에 맞게 그린다
  const NB_FACE = {
    squirrel: { e: [[35, 44], [50, 44]], r: 3.4, ink: '#4A3552', m: [42.5, 55.5] },
    penguin: { e: [[41, 44], [59, 44]], r: 3.6, ink: '#2C2C2A', m: null },
    hedgehog: { e: [[26, 67], [41, 65.5]], r: 3.3, ink: '#3A2A30', m: [15, 79] },
    owl: { e: [[38, 47], [62, 47]], r: 4.6, ink: '#4A3552', m: null }
  };
  function nbFace(id, mood) {
    const F = NB_FACE[id], r = F.r, k = F.ink, sw = `stroke="${k}" stroke-width="${(r * .62).toFixed(1)}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
    const dot = (x, y, sc = 1) => `<circle cx="${x}" cy="${y}" r="${r * sc}" fill="${k}"/><circle cx="${x + r * .3 * sc}" cy="${y - r * .32 * sc}" r="${r * .32 * sc}" fill="#fff"/>`;
    const up = (x, y) => `<path d="M${x - r} ${y + r * .45} Q${x} ${y - r * 1.15} ${x + r} ${y + r * .45}" ${sw}/>`;      // ^ 웃는 눈
    const cup = (x, y) => `<path d="M${x - r} ${y - r * .3} Q${x} ${y + r * 1.1} ${x + r} ${y - r * .3}" ${sw}/>`;     // ∪ 새침·만족
    const line = (x, y) => `<path d="M${x - r} ${y} h${r * 2}" ${sw}/>`;
    const each = (fn) => F.e.map(([x, y], i) => fn(x, y, i)).join('');
    let eyes, mouth = '';
    switch (mood) {
      case 'happy': case 'chew': eyes = each(up); break;
      case 'smug': case 'full': eyes = each(cup); break;
      case 'wide': eyes = each((x, y) => dot(x, y, 1.35)); break;
      case 'sleepy': case 'sleep': eyes = each(line); break;
      case 'sad': eyes = each((x, y, i) => dot(x, y + r * .2, .85) + `<path d="M${x - r * (i ? .4 : 1.2)} ${y - r * (i ? 2.2 : 1.5)} L${x + r * (i ? 1.2 : .4)} ${y - r * (i ? 1.5 : 2.2)}" ${sw}/>`); break;
      case 'tickle': eyes = each((x, y, i) => `<path d="M${x + (i ? 1 : -1) * r} ${y - r} L${x - (i ? 1 : -1) * r * .6} ${y} L${x + (i ? 1 : -1) * r} ${y + r}" ${sw}/>`); break;
      case 'pout': eyes = each((x, y) => line(x, y - r * .4) + `<circle cx="${x + r * .4}" cy="${y + r * .4}" r="${r * .6}" fill="${k}"/>`); break;
      case 'dizzy': eyes = each((x, y) => `<path d="M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}" ${sw}/>`); break;
      default: eyes = each((x, y) => dot(x, y));
    }
    if (F.m) {
      const [x, y] = F.m, w = r * .95;
      if (mood === 'happy' || mood === 'smug') mouth = `<path d="M${x - w} ${y} Q${x} ${y + w * 1.3} ${x + w} ${y}" ${sw}/>`;
      else if (mood === 'sad' || mood === 'pout') mouth = `<path d="M${x - w} ${y + w * .7} Q${x} ${y - w * .5} ${x + w} ${y + w * .7}" ${sw}/>`;
      else if (mood === 'wide' || mood === 'sleepy') mouth = `<ellipse cx="${x}" cy="${y + w * .3}" rx="${w * .55}" ry="${w * .7}" fill="${k}"/>`;
      else if (mood === 'chew' || mood === 'full') mouth = `<path d="M${x - w} ${y} q${w * .5} ${w * .7} ${w} 0 q${w * .5} ${w * .7} ${w} 0" ${sw}/>`;
      else if (mood === 'tickle') mouth = `<path d="M${x - w} ${y - w * .2} Q${x} ${y + w * 1.4} ${x + w} ${y - w * .2} Z" fill="#E26A97"/>`;
    }
    return `<g class="nbeyes">${eyes}</g>` + mouth;
  }
  const NB_SVG = {
    squirrel: (F) => `<svg viewBox="0 0 100 100"><path d="M70 78 C96 70 96 30 76 22 C62 16 54 30 64 38 C74 46 70 60 60 64" fill="#D9A276" stroke="#A8724C" stroke-width="3" stroke-linejoin="round"/><ellipse cx="44" cy="70" rx="20" ry="18" fill="#E3B48A" stroke="#A8724C" stroke-width="3"/><ellipse cx="44" cy="74" rx="11" ry="10" fill="#FFF1DE"/><circle cx="42" cy="44" r="20" fill="#E3B48A" stroke="#A8724C" stroke-width="3"/><path d="M28 30 l-2 -12 l10 8z M54 28 l4 -12 l4 14z" fill="#E3B48A" stroke="#A8724C" stroke-width="2.6" stroke-linejoin="round"/><path d="M28 37 q3 -9 12 -11" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".75"/>${F}<ellipse cx="42.5" cy="51" rx="3" ry="2.2" fill="#8C5A3C"/><ellipse cx="29" cy="52" rx="6" ry="3.8" fill="url(#cn-blush)"/><ellipse cx="56" cy="52" rx="6" ry="3.8" fill="url(#cn-blush)"/><ellipse cx="44" cy="70" rx="6" ry="5" fill="#C98A3D"/><path d="M40 66 h8" stroke="#8C5A3C" stroke-width="2"/></svg>`,
    penguin: (F) => `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="58" rx="28" ry="34" fill="#4E5A8C" stroke="#323C66" stroke-width="3"/><ellipse cx="50" cy="64" rx="19" ry="25" fill="#fff"/><path d="M22 58 q-10 10 -2 20 M78 58 q10 10 2 20" stroke="#323C66" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M31 38 q4 -11 14 -13" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".45"/>${F}<path d="M44 51 l6 6 l6 -6z" fill="#FFB25A" stroke="#E08A2E" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="34" cy="53" rx="6" ry="3.8" fill="url(#cn-blush)"/><ellipse cx="66" cy="53" rx="6" ry="3.8" fill="url(#cn-blush)"/><ellipse cx="40" cy="93" rx="8" ry="4" fill="#FFB25A"/><ellipse cx="60" cy="93" rx="8" ry="4" fill="#FFB25A"/><path d="M36 22 q14 -8 28 0" stroke="#F7A0C1" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`,
    hedgehog: (F) => `<svg viewBox="0 0 100 100"><g class="nbflip" transform="translate(100 0) scale(-1 1)"><ellipse cx="42" cy="91" rx="7" ry="4" fill="#7A5440"/><ellipse cx="74" cy="91" rx="7" ry="4" fill="#7A5440"/><path d="M26.7 67.6 L16.0 62.4 L26.5 57.0 L19.0 48.1 L31.1 47.2 L27.8 36.0 L39.7 39.6 L41.2 27.9 L50.9 35.5 L57.0 25.0 L63.1 35.5 L72.8 27.9 L74.3 39.6 L86.2 36.0 L82.9 47.2 L95.0 48.1 L87.5 57.0 L98.0 62.4 L87.3 67.6 C92 80 82 90 62 90 C44 90 30 84 26.7 67.6Z" fill="#8A6248" stroke="#5A3E2E" stroke-width="3" stroke-linejoin="round"/><path d="M33.4 58.5 L27.2 51.8 L36.8 51.1 L34.1 42.4 L43.5 45.5 L44.6 36.2 L52.2 42.4 L57.0 34.0 L61.8 42.4 L69.4 36.2 L70.5 45.5 L79.9 42.4 L77.2 51.1 L86.8 51.8 L80.6 58.5 C80 68 68 72 57 72 C46 72 36 68 33.4 58.5Z" fill="#A98062"/><path d="M48 44 l3 -6 M60 40 l1 -7 M72 46 l4 -5 M40 52 l-4 -5" stroke="#C9A27E" stroke-width="2" stroke-linecap="round" opacity=".7"/><path d="M40 86 Q62 94 86 82" stroke="#F6DEC0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M48 54 C38 48 25 52 19 61 C15 67 6 69 6 74 C6 79 13 82 22 82 C32 88 50 87 55 76 C58 66 55 58 48 54Z" fill="#F6DEC0" stroke="#C9A27E" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 66 L17 55 L23 58 L24 47 L31 52 L35 41 L41 48 L47 39 L50 47 L57 42 L57 51 L63 52 L58 62 Q52 57 45 59 Q38 55 31 59 Q24 60 15 66Z" fill="#8A6248" stroke="#5A3E2E" stroke-width="2.6" stroke-linejoin="round"/><path d="M26 52 l-1 -4 M37 47 l0 -4 M48 46 l1 -4" stroke="#C9A27E" stroke-width="1.8" stroke-linecap="round" opacity=".7"/><path d="M52 61 C50 54 55 50 60 52 C64 54 63 60 58 62Z" fill="#F6DEC0" stroke="#C9A27E" stroke-width="2.2"/><path d="M55 59 C55 56 58 55 60 56" stroke="#F7A0C1" stroke-width="2.4" fill="none" stroke-linecap="round"/>${F}<ellipse cx="7.6" cy="73.6" rx="3.6" ry="3.1" fill="#3A2A30"/><circle cx="6.6" cy="72.6" r="1" fill="#fff"/><ellipse cx="27" cy="74" rx="5" ry="3.2" fill="url(#cn-blush)"/><ellipse cx="46" cy="72" rx="5" ry="3.2" fill="url(#cn-blush)"/><path d="M60 34 Q68 28 76 34 Q76 42 68 49 Q60 42 60 34Z" fill="#F2678F" stroke="#C94775" stroke-width="1.6" stroke-linejoin="round"/><path d="M62 33 L64 28 L68 32 L72 28 L74 33Z" fill="#7CC48A" stroke="#4E9A60" stroke-width="1.2" stroke-linejoin="round"/><circle cx="65" cy="37" r=".9" fill="#FFE6A8"/><circle cx="71" cy="37" r=".9" fill="#FFE6A8"/><circle cx="68" cy="42" r=".9" fill="#FFE6A8"/></g></svg>`,
    owl: (F) => `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="58" rx="30" ry="32" fill="#9C86C9" stroke="#6E5CA3" stroke-width="3"/><path d="M24 34 l-4 -16 l14 10z M76 34 l4 -16 l-14 10z" fill="#9C86C9" stroke="#6E5CA3" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="50" cy="70" rx="18" ry="16" fill="#E9E1FF"/><path d="M40 66 q4 4 8 0 M52 72 q4 4 8 0 M42 78 q4 4 8 0" stroke="#C9B8FF" stroke-width="2" fill="none"/><circle cx="38" cy="46" r="11" fill="#fff" stroke="#6E5CA3" stroke-width="2.4"/><circle cx="62" cy="46" r="11" fill="#fff" stroke="#6E5CA3" stroke-width="2.4"/><path d="M27 33 q4 -9 12 -11" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".5"/>${F}<path d="M46 55 l4 6 l4 -6z" fill="#FFB25A"/><path d="M27 38 h22 M51 38 h22" stroke="#4A3552" stroke-width="2.4"/><circle cx="38" cy="46" r="12.5" fill="none" stroke="#4A3552" stroke-width="2"/><circle cx="62" cy="46" r="12.5" fill="none" stroke="#4A3552" stroke-width="2"/><path d="M50.5 46 h-0" stroke="#4A3552" stroke-width="2"/></svg>`
  };
  // 도트 이웃: 표정 그림 다섯 장(idle·happy·sad·wide·sleepy). 고슴도치는 다른 이웃처럼 오른쪽을 보게 뒤집는다
  const NB_PX = { happy: 'happy', chew: 'happy', tickle: 'happy', smug: 'happy', full: 'happy', sad: 'sad', pout: 'sad', wide: 'wide', dizzy: 'wide', sleepy: 'sleepy', sleep: 'sleepy' };
  const nbPix = (id, mood) => {
    const [w, h] = PIXPROPS['nb_' + id], k = Math.min(92 / w, 88 / h), img = pimgx(`nb/${id}_${NB_PX[mood] || 'idle'}`, (100 - w * k) / 2, 96 - h * k, w * k, h * k);
    return `<svg viewBox="0 0 100 100">${id === 'hedgehog' ? `<g transform="translate(100 0) scale(-1 1)">${img}</g>` : img}</svg>`;
  };
  const nbArt = (id, mood) => NB_SVG[id] ? (PX ? nbPix(id, mood) : NB_SVG[id](nbFace(id, mood || 'idle'))) : '';
  if (PX) setTimeout(() => Object.keys(NB_SVG).forEach(id => ['idle', 'happy', 'sad', 'wide', 'sleepy'].forEach(m => { new Image().src = `img/nb/${id}_${m}.webp?v=${PXV}`; })), 4000);
  const NB_ART = Object.fromEntries(Object.keys(NB_SVG).map(k => [k, nbArt(k)]));
  let nq = null, nPlace = null;
  // ---------- 이웃의 부탁 이야기: 문제 3개가 이어지는 짧은 이야기 ----------
  function nbQuestion(N) {
    S.nbq = S.nbq || {}; S.nbqLast = S.nbqLast || {};
    let st = S.nbq[N.id];
    if (!st && Math.random() >= .7) return Prob.story(N.id); // 이야기가 이어지는 중이 아니면 가끔은 한 문제짜리 부탁
    if (!st) st = S.nbq[N.id] = Prob.questStart(N.id, S.nbqLast[N.id]);
    const q = Prob.questAsk(N.id, st); if (!q) { delete S.nbq[N.id]; return Prob.story(N.id); }
    return q;
  }
  const questTag = (q) => q.quest ? `「${q.quest.title}」 ${q.quest.step + 1}/${q.quest.n} · ` : '';
  const questLead = (q) => !q.quest ? '' : q.quest.step === 0 ? q.quest.hi : Prob.QUEST[q.quest.nid][q.quest.c].mid[q.quest.step - 1];
  const QUEST_DECOR = ['plant', 'lamp', 'cushion', 'rug', 'frame', 'shell'];
  // 답을 낸 뒤: 이야기를 한 걸음 나아가게 하거나(맞힘), 같은 단계의 숫자를 새로 뽑게 한다(틀림). 끝나면 선물
  function nbChain(N, q, ok) {
    const st = q.quest && (S.nbq || {})[N.id]; if (!st) return null; const Q = q.quest;
    if (!ok) { Prob.questReroll(N.id, st); return { say: '', small: `이야기 ${Q.step + 1}/${Q.n} · 다음에 이 단계를 새 숫자로 다시 해 봐요` }; }
    st.step++;
    if (st.step < Q.n) { const nx = Prob.QUEST[Q.nid][Q.c].mid[st.step - 1]; return { say: nx, small: `이야기 ${st.step}/${Q.n} · 다음에 또 와서 이어서 해요` }; }
    S.nbqLast = S.nbqLast || {}; S.nbqLast[N.id] = st.c; delete S.nbq[N.id]; S.nbqN = S.nbqN || {}; S.nbqN[N.id] = (S.nbqN[N.id] || 0) + 1; S.quests = (S.quests || 0) + 1; S.log.push({ e: 'quest', id: N.id });
    S.items = S.items || []; const id = QUEST_DECOR.find(k => !S.items.includes(k) && ITEMS[k]); S.candy += 5; if (id) S.items.push(id);
    addFriend(4);
    return { say: `「${Q.title}」 완성! ${Q.end}`, small: `이야기 끝! 별사탕 +5 · ${id ? `${ITEMS[id].name} 선물 (방 꾸미기에서 놓아요)` : '선물이 가득 쌓였어요'}` };
  }
  function openNeighbor(place) {
    const N = NEIGH[place]; if (!N) return; nPlace = place;
    if (!S.nb) S.nb = {};
    $('nb-art').innerHTML = NB_ART[N.id]; $('nb-art').dataset.id = N.id; $('nb-name').textContent = N.name;
    const met = S.nb[N.id] || 0;
    nq = nbQuestion(N); const lead = questLead(nq); maybeTeach(nq, true);
    nsay((met ? (lead ? lead : `또 왔구나! ${pick(['이번에도 도와줄래?', '오늘도 부탁 하나 있어!', '기다리고 있었어!'])}`) : N.hi + (lead && nq.quest.step === 0 ? `<br>${lead}` : '')) + (nq.teach ? `<br><small style="font-size:.85em;color:#7A6283"><b>${NM()}</b>: ${TEACH_SAY[S.kind](nq.teach)}</small>` : ''));
    const U = Prob.UNITS[nq.unit] || { sem: 1, name: '' }; const tag = $('nq-tag'); tag.innerHTML = `${questTag(nq)}${U.sem}학기 · ${U.name}${nq.teach ? ' · 친구를 도와줘요' : ''}${N.gift[0] === 'candy' ? ' ' + SC('+' + N.gift[1]) : ''}`; tag.classList.toggle('s1', U.sem === 1);
    $('nq-text').innerHTML = nq.q; $('nq-text').classList.add('long');
    const box = $('nq-choices'); box.innerHTML = ''; box.className = 'choices' + (nq.choices.length === 3 ? ' three' : '');
    nq.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch' + (nq.txt ? ' txt' : ''); b.innerHTML = c; b.onclick = () => nbAnswer(b, c); box.appendChild(b); });
    $('nb-ok').style.display = 'none'; nq.lock = false;
    overlay('ov-neighbor', true); Snd.babble(2, 'bunny');
  }
  function nsay(t) { const b = $('nb-say'); b.querySelector('span').innerHTML = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); emoteText('nbart', t); }
  function nbAnswer(btn, c) {
    if (nq.lock) return; nq.lock = true; const N = NEIGH[nPlace], ok = c === nq.ans; S.total++; rec(nq.unit, ok, nq);
    const st = S.stats[nq.unit] || (S.stats[nq.unit] = { c: 0, w: 0 }), qx = nbChain(N, nq, ok), tn = teachNote(nq, ok, c);
    const all = [...$('nq-choices').children];
    if (ok) {
      btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim')); st.c++; S.correct++; S.today++; S.xp++;
      const lv0 = nbLv(S.nb[N.id]); S.nb[N.id] = (S.nb[N.id] || 0) + 1; const [g, n] = N.gift; nbUnlockToast(N, lv0, 3200);
      if (g === 'candy') S.candy += n; else { initGarden(); S.pantry[g] = (S.pantry[g] || 0) + n; }
      Snd.combo(); nsay((qx && qx.say ? qx.say : N.thx) + `<br><small style="font-size:.8em;color:#7A6283">${g === 'candy' ? `별사탕 +${n}` : `${ING_NAME[g]} +${n}`} · ${N.name}${Prob.jo(N.name, '와').slice(N.name.length)} 더 친해졌어요${qx ? `<br>${qx.small}` : ''}${tn}</small>`);
      S.log.push({ e: 'help', id: N.id });
      if (S.nb[N.id] === 3) setTimeout(() => toast(`<b>${N.name}</b>${Prob.jo(N.name, '이').slice(N.name.length)} 가끔 방에 놀러 온대요!`), 900);
    } else {
      btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === nq.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); }); st.w++;
      Snd.no(); nsay(`${N.miss}<br><small style="font-size:.8em;color:#7A6283">정답은 ${nq.ans}${qx ? `<br>${qx.small}` : ''}${tn}</small>`);
    }
    $('nb-ok').style.display = ''; hud(); save();
  }
  $('nb-ok').onclick = () => { Snd.tap(); overlay('ov-neighbor', false); if ($('scr-home').classList.contains('on') && $('visitor').style.display !== 'none') setTimeout(() => toast('손님을 다시 누르면 더 놀 수 있어요'), 400); };

  // 친해진 이웃(부탁 3번 이상)이 가끔 방에 놀러 온다
  // 손님을 누르면 함께 할 일을 고른다: 간식 나눠 먹기 · 문제 놀이 · 같이 춤추기 · 잘 가
  // 친구가 자고 있으면 손님은 "앗, 자고 있구나" 하고 조용히 돌아간다
  let visitDone = {}, visitLeaveT = 0;
  const vSay = (N, t) => speak('home', `<b>${N.name}</b>: ${t}`, { silent: true, emo: 'visitor' });
  function visitorLeave(delay = 0) {
    clearTimeout(visitLeaveT); closeVisitMenu();
    $('visitor').dataset.leaving = '1';
    visitLeaveT = setTimeout(() => { const v = $('visitor'); v.classList.add('leave'); setTimeout(() => { v.style.display = 'none'; v.classList.remove('leave'); v.innerHTML = ''; v.style.left = ''; v.style.transition = ''; }, 650); }, delay);
  }
  function sleepyVisit(N) {
    const v = $('visitor'); if (!N || v.dataset.leaving === '1') return; v.dataset.leaving = '1';
    closeVisitMenu();
    setTimeout(() => { vSay(N, pick(['(소곤소곤) 앗, 자고 있구나… 깨우면 안 되지. 다음에 또 올게!', '(살금살금) 쉿, 자고 있네. 푹 자! 나중에 또 놀러 올게.', '(소곤소곤) 새근새근 자는구나. 조용히 갈게, 안녕!'])); }, 600);
    visitorLeave(3800);
  }
  function neighborVisit() {
    const v = $('visitor'); clearTimeout(visitLeaveT); closeVisitMenu(); v.classList.remove('leave'); v.innerHTML = ''; v.style.display = 'none'; v.style.left = ''; v.style.transition = '';
    if (!S.nb) return;
    const friends = Object.keys(NEIGH).map(k => NEIGH[k]).filter(N => (S.nb[N.id] || 0) >= 3);
    const best = friends.filter(N => nbLv(S.nb[N.id]) >= 5);
    if (!friends.length || Math.random() > (best.length ? .8 : .5)) return;
    const N = best.length && Math.random() < .6 ? pick(best) : pick(friends); v.innerHTML = NB_ART[N.id]; v.style.display = ''; v.dataset.id = N.id; v.dataset.leaving = ''; visitDone = {};
    if (sleeping || S.asleep) { sleepyVisit(N); v.onclick = () => {}; return; }
    v.onclick = () => {
      Snd.babble(2, 'bunny'); poked();
      if (sleeping || S.asleep) { sleepyVisit(N); return; }
      if ($('vmenu')) { closeVisitMenu(); return; }
      if (!Object.keys(visitDone).length && showOff(N)) { setTimeout(() => openVisitMenu(N), 3600); return; }
      vSay(N, Object.keys(visitDone).length ? pick(['또 뭐 하고 놀까?', '하나 더 하자!']) : pick(['놀러 왔어! 우리 뭐 하고 놀까?', '안녕! 오늘은 같이 놀자!', `${S.name}, 같이 놀자!`]));
      openVisitMenu(N);
    };
  }
  function closeVisitMenu() { const m = $('vmenu'); if (m) m.remove(); }
  function openVisitMenu(N) {
    closeVisitMenu(); if ($('visitor').style.display === 'none') return;
    const own = Object.keys(S.foods || {}).filter(k => S.foods[k] > 0 && FOODS[k] && !FOODS[k].party);
    const n = S.nb[N.id] || 0, lv = nbLv(n);
    const all = [
      ['snack', '🍪 간식', own.length && S.stage >= 3, 2],
      ['quiz', '❓ 문제', true, 2],
      ['dance', '🎵 춤추기', S.stage >= 3, 2],
      ['photo', '📷 사진', true, 3],
      ['gift', '🎁 선물', true, 4],
      ['hug', '🤗 안아 주기', S.stage >= 3, 5]
    ];
    const open = all.filter(a => lv >= a[3]), next = all.find(a => lv < a[3]);
    const m = document.createElement('div'); m.id = 'vmenu'; m.className = 'vmenu';
    m.innerHTML = `<div class="vm-head"><b>${N.name}</b><span class="vm-love" aria-label="호감도 ${lv}">${nbHearts(n)}</span></div>` +
      open.map(([k, t, can]) => `<button data-v="${k}" ${!can || visitDone[k] ? 'disabled' : ''}>${t}${visitDone[k] ? ' ✓' : ''}</button>`).join('') +
      (next ? `<button class="vm-lock" disabled>🔒 ${next[1].replace(/^\S+ /, '')}<small>${'♥'.repeat(next[3])}이 되면</small></button>` : '') +
      `<button data-v="bye">👋 잘 가</button>`;
    $('room').appendChild(m); ['pointerdown', 'click'].forEach(ev => m.addEventListener(ev, (e) => e.stopPropagation()));
    m.querySelectorAll('[data-v]').forEach(b => b.onclick = (e) => { e.stopPropagation(); Snd.tap(); closeVisitMenu(); visitAct(N, b.dataset.v, own); });
  }
  function visitAct(N, k, own) {
    const v = $('visitor'), talk = level() === 'talk', hopV = () => { v.classList.remove('hop'); void v.offsetWidth; v.classList.add('hop'); };
    if (k === 'bye') { vSay(N, pick(['재밌었다! 또 올게, 안녕!', '오늘 정말 즐거웠어. 또 만나!'])); if (S.stage >= 3) setTimeout(() => speak('home', talk ? `잘 가, ${N.name}! 또 놀러 와!` : L3('care')), 1400); visitorLeave(2600); return; }
    visitDone[k] = true; if (k !== 'quiz') S.log.push({ e: 'visit', id: N.id, k });
    const reward = () => { addNeed('mood', 8); if (dayCap('visit', 3)) addFriend(2); gainNb(N); renderNeeds(); save(); };
    if (k === 'snack') {
      const f = pick(own); takeFood(f); addNeed('full', 15);
      react('happy', 'hop'); hopV(); Snd.munch(); setTimeout(() => Snd.munch(), 500);
      vSay(N, `${FOODS[f].name} 고마워! 같이 먹으니까 더 맛있다!`);
      setTimeout(() => speak('home', talk ? pick(['냠냠, 나눠 먹으니까 기분 좋아!', `${N.name}${Prob.jo(N.name, '이').slice(N.name.length)} 좋아해서 다행이다!`]) : L3('yum')), 1800);
      reward(); if (Math.random() < .5) { S.candy += 2; hud(); setTimeout(() => toast(`${N.name}${Prob.jo(N.name, '이').slice(N.name.length)} 답례로 <b>별사탕 +2</b>를 줬어요`), 2400); }
    } else if (k === 'dance') {
      vSay(N, pick(['랄라~ 같이 춤추자!', '음악 틀어 줄게! 박자 맞춰 보자!']));
      rhythmDance(N, (stars) => { reward(); if (stars === 3) { S.candy += 2; hud(); save(); setTimeout(() => toast('박자 척척! <b>별사탕 +2</b>'), 300); } });
      return;
    } else if (k === 'photo') {
      hopV(); vSay(N, pick(['우리 같이 사진 찍자! 브이~', '찰칵! 예쁘게 찍어 줘!']));
      setTimeout(() => openCamera(N), 700); addNeed('mood', 6); renderNeeds(); save(); return;
    } else if (k === 'gift') {
      if (!dayCap('nbg-' + N.id, 1)) { vSay(N, '선물은 내일 또 가져올게! 기대해!'); return; }
      const [g, c] = N.gift; if (g === 'candy') S.candy += c * 2; else { initGarden(); S.pantry[g] = (S.pantry[g] || 0) + c * 2; }
      hopV(); react('happy', 'hop'); Snd.combo(); heartAtPet(); hud();
      vSay(N, pick(['짠! 너 주려고 가져왔어!', '선물이야! 우리 친구잖아.']));
      setTimeout(() => speak('home', talk ? pick([`고마워, ${N.name}! 나도 그림 그려 줄게!`, '우와, 선물이다! 나도 다음에 꼭 줄게!']) : L3('care')), 1600);
      setTimeout(() => toast(`${N.name}의 선물: <b>${g === 'candy' ? `별사탕 +${c * 2}` : `${ING_NAME[g]} +${c * 2}`}</b>`), 2200);
      reward();
    } else if (k === 'hug') {
      hopV(); react('happy', 'hop'); vSay(N, pick(['꼬옥~ 우리 단짝이지?', '너랑 있으면 마음이 따뜻해져!']));
      [0, 600, 1200].forEach(t => setTimeout(() => heartAtPet(), t)); Snd.combo(); addNeed('mood', 10);
      setTimeout(() => speak('home', talk ? pick([`${N.name}${Prob.jo(N.name, '이').slice(N.name.length)} 제일 좋아!`, '포근하다~ 단짝 최고!']) : L3('care')), 1500);
      reward();
    } else if (k === 'quiz') {
      const place = Object.keys(NEIGH).find(p => NEIGH[p].id === N.id);
      openNeighbor(place); nsay(pick(['놀러 온 김에 문제 하나 낼게! 맞혀 볼래?', '내가 낸 문제, 맞혀 볼래?']));
    }
    if (k !== 'quiz') setTimeout(() => { if (!cam && $('visitor').style.display !== 'none' && Object.keys(visitDone).length < 3) toast('손님을 다시 누르면 더 놀 수 있어요'); }, 3200);
  }



  // =====================================================================
  // 우편함: 친구가 어제 함께한 일을 기억해서 편지를 쓴다. 단짝 손님은 사진 액자를 편지와 함께 보낸다
  const MAIL_MAX = 30;
  const dayLabel = (ds) => { const p = String(ds || '').split('-'); return p.length === 3 ? `${+p[1]}월 ${+p[2]}일` : ''; };
  const dayGap = (ds) => { const p = String(ds || '').split('-').map(Number); if (p.length !== 3) return 1; const a = new Date(p[0], p[1] - 1, p[2]), b = new Date(); b.setHours(0, 0, 0, 0); return Math.max(1, Math.round((b - a) / 864e5)); };
  function addMail(m) { S.mail = S.mail || []; S.mail.unshift(Object.assign({ ts: Date.now(), read: false }, m)); if (S.mail.length > MAIL_MAX) S.mail.length = MAIL_MAX; }
  // 하루가 지나면: 지난번 기록(log)과 맞힌 문제(du)로 친구 편지 한 통
  function petLetter(log, du, prevDay) {
    if (S.stage < 3 || !log || !log.length) return null;
    const talk = level() === 'talk', yw = dayGap(prevDay) <= 1 ? '어제' : '지난번', nm = NM();
    const has = (e, f) => log.filter(x => x.e === e && (!f || f(x)));
    const ev = [];
    const T = (t, f) => ev.push(talk ? t : f);
    if (has('party').length) T(`${yw} 생일 파티 정말 고마웠어. 케이크도 풍선도 평생 기억할 거야!`, '(생일 케이크와 풍선 그림 옆에 하트가 가득해요)');
    const cook = has('cook').filter(c => FOODS[c.id]);
    if (cook.length) { const c = cook[cook.length - 1]; T(`${yw} 같이 만든 ${FOODS[c.id].name}, 정말 맛있었어!${cook.length > 1 ? ` 간식을 ${cook.length}개나 만들었지.` : ''}`, `(${FOODS[c.id].name} 그림 옆에 "냠냠"이라고 써 있어요)`); }
    const walk = has('walk').filter(w => PLACES[w.id]);
    if (walk.length) { const w = walk[walk.length - 1], f = (w.finds || []).find(k => ITEMS[k]); T(`${yw} ${PLACES[w.id].name}에 산책 간 거 자꾸 생각나.${f ? ` 같이 주운 ${ITEMS[f].name}, 내 보물이야!` : ''}`, `(${PLACES[w.id].name} 그림에 둘이 손잡고 있어요)`); }
    const vis = has('visit'); if (vis.length) { const v = vis[vis.length - 1], n = nbName(v.id); if (n) T(`${n}${Prob.jo(n, '와').slice(n.length)} ${v.k === 'dance' ? '같이 춤춘' : v.k === 'photo' ? '같이 사진 찍은' : '같이 논'} 거 정말 신났어!`, `(${n} 그림과 하트가 그려져 있어요)`); }
    if (has('photo').length) T('같이 찍은 사진, 자기 전에 또 봤어. 나 잘 나왔지?', '(사진기 그림이 그려져 있어요. 찰칵!)');
    const help = has('help'); if (help.length) { const n = nbName(help[help.length - 1].id); if (n) T(`${n}의 부탁을 들어준 거 진짜 멋있었어.`, `(${n} 그림 옆에 별이 반짝여요)`); }
    if (has('trick').length) T('네가 가르쳐 준 재주, 밤에 혼자서도 연습했어!', '(재주 부리는 그림이에요. 짜잔!)');
    if (has('hide').length) T('숨바꼭질 또 하자! 다음엔 더 꼭꼭 숨을 거야.', '(숨어 있는 그림이에요. 어디 있게?)');
    if (has('read').length) T('같이 읽은 책 이야기가 꿈에 나왔어.', '(책 그림이 그려져 있어요)');
    const hv = has('harvest').filter(h => ING_NAME[h.id]); if (hv.length) T(`텃밭에서 ${ING_NAME[hv[hv.length - 1].id]} 거둔 거 신났지?`, '(텃밭 그림이 그려져 있어요)');
    if (has('care', x => x.id === 'bath').length) T('목욕시켜 줘서 고마워. 지금도 몸에서 보송보송 좋은 냄새가 나!', '(거품 그림이 보글보글 그려져 있어요)');
    // 가장 큰 일 하나 + 다른 일 하나(무작위)
    const pickEv = ev.length > 2 ? [ev[0], pick(ev.slice(1))] : ev;
    // 공부: 가장 많이 맞힌 단원
    let study = '';
    const top = Object.keys(du || {}).filter(u => Prob.UNITS[u]).sort((a, b) => du[b] - du[a])[0], tot = Object.values(du || {}).reduce((a, b) => a + b, 0);
    if (top && du[top] >= 2) study = talk ? `그리고 ${yw} ${Prob.UNITS[top].name} 문제를 ${du[top]}개나 맞혔지! 옆에서 보는데 정말 멋있었어.` : `(문제 푸는 네 그림 옆에 "${du[top]}개 맞힘!" 동그라미가 있어요)`;
    else if (tot >= 3) study = talk ? `${yw} 문제를 ${tot}개나 맞혔어. 너 정말 대단해!` : '(동그라미가 잔뜩 그려져 있어요)';
    const lines = pickEv.length || study ? pickEv.concat(study ? [study] : []) : [talk ? `${yw}도 같이 있어 줘서 고마워.` : '(둘이 나란히 앉아 있는 그림이에요)'];
    if (level() === 'word') lines.push(`(삐뚤빼뚤 글씨로 "${S.me || '친구'}, 좋아!"라고 써 있어요)`);
    const close = talk ? pick(['오늘도 같이 놀자!', '오늘은 뭐 하고 놀까? 벌써 기대돼!', '오늘도 만나서 정말 기뻐!']) : '(맨 아래에 커다란 하트가 있어요)';
    const ps = talk && Math.random() < .5 ? pick(['우리 내일도 또 만나는 거다?', '편지 쓰는 거 처음엔 어려웠는데, 이제 좀 잘 쓰지?', '이 편지는 비밀이야. 헤헤.']) : '';
    return { from: 'pet', day: dayLabel(prevDay), title: talk ? `${yw} 고마웠어!` : '그림 편지', to: talk ? `${S.me || '내 친구'}에게` : '', lines: lines.concat([close]), ps, sign: `${nm}${Prob.jo(nm, '이').slice(nm.length)}`, pic: !talk };
  }
  // 단짝(♥5) 손님: 자기 사진 액자를 편지와 함께 보낸다 (한 손님에 한 번)
  function nbFrameGift(N) {
    if (!N || !ITEMS['frame_' + N.id]) return false;
    S.nbFrame = S.nbFrame || {}; if (S.nbFrame[N.id]) return false;
    S.nbFrame[N.id] = 1; const id = 'frame_' + N.id; if (!S.items.includes(id)) S.items.push(id);
    addMail({ from: N.id, day: dayLabel(todayStr()), title: '단짝 선물', to: `${S.me || NM()}에게`,
      lines: ['우리 이제 단짝이지? 너무 기뻐서 편지를 써.', '내 사진을 예쁜 액자에 넣었어. 방에 걸어 주면 매일 놀러 가는 기분일 거야!', `${NM()}에게도 안부 전해 줘!`],
      ps: '액자는 꾸미기에서 자리를 옮길 수 있어.', sign: N.name, item: id });
    save(); renderMailBtn(); return true;
  }
  function nbFrameCheck() { Object.keys(NEIGH).forEach(p => { const N = NEIGH[p]; if (nbLv((S.nb || {})[N.id]) >= 5) nbFrameGift(N); }); }
  const frameArt = (id) => `<path d="M24 8 L32 3 L40 8" stroke="#B9874E" stroke-width="1.8" fill="none"/><circle cx="32" cy="3" r="2.2" fill="#B9874E"/><rect x="7" y="7" width="50" height="53" rx="6" fill="#FFF1DA" stroke="#C9935A" stroke-width="3"/><rect x="12" y="12" width="40" height="39" rx="3" fill="#DDF0FF"/><path d="M12 42 q10 -6 20 0 t20 0 v9 h-40z" fill="#C6EBCD"/>${(NB_ART[id] || '').replace(/^<svg\b[^>]*>/, '<svg x="13" y="12" width="38" height="38" viewBox="0 0 100 100">')}<rect x="20" y="53" width="24" height="5" rx="2.5" fill="#F7A0C1"/><path d="M48 15 l1.4 2.8 3 .4 -2.2 2 .6 3 -2.8 -1.5 -2.8 1.5 .6 -3 -2.2 -2 3 -.4z" fill="#FFD36E"/>`;
  Object.keys(NB_ART).forEach(id => { if (ITEMS['frame_' + id]) Scene.addDecor('frame_' + id, frameArt(id), 'wall', 1.45); });
  const MAIL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5" fill="#FFF4E0" stroke="#D9962E" stroke-width="1.8"/><path d="M3.8 7.2 L12 13 L20.2 7.2" fill="none" stroke="#D9962E" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 15.6 c-1.6 -1.3 -3 -2.3 -3 -3.4 a1.5 1.5 0 0 1 3 -.4 a1.5 1.5 0 0 1 3 .4 c0 1.1 -1.4 2.1 -3 3.4z" fill="#F2678F"/></svg>';
  function renderMailBtn() {
    const b = $('btn-mail'); if (!b) return; const n = (S.mail || []).filter(m => !m.read).length;
    b.style.display = (S.mail || []).length || S.stage >= 3 ? '' : 'none';
    b.innerHTML = (Art.uiIcon('mail') || MAIL_SVG) + '<span>편지</span>' + (n ? `<b class="mail-n">${n}</b>` : ''); b.classList.toggle('new', n > 0);
    b.setAttribute('aria-label', n ? `새 편지 ${n}통` : '편지함');
  }
  let mailView = -1, mailTold = false;
  function openMail(i) { mailView = i == null ? -1 : i; overlay('ov-mail', true); renderMail(); }
  function mailFrom(m) { if (m.from === 'pet') return { name: NM(), art: Art.draw(S.kind, Math.max(3, S.stage), 'happy', showAcc()) }; const N = nbById(m.from); return { name: N ? N.name : '이웃', art: NB_ART[m.from] || '' }; }
  function renderMail() {
    const M = S.mail || [], body = $('mail-body');
    if (mailView < 0 || !M[mailView]) {
      mailView = -1; $('mail-title').textContent = `편지함 (${M.length})`;
      body.innerHTML = M.length ? `<div class="mail-list">${M.map((m, i) => { const f = mailFrom(m); return `<button class="mail-it ${m.read ? '' : 'unread'}" data-i="${i}"><span class="mail-av">${f.art}</span><span class="mail-tx"><b>${m.title}</b><small>${f.name} · ${m.day}${m.item ? ' · 🎁 선물' : ''}</small></span>${m.read ? '' : '<i class="mail-dot">새 편지</i>'}</button>`; }).join('')}</div>`
        : `<p class="sub">아직 편지가 없어요.<br>오늘 ${NM()}${Prob.jo(NM(), '와').slice(NM().length)} 함께 지내면, 내일 편지가 올 거예요!</p>`;
      body.querySelectorAll('.mail-it').forEach(b => b.onclick = () => { Snd.tap(); mailView = +b.dataset.i; renderMail(); });
      return;
    }
    const m = M[mailView], f = mailFrom(m), first = !m.read;
    m.read = true; save(); renderMailBtn();
    $('mail-title').textContent = m.title;
    const placed = m.item && Object.keys(S.place || {}).some(r => (S.place[r] || {})[m.item]);
    body.innerHTML = `<div class="letter ${m.pic ? 'pic' : ''}"><span class="letter-av">${f.art}</span>
      ${m.to ? `<p class="l-to">${m.to}</p>` : ''}${m.lines.map(t => `<p>${t}</p>`).join('')}
      ${m.ps ? `<p class="l-ps">추신. ${m.ps}</p>` : ''}<p class="l-sign">${m.day} · ${m.sign}${m.from === 'pet' ? '' : ''}</p>
      ${m.item ? `<div class="l-gift"><span class="l-frame">${Scene.item(m.item)}</span><span><b>${ITEMS[m.item] ? ITEMS[m.item].name : ''}</b><small>${placed ? '방에 걸려 있어요' : '선물이 왔어요!'}</small></span>${placed ? '' : '<button class="btn primary" id="mail-hang">🖼 방에 걸기</button>'}</div>` : ''}
    </div><div class="mail-acts"><button class="btn" id="mail-back">← 편지함</button></div>`;
    $('mail-back').onclick = () => { Snd.tap(); mailView = -1; renderMail(); };
    if ($('mail-hang')) $('mail-hang').onclick = () => { Snd.tap(); hangFrame(m.item); };
    if (first) { Snd.heart(); if (m.from === 'pet' && dayCap('mailread', 1)) { addFriend(2); addNeed('mood', 5); renderNeeds(); save(); } }
  }
  // 액자 걸기: 벽에서 비어 있는 자리를 찾아 건다
  function hangFrame(id) {
    initRooms(); const P = S.place.main, boxes = Object.keys(P).filter(k => Scene.layerOf(k) === 'wall').map(k => Scene.itemBox(k, P[k][0], P[k][1]));
    // 그림 속 책장(210~445)·창문(550~800)·스위치를 피한 자리부터
    const fixed = [[210, 136, 445, 222], [540, 60, 810, 300], [470, 230, 530, 300]];
    // 지금 화면에 보이는 자리(폰은 방 가운데만 보임)를 먼저 고른다
    const B = camBase(), seen = (p) => { const b = Scene.itemBox(id, p[0], p[1]); return b[0] >= B.x + 8 && b[2] <= B.x + B.uw - 8; };
    const cand = [[882, 212], [122, 212], [620, 398], [700, 398], [882, 400], [300, 400]].map(([x, y]) => Scene.clampPos(id, x, y));
    const free = cand.filter(seen).concat(cand.filter(p => !seen(p))).find(([x, y]) => { const b = Scene.itemBox(id, x, y); return !boxes.concat(fixed).some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]); }) || Scene.clampPos(id, 882, 212);
    S.place.main[id] = free; S.log.push({ e: 'decor', id }); syncDecor(); save();
    overlay('ov-mail', false); if (S.roomId !== 'main') S.roomId = 'main'; renderHome();
    setTimeout(() => { toast('액자를 방에 걸었어요! <b>꾸미기</b>에서 자리를 옮길 수 있어요', 3400); if (S.stage >= 3 && !sleeping) { react('happy', 'hop'); speak('home', level() === 'talk' ? pick(['우와, 액자다! 매일 볼 수 있겠다!', '방이 더 따뜻해진 것 같아!']) : L3('care')); } }, 300);
  }
  $('mail-close').onclick = () => { Snd.tap(); overlay('ov-mail', false); };
  $('btn-mail').onclick = (e) => { e.stopPropagation(); Snd.tap(); poked(); const M = S.mail || [], u = M.findIndex(m => !m.read); openMail(u >= 0 ? u : -1); };
  // 집에 오면: 새 편지가 있으면 친구가 우편함을 알려 준다 (한 번만)
  function mailHint() {
    renderMailBtn(); if (mailTold || !(S.mail || []).some(m => !m.read)) return; mailTold = true;
    setTimeout(() => { if (!$('scr-home').classList.contains('on') || sleeping || S.stage < 3) return; comeSay(() => speak('home', level() === 'talk' ? pick(['우편함에 편지가 왔어! 열어 봐~', '편지 왔다! 누가 보냈을까?']) : '(우편함을 가리키며 폴짝폴짝)')); }, 2500);
  }

  // =====================================================================
  // 리듬 춤: 박자에 맞춰 떨어지는 화살표가 선에 닿을 때 ←↓↑→ 버튼을 누른다
  // 맞히면 친구(와 손님)가 그 방향으로 춤을 춘다. 음악·화살표·춤 모두 코드로 직접 만듦
  const DIRS = [['l', '왼쪽'], ['d', '아래'], ['u', '위'], ['r', '오른쪽']];
  const DCOL = { l: '#F7A0C1', d: '#9EC2F2', u: '#8FE0C9', r: '#FFC94A' };
  const ARW = (k, ghost) => PX ? `<svg viewBox="0 0 40 40" aria-hidden="true" shape-rendering="crispEdges" style="transform:rotate(${{ l: -90, d: 180, u: 0, r: 90 }[k]}deg)"><path d="M16 4h8v4h4v4h4v4h4v8h-8v12h-16v-12h-8v-8h4v-4h4v-4h4z" fill="${ghost ? 'none' : DCOL[k]}" stroke="${ghost ? DCOL[k] : '#4A3552'}" stroke-width="${ghost ? 4 : 2}"${ghost ? ' opacity=".6"' : ''}/>${ghost ? '' : '<path d="M16 8h4v4h-4v4h-4v-4h4z" fill="#fff" opacity=".75"/>'}</svg>` : `<svg viewBox="0 0 40 40" aria-hidden="true" style="transform:rotate(${{ l: -90, d: 180, u: 0, r: 90 }[k]}deg)"><path d="M20 3 L37 21 H27 V37 H13 V21 H3Z" fill="${ghost ? 'rgba(255,255,255,.75)' : DCOL[k]}" stroke="${ghost ? DCOL[k] : '#fff'}" stroke-width="${ghost ? 3.4 : 3}" stroke-linejoin="round"/></svg>`;
  function rhythmDance(N, onEnd) {
    if (document.querySelector('.dcard') || cam) return;
    poked(); closeVisitMenu(); toyOn = 'dance'; const tok = ++toySeq; clearTimeout(wanderT); objBusy = Date.now() + 36e5; $('bubble').classList.add('hide');
    const talk = level() === 'talk', SONG = Snd.DSONG, BPM = SONG.bpm, BT = 60 / BPM, CNT = SONG.cnt, TRAVEL = 1.7, BEATS = SONG.beats, PERFECT = .075, WIN = .2;
    const card = mk('dcard', `<i class="dc-prog"><b></b></i><div class="dc-stage"><div class="dc-lights"><i></i><i></i><i></i><i></i><i></i></div><div class="dc-floor"></div><div class="dc-pet"></div>${N ? `<div class="dc-vis">${NB_ART[N.id] || ''}</div>` : ''}<div class="dc-judge"></div><div class="dc-combo"></div></div>
      <div class="dc-play"><div class="dc-score"><small>점수</small><b>0</b></div><div class="dc-lanes">${DIRS.map(([k]) => `<div class="dc-lane" data-k="${k}" style="--c:${DCOL[k]}"><i class="dc-beam"></i><div class="dc-goal">${ARW(k, true)}</div></div>`).join('')}</div>
      <div class="dc-btns">${DIRS.map(([k, n], i) => `<button class="dc-btn" data-i="${i}" aria-label="${n}" style="--c:${DCOL[k]}">${ARW(k)}</button>`).join('')}</div></div>
      <div class="dc-top"><b class="dc-hint">화살표가 아래 선에 닿을 때 같은 버튼을 눌러요! 누르면 멜로디가 울려요</b></div><div class="dc-count"></div>
      <button class="btn small dc-quit">그만할래요</button>`);
    const q = (s) => card.querySelector(s), lanes = [...card.querySelectorAll('.dc-lane')], goals = [...card.querySelectorAll('.dc-goal')], btns = [...card.querySelectorAll('.dc-btn')];
    const petEl = q('.dc-pet'), visEl = q('.dc-vis'), stageEl = q('.dc-stage'), scoreEl = q('.dc-score b'), progEl = q('.dc-prog b');
    petEl.innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc());
    let alive = true, running = false, raf = 0, t0 = 0, chart = [], res = { p: 0, g: 0, m: 0, combo: 0, best: 0, score: 0 }, ended = false, gotReward = false, mvT = 0, laneH = 0, nz = 56, lastBeat = -9;
    // 멜로디 음표마다 화살표 하나: 음이 높이 뛰면 위, 낮게 내려가면 아래, 한 음씩 오르내리면 오른쪽/왼쪽, 같은 음이면 번갈아
    const makeChart = () => {
      const c = []; let prev = null, alt = 0;
      SONG.notes.forEach(([bt, k]) => {
        let d; const dl = prev == null ? 2 : k - prev;
        if (dl >= 2) d = 2; else if (dl <= -2) d = 1; else if (dl === 1) d = 3; else if (dl === -1) d = 0; else d = alt++ % 2 ? 3 : 0;
        prev = k; c.push({ t: (CNT + bt) * BT, d, k, st: 0, el: null });
      }); return c;
    };
    const layout = () => { const r = lanes[0].getBoundingClientRect(); laneH = r.height; nz = Math.max(36, Math.min(r.width * .82, 66)); card.style.setProperty('--nz', nz + 'px'); };
    const clock = () => (performance.now() - t0) / 1000;
    const goalY = () => laneH - nz - 8;
    const MV = ['mv-l', 'mv-d', 'mv-u', 'mv-r', 'dc-oops'];
    const move = (k, who = 'both') => {
      [petEl, visEl].forEach((el, j) => { if (!el || (who === 'pet' && j)) return; el.classList.remove(...MV); void el.offsetWidth; el.classList.add(k); });
      clearTimeout(mvT); mvT = setTimeout(() => [petEl, visEl].forEach(el => el && el.classList.remove(...MV)), 300);
    };
    const judge = (txt, cls) => {
      const j = q('.dc-judge'); j.textContent = txt; j.className = 'dc-judge ' + cls; void j.offsetWidth; j.classList.add('pop');
      const cb = q('.dc-combo'); cb.innerHTML = res.combo >= 3 ? `<b>${res.combo}</b> 연속!` : ''; if (res.combo >= 3) { cb.classList.remove('pop'); void cb.offsetWidth; cb.classList.add('pop'); }
    };
    const addScore = (v) => { res.score += v; scoreEl.textContent = res.score; scoreEl.classList.remove('pop'); void scoreEl.offsetWidth; scoreEl.classList.add('pop'); };
    // 맞힌 자리에서 터지는 반짝이: 번지는 고리 + 사방으로 튀는 불꽃
    const burst = (i, perfect) => {
      const w = document.createElement('i'); w.className = 'dc-burst' + (perfect ? ' pf' : ''); lanes[i].appendChild(w);
      const N8 = perfect ? 8 : 5;
      if (!S.lowfx) for (let n = 0; n < N8; n++) { const sp = document.createElement('u'), an = (n / N8) * 6.283 + Math.random() * .5, r = 34 + Math.random() * 26; sp.style.setProperty('--dx', Math.cos(an) * r + 'px'); sp.style.setProperty('--dy', Math.sin(an) * r + 'px'); w.appendChild(sp); }
      setTimeout(() => w.remove(), 560);
    };
    const press = (i) => {
      const b = btns[i]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120);
      lanes[i].classList.remove('hit'); void lanes[i].offsetWidth; lanes[i].classList.add('hit');
      if (!running) return; const now = clock(); let best = null, bd = 9;
      chart.forEach(n => { if (n.st || n.d !== i) return; const dt = Math.abs(n.t - now); if (dt < bd) { bd = dt; best = n; } });
      if (!best || bd > WIN) return; // 아무것도 없을 때 누른 건 그냥 넘어간다
      const perfect = bd <= PERFECT; best.st = perfect ? 2 : 1; perfect ? res.p++ : res.g++; res.combo++; res.best = Math.max(res.best, res.combo);
      addScore(Math.round((perfect ? 100 : 60) * (1 + Math.min(res.combo, 20) * .05)));
      if (best.el) { const e = best.el; best.el = null; e.classList.add('got'); setTimeout(() => e.remove(), 220); }
      goals[i].classList.remove('flash'); void goals[i].offsetWidth; goals[i].classList.add('flash'); burst(i, perfect);
      Snd.danceNote(best.k, perfect); move('mv-' + DIRS[i][0]); judge(perfect ? '최고!' : '좋아!', perfect ? 'perfect' : 'good');
      if (perfect) { stageEl.classList.remove('flashy'); void stageEl.offsetWidth; stageEl.classList.add('flashy'); }
      try { navigator.vibrate && navigator.vibrate(perfect ? 14 : 8); } catch (x) {}
      if (res.combo % 8 === 0) { const r = card.getBoundingClientRect(), p = petEl.getBoundingClientRect(); heartUp(card, p.left - r.left + p.width / 2 - 15, p.top - r.top + p.height * .2); if (!S.lowfx) sparks(stageEl, 12); }
    };
    const tick = () => {
      if (!alive || !running) return; const now = clock(), cnt = q('.dc-count');
      if (now < CNT * BT) {
        const k = Math.floor(now / BT), tx = now < 0 ? '' : ['3', '2', '1', '시작!'][Math.max(0, k)] || '';
        if (cnt.textContent !== tx) { cnt.textContent = tx; cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); }
      } else if (cnt.textContent) cnt.textContent = '';
      // 박자마다 무대가 두근, 친구는 좌우로 까딱
      const bi = Math.floor((now - CNT * BT) / BT);
      if (bi !== lastBeat && now >= 0) {
        lastBeat = bi; card.classList.remove('beat'); void card.offsetWidth; card.classList.add('beat');
        [petEl, visEl].forEach((el, j) => { if (!el) return; el.classList.toggle('sw-a', (bi + j) % 2 === 0); el.classList.toggle('sw-b', (bi + j) % 2 !== 0); });
      }
      progEl.style.width = Math.max(0, Math.min(100, (now - CNT * BT) / (BEATS * BT) * 100)) + '%';
      const gy = goalY();
      chart.forEach(n => {
        if (n.st) return; const dt = n.t - now;
        if (dt < -WIN) {
          n.st = -1; res.m++; res.combo = 0;
          if (n.el) { const e = n.el; n.el = null; e.classList.add('lost'); setTimeout(() => e.remove(), 320); }
          lanes[n.d].classList.remove('bad'); void lanes[n.d].offsetWidth; lanes[n.d].classList.add('bad');
          Snd.danceMiss(); judge('놓쳤다!', 'miss'); move('dc-oops', 'pet'); return;
        }
        if (dt > TRAVEL) return;
        if (!n.el) { n.el = document.createElement('div'); n.el.className = 'dc-note'; n.el.innerHTML = ARW(DIRS[n.d][0]); lanes[n.d].appendChild(n.el); }
        n.el.style.transform = `translateY(${(gy * (1 - dt / TRAVEL)).toFixed(1)}px)`;
      });
      if (now > (CNT + BEATS + 1) * BT) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      chart = makeChart(); res = { p: 0, g: 0, m: 0, combo: 0, best: 0, score: 0 }; ended = false; lastBeat = -9; scoreEl.textContent = '0'; progEl.style.width = '0%';
      lanes.forEach(l => l.querySelectorAll('.dc-note').forEach(e => e.remove())); q('.dc-combo').innerHTML = ''; const old = q('.dc-res'); if (old) old.remove();
      layout(); Snd.musicStop(); if (window.__dev) window.__rd = { chart: () => chart, clock, res: () => res };
      const lead = .35, lat = Snd.danceSong(lead);
      t0 = performance.now() + (lead + lat) * 1000; running = true; raf = requestAnimationFrame(tick);
      if (N) vSay(N, pick(['음악 시작! 같이 춰 보자~', '하나 둘 셋 넷, 준비됐지?']));
    };
    const finish = () => {
      running = false; cancelAnimationFrame(raf); if (ended) return; ended = true; q('.dc-combo').innerHTML = ''; card.classList.remove('beat');
      const n = chart.length, acc = (res.p * 2 + res.g) / (n * 2), stars = acc >= .8 ? 3 : acc >= .5 ? 2 : 1;
      petEl.innerHTML = Art.draw(S.kind, S.stage, stars >= 2 ? 'happy' : 'idle', showAcc()); petEl.classList.remove('sw-a', 'sw-b'); if (visEl) visEl.classList.remove('sw-a', 'sw-b');
      const r = document.createElement('div'); r.className = 'dc-res';
      r.innerHTML = `<div><div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><b class="dc-rt">${stars === 3 ? '박자 척척! 최고의 춤꾼!' : stars === 2 ? '신나게 잘 췄어요!' : '같이 춰서 즐거웠어요!'}</b>
        <div class="dc-sc">점수 <b>${res.score}</b></div>
        <p>최고 <b>${res.p}</b> · 좋아 <b>${res.g}</b> · 놓침 <b>${res.m}</b> · 가장 긴 연속 <b>${res.best}</b></p>
        <div class="row"><button class="btn" data-r="again">한 번 더</button><button class="btn primary" data-r="done">다 했어요</button></div></div>`;
      card.appendChild(r); if (stars >= 2 && !S.lowfx) sparks(card, 26);
      r.querySelector('[data-r="again"]').onclick = () => { Snd.tap(); start(); };
      r.querySelector('[data-r="done"]').onclick = () => { Snd.tap(); close(true); };
      Snd.combo();
      if (!gotReward) { gotReward = true; if (onEnd) onEnd(stars); }
    };
    const close = (ok) => {
      if (!alive) return; alive = false; running = false; cancelAnimationFrame(raf); clearInterval(watch); Snd.danceStop();
      window.removeEventListener('keydown', key); window.removeEventListener('resize', layout); card.remove();
      if (S.music !== false && $('scr-home').classList.contains('on')) Snd.music('home', true);
      if (tok === toySeq) { toyOn = null; toyAbort = null; toySeq++; } objBusy = Date.now() + 2500; startWander(); lastTouch = Date.now();
      if (ok) { react('happy', 'hop'); speak('home', talk ? pick(['헤헤, 춤추니까 신난다!', '우리 둘 다 춤 잘 춘다!', '다리가 저절로 움직였어!']) : L3('care')); }
    };
    toyAbort = () => close(false);
    const watch = setInterval(() => { if (!homeOn() || document.hidden) close(false); }, 400);
    btns.forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); }));
    lanes.forEach((l, i) => l.addEventListener('pointerdown', (e) => { e.preventDefault(); press(i); })); // 떨어지는 길을 바로 눌러도 된다
    const KEYS = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, a: 0, s: 1, w: 2, d: 3 };
    const key = (e) => { if (e.key in KEYS) { e.preventDefault(); if (!e.repeat) press(KEYS[e.key]); } };
    window.addEventListener('keydown', key); window.addEventListener('resize', layout);
    q('.dc-quit').onclick = () => { Snd.tap(); close(ended); };
    setTimeout(() => { if (alive) start(); }, 500);
  }

  // =====================================================================
  // 사진기: 방을 손가락으로 당겨(줌) 찍고, 사진 앨범에 모으고, 기기에도 저장한다
  // - 화면을 찍는 게 아니라, 방·친구·손님을 1000×640 그림 하나로 다시 그려서 사진을 만든다
  // - 여러 게임이 같은 저장 공간을 쓰므로 그림 파일은 저장하지 않고 "다시 그릴 정보"만 저장한다
  const PHOTO_MAX = 30, SVGNS = 'http://www.w3.org/2000/svg';
  const nbName = (id) => { const k = Object.keys(NEIGH).find(p => NEIGH[p].id === id); return k ? NEIGH[k].name : ''; };
  function camBase() {
    const rm = $('room'), w = rm.clientWidth, h = rm.clientHeight, sc = Math.max(w / 1000, h / 640), ox = (w - 1000 * sc) / 2, oy = h - 640 * sc;
    return { w, h, sc, ox, oy, x: -ox / sc, y: -oy / sc, uw: w / sc, uh: h / sc };
  }
  function camCrop() {
    const B = cam.base, cw = B.uw / cam.z, ch = B.uh / cam.z;
    cam.cx = Math.max(B.x + cw / 2, Math.min(B.x + B.uw - cw / 2, cam.cx));
    cam.cy = Math.max(B.y + ch / 2, Math.min(B.y + B.uh - ch / 2, cam.cy));
    return [cam.cx - cw / 2, cam.cy - ch / 2, cw, ch];
  }
  // 방 전체를 키우고 옮겨서, 찍힐 부분만 원래 방 자리에 보이게 한다 (움직이는 친구가 그대로 보임)
  function camApply() {
    const B = cam.base, [x, y] = camCrop(), z = cam.z, px = B.ox + x * B.sc, py = B.oy + y * B.sc, rm = $('room');
    rm.style.transformOrigin = '0 0';
    rm.style.transform = `translate(${-px * z}px,${-py * z}px) scale(${z})`;
    rm.style.clipPath = `inset(${py}px ${B.w - px - B.w / z}px ${B.h - py - B.h / z}px ${px}px round ${32 / z}px)`;
    $('cam-z').textContent = z.toFixed(1) + '×';
    $('cam-in').disabled = z >= 2.99; $('cam-out').disabled = z <= 1.01;
  }
  function camLayout() {
    if (!cam) return; const rm = $('room'); rm.style.transform = ''; rm.style.clipPath = '';
    const r = rm.getBoundingClientRect();
    Object.assign($('camui').style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    cam.base = camBase(); camApply();
  }
  function camThumb() {
    const P = S.photos || [], t = $('cam-album');
    t.innerHTML = P.length ? `<img alt="" data-ts="${P[0].ts}" src="${photoThumb(P[0])}"><b>${P.length}</b>` : '<span>앨범</span>';
  }
  function openCamera(N) {
    if (cam || editing || !$('scr-home').classList.contains('on')) return;
    closeVisitMenu(); poked();
    cam = { z: 1, cx: 500, cy: 320, ptrs: new Map(), N: N || null, busy: false }; $('toast').classList.remove('on'); $('scr-home').scrollTop = 0; // 폰: 방이 화면 위에 오게
    clearTimeout(wanderT); clearTimeout(idleT); objBusy = Date.now() + 36e5;
    $('room').classList.add('camera'); document.body.classList.add('camming');
    $('camui').style.display = ''; camLayout();
    // 처음엔 친구 쪽으로 살짝 당겨 둔다
    const rm = $('room').getBoundingClientRect(), p = $('pet').getBoundingClientRect(), B = cam.base;
    if (p.width) { cam.cx = ((p.left + p.width / 2 - rm.left) - B.ox) / B.sc; cam.cy = ((p.top + p.height / 2 - rm.top) - B.oy) / B.sc; }
    if (N) { const v = $('visitor').getBoundingClientRect(); if (v.width) { cam.cx = (cam.cx + ((v.left + v.width / 2 - rm.left) - B.ox) / B.sc) / 2; } }
    cam.z = N ? 1 : 1.4; camApply(); camThumb();
    const h = $('cam-hint'); h.textContent = N ? `${N.name}${Prob.jo(N.name, '와').slice(N.name.length)} 같이 찍어 봐요!` : '두 손가락으로 벌리면 커지고, 끌면 옮겨져요';
    h.classList.remove('off'); clearTimeout(h._t); h._t = setTimeout(() => h.classList.add('off'), 4200);
    if (!sleeping && S.stage >= 3) { react('happy', 'hop'); }
  }
  function closeCamera() {
    if (!cam) return; clearTimeout(camMoveT); camMoveT = 0; camMoveBusy = false; cam = null; $('cam-mv').classList.remove('on'); $('cam-drop').classList.remove('on');
    const rm = $('room'); rm.classList.remove('cammv'); rm.style.transform = ''; rm.style.clipPath = ''; rm.style.transformOrigin = '';
    rm.classList.remove('camera'); document.body.classList.remove('camming'); $('camui').style.display = 'none';
    objBusy = 0; if ($('scr-home').classList.contains('on')) { startWander(); poked(); }
  }
  function camZoom(z, ax, ay) {
    if (!cam) return; const B = cam.base, old = cam.z; z = Math.max(1, Math.min(3, z));
    // 손가락 사이(또는 가운데)를 기준으로 커지게
    if (ax != null) { const [x, y, cw, ch] = camCrop(), ux = x + ax / B.w * cw, uy = y + ay / B.h * ch; cam.z = z; const nw = B.uw / z, nh = B.uh / z; cam.cx = ux - (ax / B.w - .5) * nw; cam.cy = uy - (ay / B.h - .5) * nh; }
    else cam.z = z;
    if (old !== cam.z) camApply();
  }
  // ---------- 사진 찍을 때 친구 자리 옮기기 ----------
  // 끌어다 놓으면: 옮겨질 쪽이 부탁("~야 ○○쪽으로 이동해줘!")을 받고, "알았어!" 하며 움직인다
  let camMoveBusy = false, camMoveT = 0;
  const vocat = (n) => { const c = n.charCodeAt(n.length - 1) - 44032; return n + (c >= 0 && c < 11172 && c % 28 ? '아' : '야'); };
  const camPct = (x) => { const r = $('room').getBoundingClientRect(); return (x - r.left) / r.width * 100; };
  const camVisOn = () => { const v = $('visitor'); return !!(v && v.style.display !== 'none' && v.dataset.id && nbById(v.dataset.id)); };
  function camCharAt(x, y) {
    const hit = (el, pad) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad; };
    if (camVisOn() && hit($('visitor'), 10)) return 'vis';
    if (hit($('pet'), 10)) return 'pet';
    return null;
  }
  function camHint(t) { const h = $('cam-hint'); h.textContent = t; h.classList.remove('off'); clearTimeout(h._t); h._t = setTimeout(() => h.classList.add('off'), 3200); }
  function camDrop(x) { const d = $('cam-drop'), r = $('camui').getBoundingClientRect(); d.style.left = (x - r.left) + 'px'; d.classList.add('on'); }
  function camMove(who, tgt) {
    if (!cam || camMoveBusy) return; const rm = $('room').getBoundingClientRect(), vEl = $('visitor');
    const centerOf = (el) => { const r = el.getBoundingClientRect(); return ((r.left + r.width / 2) - rm.left) / rm.width * 100; };
    const N = camVisOn() ? nbById(vEl.dataset.id) : null, talk = level() === 'talk', petName = S.name || '친구';
    if (who === 'pet') {
      if (S.stage <= 2) return camHint('알은 아직 스스로 움직일 수 없어요');
      if (sleeping) return camHint('자고 있어서 옮길 수 없어요');
      if (sulking) return camHint('삐쳐서 지금은 움직이고 싶지 않대요');
    } else if (!N) return;
    tgt = Math.max(who === 'pet' ? 14 : 10, Math.min(who === 'pet' ? 86 : 90, tgt)); const cur = centerOf(who === 'pet' ? $('walker') : vEl);
    if (Math.abs(tgt - cur) < 4) return;
    const dir = (Math.abs(tgt - cur) < 14 ? '조금 ' : '') + (tgt > cur ? '오른쪽' : '왼쪽') + '으로';
    const ask = (who === 'pet' ? (N ? () => vSay(N, vocat(petName) + ' ' + dir + ' 이동해줘!') : null)
      : () => { if (talk) speak('home', vocat(N.name.split(' ').pop()) + ' ' + dir + ' 이동해줘!'); else speak('home', '(' + N.name + '에게 ' + dir + ' 가 달라고 손짓해요)', { silent: true }); });
    const ok = (who === 'pet'
      ? () => { if (talk) speak('home', pick(['알았어!', '응, 알았어~', '알았어! 갈게!'])); else speak('home', '(고개를 끄덕끄덕)', { silent: true }); }
      : () => vSay(N, pick(['알았어!', '응, 알았어~', '알았어! 이동할게!'])));
    const go = () => {
      if (!cam) return;
      if (who === 'pet') { if (!goTo(tgt, () => done(), true)) done(); }
      else { if (vEl.style.display === 'none') return done(); const w = vEl.getBoundingClientRect().width / rm.width * 100; vEl.style.transition = 'left .9s ease-in-out'; vEl.style.left = (tgt - w / 2) + '%'; vEl.classList.remove('hop'); void vEl.offsetWidth; vEl.classList.add('hop'); camMoveT = setTimeout(() => { vEl.style.transition = ''; done(); }, 950); }
    };
    const done = () => { camMoveBusy = false; camMoveT = setTimeout(() => { if (cam) $('bubble').classList.add('hide'); }, 900); };
    camMoveBusy = true; Snd.tap(); clearTimeout(camMoveT);
    if (ask) { ask(); camMoveT = setTimeout(() => { ok(); camMoveT = setTimeout(go, 900); }, 1500); }
    else { ok(); camMoveT = setTimeout(go, 700); }
  }
  $('cam-mv').onclick = () => {
    if (!cam) return; Snd.tap(); cam.mv = !cam.mv; $('cam-mv').classList.toggle('on', cam.mv); $('cam-mv').setAttribute('aria-pressed', cam.mv ? 'true' : 'false'); $('room').classList.toggle('cammv', cam.mv);
    if (!cam.mv) { $('bubble').classList.add('hide'); $('cam-drop').classList.remove('on'); }
    else { $('bubble').classList.add('hide'); cam.z = 1; cam.cx = 500; cam.cy = 320; camApply(); } // 방 전체가 보이게 : 두 친구가 다 화면 안에 있어야 끌 수 있다
    camHint(cam.mv ? (camVisOn() ? '옮기고 싶은 친구를 끌어서 원하는 자리에 놓아요!' : '친구를 끌어서 원하는 자리에 놓아요!') : '두 손가락으로 벌리면 커지고, 끌면 옮겨져요');
  };
  (function camInput() {
    const t = $('cam-touch'); let st = null;
    const pts = () => [...cam.ptrs.values()];
    const begin = () => {
      const P = pts(), r = $('camui').getBoundingClientRect();
      if (P.length >= 2) { const [a, b] = P; st = { two: true, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top, cx: cam.cx, cy: cam.cy }; }
      else if (P.length === 1) st = { two: false, x: P[0].x, y: P[0].y, cx: cam.cx, cy: cam.cy };
      else st = null;
    };
    t.addEventListener('pointerdown', (e) => {
      if (!cam) return; e.preventDefault(); try { t.setPointerCapture(e.pointerId); } catch (x) {}
      if (cam.mv && !camMoveBusy && !cam.ptrs.size) { const w = camCharAt(e.clientX, e.clientY); if (w) { cam.drag = { who: w, id: e.pointerId }; camDrop(e.clientX); return; } }
      cam.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); begin();
    });
    t.addEventListener('pointermove', (e) => {
      if (cam && cam.drag && cam.drag.id === e.pointerId) { camDrop(e.clientX); return; }
      if (!cam || !cam.ptrs.has(e.pointerId) || !st) return; cam.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const P = pts(), B = cam.base, r = $('camui').getBoundingClientRect();
      if (st.two && P.length >= 2) {
        const [a, b] = P, d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
        cam.cx = st.cx; cam.cy = st.cy; cam.z = st.z; camZoom(st.z * d / st.d, st.mx, st.my);
        cam.cx -= (mx - st.mx) / (B.sc * cam.z); cam.cy -= (my - st.my) / (B.sc * cam.z); camApply();
      } else if (!st.two) {
        cam.cx = st.cx - (e.clientX - st.x) / (B.sc * cam.z); cam.cy = st.cy - (e.clientY - st.y) / (B.sc * cam.z); camApply();
      }
    });
    const end = (e) => {
      if (!cam) return;
      if (cam.drag && cam.drag.id === e.pointerId) { const d = cam.drag; cam.drag = null; $('cam-drop').classList.remove('on'); if (e.type === 'pointerup') camMove(d.who, camPct(e.clientX)); return; }
      cam.ptrs.delete(e.pointerId); begin();
    };
    t.addEventListener('pointerup', end); t.addEventListener('pointercancel', end);
    t.addEventListener('wheel', (e) => { if (!cam) return; e.preventDefault(); const r = $('camui').getBoundingClientRect(); camZoom(cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  })();
  $('cam-in').onclick = () => { Snd.tap(); camZoom(Math.round((cam.z + .4) * 10) / 10); };
  $('cam-out').onclick = () => { Snd.tap(); camZoom(Math.round((cam.z - .4) * 10) / 10); };
  $('cam-x').onclick = () => { Snd.tap(); closeCamera(); };
  $('cam-album').onclick = () => { Snd.tap(); openAlbum(); };
  $('cam-shoot').onclick = () => camShoot();
  $('btn-cam').onclick = (e) => { e.stopPropagation(); Snd.tap(); openCamera(); };
  window.addEventListener('resize', () => { if (cam) setTimeout(camLayout, 60); });

  // 지금 찍힐 모습을 "다시 그릴 정보"로 적는다
  function photoSnap() {
    const rm = $('room'), R = rm.getBoundingClientRect(), z = cam ? cam.z : 1, B = cam ? cam.base : camBase();
    const U = (el) => { const r = el.getBoundingClientRect(); return [((r.left - R.left) / z - B.ox) / B.sc, ((r.top - R.top) / z - B.oy) / B.sc, r.width / z / B.sc, r.height / z / B.sc].map(v => Math.round(v * 10) / 10); };
    const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > .1 && el.getBoundingClientRect().width > 0; };
    const L = [], wk = $('walker'), R0 = S.roomId || 'main';
    if (vis(wk)) [...wk.children].forEach(c => {
      if (!vis(c)) return;
      if (c.id === 'pet') L.push({ k: 'pet', b: U(c), m: sleeping ? 'sleep' : (drawPet.m || 'idle'), f: wk.classList.contains('flip') ? 1 : 0 });
      else if (c.classList.contains('nest')) { const s = c.querySelector('svg'); if (s) L.push({ k: c.classList.contains('nest-b') ? 'nb' : c.classList.contains('nest-c') ? 'nc' : 'nf', b: U(s) }); }
      else if (c.classList.contains('bedquilt')) { const s = c.querySelector('svg'); if (s) L.push({ k: 'q', b: U(s) }); }
    });
    const v = $('visitor'); if (vis(v) && v.dataset.id && NB_ART[v.dataset.id]) L.push({ k: 'v', id: v.dataset.id, b: U(v) });
    const bl = $('ball'); if (vis(bl)) L.push({ k: 'ball', b: U(bl) });
    const d = new Date();
    return {
      ts: Date.now(), d: `${d.getMonth() + 1}월 ${d.getDate()}일`, vb: (cam ? camCrop() : [B.x, B.y, B.uw, B.uh]).map(n => Math.round(n * 10) / 10),
      room: { kind: S.kind, place: JSON.parse(JSON.stringify(S.place[R0] || {})), night: isNight(), weather: S.weather || 'sun', wall: S.wall[R0], floor: S.floor[R0], roomId: R0 },
      dark: rm.classList.contains('lights-off') ? (isNight() ? 1 : 2) : 0,
      pk: S.kind, st: S.stage, look: showAcc() ? JSON.parse(JSON.stringify(showAcc())) : null, nest: S.nest || 0, L,
      v: L.some(l => l.k === 'v') ? v.dataset.id : null
    };
  }
  // 정보를 SVG 한 장으로 그린다 (앨범 미리보기와 기기 저장에 같이 쓴다)
  function photoSVG(ph, W, H) {
    const [x, y, w, h] = ph.vb;
    const inBox = (str, b) => str.replace(/^\s*<svg\b([^>]*)>/, (m, a) => `<svg${a.replace(/\s(width|height|x|y|class|style)="[^"]*"/g, '')} x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" overflow="visible">`);
    let room = '';
    try { room = Scene.room(Object.assign({ balloons: false }, ph.room)); } catch (e) { room = ''; }
    room = room.replace(/^\s*<svg\b/, '<svg x="0" y="0" width="1000" height="640"');
    let dk = '';
    if (ph.dark) {
      const c = ph.dark === 1 ? '#16123C' : '#281E50', o = ph.dark === 1 ? .62 : .32;
      dk = `<defs><radialGradient id="ph-dk" gradientUnits="userSpaceOnUse" cx="675" cy="175" r="300"><stop offset="0" stop-color="${c}" stop-opacity="${(o * .25).toFixed(2)}"/><stop offset=".75" stop-color="${c}" stop-opacity="${o}"/></radialGradient></defs><rect x="-10" y="-10" width="1020" height="660" fill="url(#ph-dk)"/>`;
    }
    const lay = ph.L.map(l => {
      const s = l.k === 'pet' ? Art.draw(ph.pk, ph.st, l.m, ph.look) : l.k === 'v' ? (NB_ART[l.id] || '') : l.k === 'ball' ? Scene.ball()
        : l.k === 'nb' ? nestB(ph.nest) : l.k === 'nc' ? canopyH() : l.k === 'nf' ? nestF(ph.nest) : l.k === 'q' ? quiltH().replace('<svg ', '<svg preserveAspectRatio="none" ') : '';
      if (!s) return '';
      const n = inBox(s, l.b);
      return l.f ? `<g transform="translate(${(2 * l.b[0] + l.b[2]).toFixed(1)} 0) scale(-1 1)">${n}</g>` : n;
    }).join('');
    const defs = document.querySelector('#cn-defs defs');
    const el = document.createElementNS(SVGNS, 'svg');
    el.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); el.setAttribute('width', W); el.setAttribute('height', H); el.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    el.innerHTML = (defs ? defs.outerHTML : '') + room + dk + lay;
    return new XMLSerializer().serializeToString(el);
  }
  // SVG 를 <img>/blob 으로 열면 바깥 그림(img/…webp)을 못 불러와서 펫·방이 비어 보인다 → 그림을 data URI 로 박아 넣는다
  const imgData = {};
  function imgURI(u) {
    if (!imgData[u]) imgData[u] = fetch(u).then(r => { if (!r.ok) throw new Error('img'); return r.blob(); })
      .then(b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }))
      .catch(e => { delete imgData[u]; return ''; });
    return imgData[u];
  }
  async function photoSVGInl(ph, W, H) {
    let str = photoSVG(ph, W, H);
    const urls = [...new Set([...str.matchAll(/href="(img\/[^"]+)"/g)].map(m => m[1]))];
    const m = {}; await Promise.all(urls.map(async u => { m[u] = await imgURI(u); }));
    return str.replace(/href="(img\/[^"]+)"/g, (all, u) => m[u] ? `href="${m[u]}"` : all);
  }
  const thumbURL = {}, thumbBusy = {}, BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  function photoThumb(ph) {
    if (thumbURL[ph.ts]) return thumbURL[ph.ts];
    if (!thumbBusy[ph.ts]) {
      thumbBusy[ph.ts] = 1;
      const [, , w, h] = ph.vb, W = 480, H = Math.round(W * h / w);
      photoSVGInl(ph, W, H).then(str => {
        thumbURL[ph.ts] = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' }));
        document.querySelectorAll(`img[data-ts="${ph.ts}"]`).forEach(im => { if (!im.dataset.done) im.src = thumbURL[ph.ts]; });
      }).catch(() => { }).then(() => { delete thumbBusy[ph.ts]; });
    }
    return BLANK;
  }
  // 그림 파일(PNG)로 만든다: 기기에 저장할 때만
  function photoBlob(ph) {
    return new Promise((ok, no) => {
      const [, , w, h] = ph.vb, W = S.lowfx ? 1200 : 1600, H = Math.round(W * h / w);
      photoSVGInl(ph, W, H).then(str => {
      let url; try { url = URL.createObjectURL(new Blob([str], { type: 'image/svg+xml' })); } catch (e) { no(e); return; }
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
          g.fillStyle = '#F4F0FF'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); URL.revokeObjectURL(url);
          // 오른쪽 아래 작은 날짜 도장
          const fs = Math.round(W / 50), txt = `구름 둥지 · ${ph.d}`; g.font = `700 ${fs}px ${getComputedStyle(document.body).fontFamily}`;
          const tw = g.measureText(txt).width, px = fs * .8, bw = tw + px * 2, bh = fs * 1.9, bx = W - bw - fs, by = H - bh - fs;
          g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); if (g.roundRect) g.roundRect(bx, by, bw, bh, bh / 2); else g.rect(bx, by, bw, bh); g.fill();
          g.fillStyle = '#C9578A'; g.textBaseline = 'middle'; g.fillText(txt, bx + px, by + bh / 2 + 1);
          c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png');
        } catch (e) { no(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); no(new Error('img')); };
      img.src = url;
      }, no);
    });
  }
  function camShoot() {
    if (!cam || cam.busy) return; cam.busy = true; setTimeout(() => { if (cam) cam.busy = false; }, 700);
    Snd.shutter(); poked();
    if (!sleeping && S.stage >= 3) drawPet('happy');
    const ph = photoSnap();
    const f = $('cam-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    S.photos = S.photos || []; S.photos.unshift(ph);
    let drop = false; if (S.photos.length > PHOTO_MAX) { const old = S.photos.pop(); delete thumbURL[old.ts]; drop = true; }
    S.log.push({ e: 'photo' }); save(); camThumb();
    const a = $('cam-album'); a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop');
    toast(drop ? '앨범이 가득 차서 가장 오래된 사진은 빠졌어요' : `사진 앨범에 넣었어요 <b>(${S.photos.length}/${PHOTO_MAX})</b>`);
    const talk = level() === 'talk';
    if (cam.N && ph.v === cam.N.id) {
      const N = cam.N; cam.N = null;
      setTimeout(() => vSay(N, pick(['와, 잘 나왔다! 우리 둘 다 웃고 있어!', '찰칵! 오늘 사진 꼭 간직할게!'])), 500);
      gainNb(N);
    } else if (S.stage >= 3 && !sleeping) setTimeout(() => speak('home', talk ? pick(['찰칵! 예쁘게 나왔어?', '나 잘 나왔지? 한 장 더!', '브이~ 사진 찍는 거 좋아!']) : L3('care')), 400);
  }

  // ---------- 사진 앨범 ----------
  let albView = -1, albBlob = null, albURL = '', albDel = false;
  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function openAlbum(i) { albView = i == null ? -1 : i; overlay('ov-album', true); renderAlbum(); }
  function renderAlbum() {
    const P = S.photos || [], body = $('alb-body');
    if (albURL) { URL.revokeObjectURL(albURL); albURL = ''; } albBlob = null; albDel = false;
    if (albView < 0 || !P[albView]) {
      albView = -1; $('alb-title').textContent = `사진 앨범 (${P.length}/${PHOTO_MAX})`;
      body.innerHTML = P.length ? `<div class="alb-grid">${P.map((ph, i) => `<button class="alb-ph" data-i="${i}"><img alt="${ph.d} 사진" data-ts="${ph.ts}" src="${photoThumb(ph)}"><small>${ph.d}${ph.v ? ' · ' + nbName(ph.v) : ''}</small></button>`).join('')}</div>`
        : '<p class="sub">아직 찍은 사진이 없어요.<br>방에서 <b>📷 사진</b> 버튼을 눌러 찍어 봐요!</p>';
      body.querySelectorAll('.alb-ph').forEach(b => b.onclick = () => { Snd.tap(); albView = +b.dataset.i; renderAlbum(); });
      return;
    }
    const ph = P[albView], my = ph.ts;
    $('alb-title').textContent = `${ph.d} 사진`;
    body.innerHTML = `<div class="alb-view"><img id="alb-img" alt="찍은 사진" data-ts="${ph.ts}" src="${photoThumb(ph)}">
      <div class="alb-acts"><button class="btn" id="alb-back">← 앨범</button><button class="btn primary" id="alb-save" disabled>준비 중…</button><button class="btn" id="alb-del">지우기</button></div>
      <p class="alb-tip">기기에 저장이 안 되면, 사진을 손가락으로 길게 눌러 저장해요</p></div>`;
    $('alb-back').onclick = () => { Snd.tap(); albView = -1; renderAlbum(); };
    $('alb-del').onclick = () => {
      Snd.tap();
      if (!albDel) { albDel = true; $('alb-del').textContent = '한 번 더 누르면 지워요'; $('alb-del').classList.add('warn'); return; }
      const i = (S.photos || []).findIndex(p => p.ts === my); if (i >= 0) { S.photos.splice(i, 1); delete thumbURL[my]; save(); }
      albView = -1; renderAlbum(); if (cam) camThumb(); toast('사진을 지웠어요');
    };
    $('alb-save').onclick = () => { Snd.tap(); if (albBlob) savePhotoFile(albBlob, ph); };
    photoBlob(ph).then(b => {
      if (albView < 0 || !S.photos[albView] || S.photos[albView].ts !== my || !$('alb-save')) return;
      albBlob = b; albURL = URL.createObjectURL(b); $('alb-img').dataset.done = 1; $('alb-img').src = albURL;
      $('alb-save').disabled = false; $('alb-save').textContent = '📥 기기에 저장';
    }).catch(() => { if ($('alb-save')) $('alb-save').textContent = '저장할 수 없어요'; });
  }
  // 아이패드·아이폰: 공유 창에서 "이미지 저장"(사진 앱) / 그 밖: 다운로드 폴더로 저장
  function savePhotoFile(blob, ph) {
    const d = new Date(ph.ts), p2 = (n) => String(n).padStart(2, '0');
    const name = `cloud-nest-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.png`;
    const download = () => {
      try {
        const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000);
        toast(IS_IOS ? '“파일” 앱에 저장돼요' : '기기의 <b>다운로드</b> 폴더에 저장했어요', 3200);
      } catch (e) { toast('사진을 길게 눌러 저장해 주세요', 3200); }
    };
    let file = null; try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
    if (IS_IOS && file && navigator.canShare && navigator.share) {
      let can = false; try { can = navigator.canShare({ files: [file] }); } catch (e) {}
      if (can) { navigator.share({ files: [file] }).then(() => toast('사진을 저장했어요')).catch(e => { if (!e || e.name !== 'AbortError') download(); }); return; }
    }
    download();
  }
  $('alb-close').onclick = () => { Snd.tap(); overlay('ov-album', false); if (albURL) { URL.revokeObjectURL(albURL); albURL = ''; } };

  // ---------- 손님 호감도 ----------
  // 이웃 부탁(문제)과 놀러 와서 함께 한 놀이로 쌓인다. ♥가 늘수록 함께 할 수 있는 일이 늘어난다
  const NB_LV = [0, 3, 5, 7, 10]; // ♥1~♥5가 되는 점수
  const nbLv = (n) => NB_LV.filter(t => (n || 0) >= t).length;
  const nbHearts = (n) => '♥'.repeat(nbLv(n)) + '♡'.repeat(5 - nbLv(n));
  const NB_UNLOCK = { 3: '이제 <b>같이 사진</b>을 찍을 수 있어요', 4: '이제 <b>선물</b>을 주고받을 수 있어요', 5: '<b>단짝</b>이 됐어요! 더 자주 놀러 오고, 꼭 안아 줄 수 있어요. 곧 편지가 와요!' };
  function nbUnlockToast(N, a, delay) {
    const b = nbLv(S.nb[N.id]); if (b >= 5 && a < 5 && nbFrameGift(N)) setTimeout(() => toast(`<b>${N.name}</b>${Prob.jo(N.name, '이').slice(N.name.length)} 편지와 <b>사진 액자</b>를 보냈어요! 우편함을 열어 봐요`, 4200), delay + 4600);
    if (b > a && NB_UNLOCK[b]) setTimeout(() => { toast(`<b>${N.name}</b>${Prob.jo(N.name, '와').slice(N.name.length)} 더 친해졌어요 ${'♥'.repeat(b)}<br>${NB_UNLOCK[b]}`, 4200); Snd.combo(); }, delay);
  }
  function gainNb(N) {
    if (!dayCap('nbv-' + N.id, 2)) return; // 놀러 와서 올리는 호감도는 하루 2까지
    const a = nbLv(S.nb[N.id]); S.nb[N.id] = (S.nb[N.id] || 0) + 1; save(); nbUnlockToast(N, a, 1800);
  }

  // =====================================================================
  // 방 꾸미기: 자유 배치 · 벽지 · 바닥 · 다락방
  // =====================================================================
  const WALL_PRICE = { dots: 0, stripe: 20, star: 25, heart: 25, sky: 30 };
  const FLOOR_PRICE = { wood: 0, check: 20, mint: 25, night: 30 };
  function initRooms() {
    if (!S.place) { S.place = { main: {}, attic: {} }; (S.decor || []).forEach(id => { S.place.main[id] = Scene.DEF_POS[id] || (Scene.layerOf(id) === 'wall' ? [500, 250] : [500, 600]); }); }
    if (!S.place.attic) S.place.attic = {};
    S.wall = S.wall || { main: 'dots', attic: 'dots' }; S.floor = S.floor || { main: 'wood', attic: 'wood' };
    S.walls = S.walls || ['dots']; S.floors = S.floors || ['wood'];
    if (!S.roomId || (S.roomId === 'attic' && !atticOpen())) S.roomId = 'main';
    syncDecor();
  }
  const atticOpen = () => S.flv >= 3;
  function syncDecor() { S.decor = Object.keys(S.place.main); }
  const placedIn = (id) => (S.place.main[id] ? 'main' : S.place.attic[id] ? 'attic' : null);
  function roomSVG(hide) {
    const R0 = S.roomId || 'main';
    return Scene.room({ kind: S.kind, place: S.place[R0], night: isNight(), weather: S.weather || 'sun', wall: S.wall[R0], floor: S.floor[R0], roomId: R0, hide,
      balloons: false });
  }
  // 방 좌표 ↔ 화면 픽셀
  function roomMap() { const r = $('room').getBoundingClientRect(), sc = Math.max(r.width / 1000, r.height / 640); return { r, sc, ox: (r.width - 1000 * sc) / 2, oy: r.height - 640 * sc }; }

  // ---------- 다락방 오가기 ----------
  function renderRoomNav() {
    const b = $('btn-attic'); b.style.display = atticOpen() && !editing ? '' : 'none';
    b.innerHTML = S.roomId === 'attic' ? '<span>▼</span> 내 방' : '<span>▲</span> 다락방';
  }
  function walkerHome() { const wk = $('walker'); if (!wk) return; wk.classList.add('wmove'); wk.style.transitionDuration = '0s'; wk.style.left = '50%'; setTimeout(() => { wk.classList.remove('wmove'); wk.style.transitionDuration = ''; }, 50); }
  $('btn-attic').onclick = () => {
    Snd.tap(); poked();
    // 자는 친구는 스스로 걸어 올라갈(내려갈) 수 없다: 깨우지 않고 그대로 둔다
    if (sleeping || S.asleep) {
      speak('home', S.stage >= 3 ? `(${NM()}가 새근새근 자고 있어요. 깨어나면 같이 ${S.roomId === 'attic' ? '내 방으로 내려가요' : '다락방에 올라가요'})` : '(새근새근…)', { silent: true });
      toast(`자는 동안에는 ${S.roomId === 'attic' ? '내 방으로 내려갈' : '다락방에 올라갈'} 수 없어요`); return;
    }
    S.roomId = S.roomId === 'attic' ? 'main' : 'attic'; save();
    walkerHome();
    renderHome(); react('happy', 'hop');
    speak('home', level() === 'talk' ? (S.roomId === 'attic' ? pick(['다락방이다! 여기 비밀 기지 같아.', '동그란 창문으로 하늘이 보여!']) : pick(['내 방으로 돌아왔다!', '역시 내 방이 포근해.'])) : L3('care'));
  };

  // ---------- 꾸미기 모드 ----------
  let editing = false, sel = null, drag = null, panel = 'items';
  function enterEdit() {
    initRooms(); editing = true; sel = null; panel = 'items';
    $('room').classList.add('editing'); document.querySelector('.home').classList.add('editing'); clearTimeout(wanderT); $('bubble').classList.add('hide');
    renderEdit(); renderRoomNav();
  }
  function exitEdit() {
    editing = false; sel = null; $('room').classList.remove('editing'); document.querySelector('.home').classList.remove('editing'); $('edit-layer').innerHTML = ''; $('edit-bar').innerHTML = '';
    syncDecor(); save(); renderHome(); startWander(); renderRoomNav();
    if (!S.asleep) { speak('home', level() === 'talk' ? pick(['우와, 방이 새로워졌어!', '여기 진짜 마음에 들어!', '우리 방 최고야!']) : L3('care')); react('happy', 'hop'); } // 자는 동안은 반응 없음
  }
  function renderEdit() {
    if (!editing) return;
    $('room-bg').innerHTML = roomSVG(drag && drag.id);
    const m = roomMap(), L = $('edit-layer'); L.innerHTML = '';
    const P = S.place[S.roomId];
    Object.keys(P).forEach(id => {
      const [x0, y0, x1, y1] = Scene.itemBox(id, P[id][0], P[id][1]);
      const h = document.createElement('div'); h.className = 'handle' + (sel === id ? ' sel' : ''); h.dataset.id = id;
      Object.assign(h.style, { left: (m.ox + x0 * m.sc) + 'px', top: (m.oy + y0 * m.sc) + 'px', width: ((x1 - x0) * m.sc) + 'px', height: ((y1 - y0) * m.sc) + 'px' });
      if (sel === id) { const x = document.createElement('button'); x.className = 'h-del'; x.textContent = '✕'; x.setAttribute('aria-label', '치우기'); x.onpointerdown = (e) => e.stopPropagation(); x.onclick = (e) => { e.stopPropagation(); Snd.pop(); delete P[id]; sel = null; save(); renderEdit(); }; h.appendChild(x); }
      h.addEventListener('pointerdown', (e) => startDrag(e, id, h));
      L.appendChild(h);
    });
    renderEditBar();
  }
  function startDrag(e, id, h) {
    e.preventDefault(); sel = id; const P = S.place[S.roomId];
    drag = { id, sx: e.clientX, sy: e.clientY, x: P[id][0], y: P[id][1], moved: false };
    $('room-bg').innerHTML = roomSVG(id);
    h.classList.add('sel', 'drag'); h.innerHTML = Scene.itemAlone(id);
    try { h.setPointerCapture(e.pointerId); } catch (x) {}
    const m = roomMap();
    const move = (ev) => {
      const dx = (ev.clientX - drag.sx) / m.sc, dy = (ev.clientY - drag.sy) / m.sc; if (Math.hypot(dx, dy) > 3) drag.moved = true;
      const [nx, ny] = Scene.clampPos(id, drag.x + dx, drag.y + dy);
      const [x0, y0, x1, y1] = Scene.itemBox(id, nx, ny);
      Object.assign(h.style, { left: (m.ox + x0 * m.sc) + 'px', top: (m.oy + y0 * m.sc) + 'px' }); drag.nx = nx; drag.ny = ny;
    };
    const up = () => {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      if (drag.moved && drag.nx != null) { P[id] = [drag.nx, drag.ny]; Snd.pop(); save(); }
      drag = null; renderEdit();
    };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }
  function renderEditBar() {
    const bar = $('edit-bar'), R0 = S.roomId;
    const tabs = `<div class="eb-tabs"><button class="eb-tab ${panel === 'items' ? 'on' : ''}" data-p="items">가구</button><button class="eb-tab ${panel === 'wall' ? 'on' : ''}" data-p="wall">벽지</button><button class="eb-tab ${panel === 'floor' ? 'on' : ''}" data-p="floor">바닥</button><span class="eb-hint">${panel === 'items' ? '가구를 끌어서 옮기고, 아래에서 눌러 놓아요' : '눌러서 바꿔요'}</span><button class="btn small primary eb-done">다 했어요</button></div>`;
    let body = '';
    if (panel === 'items') {
      const free = S.items.filter(k => ITEMS[k] && ITEMS[k].kind === 'decor' && !placedIn(k));
      body = free.length ? free.map(k => `<button class="eb-item" data-add="${k}"><span>${Scene.item(k)}</span><small>${ITEMS[k].name}</small></button>`).join('')
        : `<p class="eb-empty">놓을 가구가 없어요.</p>`;
      body += `<button class="eb-item eb-shop" data-shop="1"><span>${ICON_SHOP}</span><small>가구·놀잇감 주문하기</small></button>`;
    } else {
      const isW = panel === 'wall', list = isW ? Scene.WALLS : Scene.FLOORS, own = isW ? S.walls : S.floors, cur = isW ? S.wall[R0] : S.floor[R0], price = isW ? WALL_PRICE : FLOOR_PRICE;
      body = Object.keys(list).map(k => `<button class="eb-item sw ${cur === k ? 'cur' : ''}" data-sw="${k}"><span>${Scene.swatch(isW ? 'wall' : 'floor', k, S.kind)}</span><small>${list[k].name}${own.includes(k) ? '' : ` · 별사탕 ${price[k]}`}</small></button>`).join('');
    }
    bar.innerHTML = tabs + `<div class="eb-row">${body}</div>`;
    bar.querySelectorAll('.eb-tab').forEach(b => b.onclick = () => { Snd.tap(); panel = b.dataset.p; renderEditBar(); });
    bar.querySelector('.eb-done').onclick = () => { Snd.tap(); exitEdit(); };
    const sh = bar.querySelector('[data-shop]'); if (sh) sh.onclick = () => { Snd.tap(); exitEdit(); wdFromEdit = true; openWardrobe('shop'); };
    bar.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
      const k = b.dataset.add; Snd.pop(); S.place[R0][k] = Scene.clampPos(k, ...(Scene.DEF_POS[k] || (Scene.layerOf(k) === 'wall' ? [500, 250] : [500, 600])));
      if (R0 === 'attic' && Scene.layerOf(k) === 'wall') S.place[R0][k] = Scene.clampPos(k, R(200, 300), 330);
      if (Scene.layerOf(k) === 'floor' && !Scene.DEF_POS[k]) S.place[R0][k] = Scene.clampPos(k, R(300, 760), R(560, 610));
      sel = k; S.log.push({ e: 'decor', id: k }); save(); renderEdit();
    });
    bar.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
      const k = b.dataset.sw, isW = panel === 'wall', own = isW ? S.walls : S.floors, price = (isW ? WALL_PRICE : FLOOR_PRICE)[k];
      if (!own.includes(k)) {
        if (S.candy < price) { toast(`별사탕이 ${price - S.candy}개 더 필요해요`); Snd.no(); return; }
        S.candy -= price; own.push(k); Snd.combo(); hud();
      } else Snd.tap();
      if (isW) S.wall[R0] = k; else S.floor[R0] = k; save(); renderEdit();
    });
  }
  window.addEventListener('resize', () => { if (editing) renderEdit(); });
  $('btn-deco').onclick = () => { Snd.tap(); poked(); editing ? exitEdit() : enterEdit(); };

  // =====================================================================
  // 그림책: 책장에서 골라 친구와 한 쪽씩 읽고, 마지막 장의 '책 속 수수께끼'를 푼다
  // =====================================================================
  const BOOKS = {
    cloudland: { title: '구름 나라의 생일 잔치', color: '#C9B8FF', from: 'start', mem: '구름 나라 생일 잔치 이야기 또 읽고 싶다!',
      pages: ['구름 나라에 아기 구름 뭉게가 살았어요. 오늘은 뭉게의 생일이에요.', '친구 구름들이 케이크를 만들었어요. 케이크를 똑같이 4조각으로 나누었더니 한 조각은 전체의 1/4이 되었어요.', '그런데 친구가 한 명 더 왔어요! 이번엔 5조각으로 나누니 한 조각이 1/5이 되었어요. 조각은 조금 작아졌지만 모두 웃었어요.', '뭉게는 생각했어요. "나눠 먹으니까 더 달콤해!" 그날 밤 하늘에는 무지개 구름이 떴대요.'],
      chat: ['케이크를 나누면 조각이 작아져도 기분은 커져!', '나도 생일 때 이렇게 나눠 먹고 싶어.'] },
    moonrabbit: { title: '달토끼의 떡방아', color: '#FFE29A', from: 'start', mem: '달토끼 떡방아 이야기 기억나? 쿵덕쿵덕!',
      pages: ['둥근 보름달에 달토끼가 살았어요. 달토끼는 매일 떡방아를 찧었어요.', '한 번 찧을 때마다 떡이 3개씩 생겼어요. 2번 찧으면 6개, 3번 찧으면 9개!', '"규칙이 보인다!" 달토끼는 신이 났어요. "찧은 횟수에 3을 곱하면 떡의 수야."', '달토끼는 만든 떡을 별님들에게 나눠 주었어요. 그래서 밤하늘 별들은 늘 배가 부르대요.'],
      chat: ['쿵덕쿵덕! 규칙을 찾으면 계산이 쉬워져.', '떡 먹고 싶다… 달토끼한테 하나만 달라고 할까?'] },
    owlstars: { title: '별을 세는 부엉이', color: '#9C86C9', from: 'owl', mem: '부엉이 박사님처럼 별을 어림해서 세 보고 싶어.',
      pages: ['별빛 언덕의 부엉이 박사는 밤마다 별을 셌어요.', '"하나, 둘, 셋… 1,467개!" 너무 많아서 머리가 빙글빙글했어요.', '그래서 박사는 반올림을 쓰기로 했어요. "백의 자리까지 반올림하면 약 1,500개구나!"', '어림하니 별 세기가 훨씬 쉬워졌어요. 박사는 기분 좋게 "부엉~" 하고 노래했대요.'],
      chat: ['어림하면 큰 수도 무섭지 않아!', '나도 오늘 밤 별 세어 볼래.'] },
    berryhide: { title: '딸기밭 숨바꼭질', color: '#F7A0C1', from: 'hedgehog', mem: '딸기밭 숨바꼭질처럼 우리도 숨바꼭질하자!',
      pages: ['딸기밭에서 고슴도치 도치와 친구들이 숨바꼭질을 했어요.', '도치는 가로 8 m, 세로 5 m인 딸기밭 둘레를 한 바퀴 돌며 친구들을 찾았어요. 둘레는 26 m였어요.', '친구들은 딸기 잎 뒤에 쏙쏙 숨었어요. 딸기밭 넓이가 40 m²나 되어서 찾기가 쉽지 않았어요.', '마지막으로 찾은 친구는 딸기를 먹다 들킨 토끼였어요. 모두 깔깔 웃었대요.'],
      chat: ['둘레는 한 바퀴, 넓이는 안쪽 전부!', '딸기 먹다 들킨 토끼… 혹시 나 아니겠지?'] },
    seafriends: { title: '바닷속 친구들', color: '#9EC2F2', from: 'penguin', mem: '바닷속 친구들 책에 나온 문어 정말 귀여웠어.',
      pages: ['펭귄 펭이는 바닷속 친구들을 만나러 풍덩 들어갔어요.', '문어는 다리가 8개예요. 문어 3마리가 모이니 다리가 모두 24개나 되었어요.', '물고기 떼는 0.5 m씩 헤엄치는 걸 4번 했어요. 모두 2 m를 간 셈이에요.', '펭이는 친구들과 손을 잡고 빙글빙글 춤을 추었어요. 바다가 반짝반짝 빛났대요.'],
      chat: ['문어 다리 24개! 손잡기 놀이 하면 엄청 길겠다.', '나도 바다에서 헤엄쳐 보고 싶어!'] },
    rainbow: { title: '무지개 다리 건너기', color: '#8FE0C9', from: 'squirrel', mem: '무지개 다리 책처럼 우리도 무지개 다리 건너 보자!',
      pages: ['비가 그친 뒤 꽃밭에 무지개 다리가 생겼어요.', '다람쥐 토리는 다리를 건너고 싶었어요. 다리는 접으면 양쪽이 똑같이 겹치는 선대칭 모양이었어요.', '토리는 다리 가운데 대칭축에 서서 양쪽을 바라보았어요. 왼쪽과 오른쪽 색깔이 똑같았어요.', '다리 끝에는 도토리가 가득한 상자가 있었어요. 토리는 친구들과 나눠 먹었대요.'],
      chat: ['접으면 똑같이 겹치는 모양, 선대칭!', '무지개 다리 끝에 뭐가 있을지 궁금해.'] }
  };
  const BOOK_FROM = { owl: '부엉이 박사', hedgehog: '고슴도치 도치', penguin: '펭귄 펭이', squirrel: '다람쥐 토리' };
  function bookCover(id) {
    const B = BOOKS[id], m = {
      cloudland: '<g fill="#fff"><circle cx="34" cy="50" r="12"/><circle cx="48" cy="44" r="15"/><circle cx="62" cy="50" r="11"/><rect x="24" y="50" width="48" height="10" rx="5"/></g><path d="M40 30 l3 6 6 .6 -4.5 4 1.3 6 -5.8 -3.2 -5.8 3.2 1.3 -6 -4.5 -4 6 -.6z" fill="#FFE29A"/>',
      moonrabbit: '<circle cx="48" cy="46" r="20" fill="#FFF6C9"/><ellipse cx="44" cy="36" rx="3.4" ry="9" fill="#fff" stroke="#E5679A" stroke-width="1.4"/><ellipse cx="52" cy="36" rx="3.4" ry="9" fill="#fff" stroke="#E5679A" stroke-width="1.4"/><circle cx="48" cy="50" r="9" fill="#fff" stroke="#E5679A" stroke-width="1.4"/>',
      owlstars: '<circle cx="40" cy="46" r="8" fill="#fff"/><circle cx="56" cy="46" r="8" fill="#fff"/><circle cx="40" cy="46" r="3.4" fill="#4A3552"/><circle cx="56" cy="46" r="3.4" fill="#4A3552"/>' + [[24, 26], [70, 30], [48, 22], [30, 64], [68, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#FFF3B0"/>`).join(''),
      berryhide: '<path d="M48 34 C64 30 70 46 64 58 C60 66 36 66 32 58 C26 46 32 30 48 34Z" fill="#F2678F" stroke="#C9466F" stroke-width="2"/><path d="M40 32 l4 4 4 -6 4 6 4 -4 -2 6 h-12z" fill="#7FCF95"/>',
      seafriends: '<path d="M20 58 q8 -8 16 0 t16 0 t16 0 t16 0" stroke="#fff" stroke-width="4" fill="none"/><path d="M40 30 c14 0 20 14 14 24 l-28 0 c-6 -10 0 -24 14 -24z" fill="#FFD3C4" stroke="#E7957C" stroke-width="2"/>',
      rainbow: '<g fill="none" stroke-width="5"><path d="M22 62 a26 26 0 0 1 52 0" stroke="#F7A0C1"/><path d="M28 62 a20 20 0 0 1 40 0" stroke="#FFD36E"/><path d="M34 62 a14 14 0 0 1 28 0" stroke="#9EC2F2"/></g>'
    }[id];
    return `<svg viewBox="0 0 96 120" aria-hidden="true"><rect x="6" y="4" width="84" height="112" rx="8" fill="${B.color}" stroke="rgba(74,53,82,.25)" stroke-width="2"/><rect x="6" y="4" width="10" height="112" rx="4" fill="rgba(255,255,255,.35)"/><g transform="translate(0 6)">${m}</g><rect x="20" y="86" width="56" height="18" rx="6" fill="rgba(255,255,255,.8)"/></svg>`;
  }
  const ownBooks = () => { S.books = S.books || ['cloudland', 'moonrabbit']; return S.books; };
  function openShelf() {
    const own = ownBooks();
    $('shelf-grid').innerHTML = Object.keys(BOOKS).map(id => {
      const B = BOOKS[id], has = own.includes(id), n = (S.read || {})[id] || 0;
      return `<button class="bookbtn ${has ? '' : 'lock'}" data-book="${id}"><span class="cover">${bookCover(id)}</span><b>${has ? B.title : '???'}</b><small>${has ? (n ? `${n}번 읽었어요` : '아직 안 읽었어요') : B.from === 'start' ? '' : `${BOOK_FROM[B.from]}에게 받아요`}</small></button>`;
    }).join('');
    $('shelf-grid').querySelectorAll('.bookbtn:not(.lock)').forEach(b => b.onclick = () => { Snd.tap(); openBook2(b.dataset.book); });
    overlay('ov-shelf', true);
  }
  let rb = null; // 읽는 중인 책 { id, page }
  function openBook2(id) {
    overlay('ov-shelf', false); rb = { id, page: 0 };
    $('read-cover').innerHTML = bookCover(id); $('read-pet').innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc());
    showPage(); overlay('ov-read', true);
  }
  function readSay(t) { const b = $('read-say'); b.querySelector('span').innerHTML = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); emoteText('read', t); }
  function showPage() {
    const B = BOOKS[rb.id], last = rb.page >= B.pages.length;
    $('read-title').textContent = B.title;
    $('read-pageno').textContent = last ? '마지막 장 · 책 속 수수께끼' : `${rb.page + 1} / ${B.pages.length}`;
    $('read-text').style.display = last ? 'none' : ''; $('read-quiz').style.display = last ? '' : 'none';
    $('read-next').style.display = last ? 'none' : ''; $('read-close').style.display = 'none';
    if (!last) {
      $('read-text').textContent = B.pages[rb.page];
      $('read-next').textContent = rb.page === B.pages.length - 1 ? '수수께끼 보기' : '다음 장 ▸';
      const t = level() === 'talk' ? (rb.page === 1 ? B.chat[0] : rb.page === 2 ? B.chat[1] : rb.page === 0 ? pick(['이 책 재밌어 보여!', '같이 읽자!', '두근두근, 무슨 이야기일까?']) : '오, 그다음은?') : L3('care');
      readSay(t); Snd.pop();
    } else {
      readQuiz(nextQ0());
    }
  }
  function readQuiz(q) {
    {
      rq = q; const U = Prob.UNITS[rq.unit];
      maybeTeach(rq);
      readSay(rq.teach ? TEACH_SAY[S.kind](rq.teach) : rq.retry ? RETRY_SAY() : rq.review ? REVIEW_SAY(rq) : level() === 'talk' ? '마지막 장에 수수께끼가 있어! 같이 풀어 보자.' : L3('care'));
      const tag = $('rd-tag'); tag.innerHTML = `${U.sem}학기 · ${U.name} ${SC('+2')}${rq.teach ? ' · 친구를 도와줘요' : ''}`; tag.classList.toggle('s1', U.sem === 1);
      $('rd-fig').innerHTML = rq.fig; $('rd-text').innerHTML = rq.q; $('rd-text').classList.toggle('long', rq.q.replace(/<[^>]+>/g, '').length > 30 || !!rq.fig);
      const box = $('rd-choices'); box.innerHTML = ''; box.className = 'choices' + (rq.choices.length === 3 ? ' three' : '');
      rq.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch' + (rq.txt ? ' txt' : ''); b.innerHTML = c; b.onclick = () => readAnswer(b, c); box.appendChild(b); });
      rq.lock = false;
    }
  }
  function readAnswer(btn, c) {
    if (rq.lock) return; rq.lock = true; const ok = c === rq.ans, st = S.stats[rq.unit] || (S.stats[rq.unit] = { c: 0, w: 0 }); S.total++; rec(rq.unit, ok, rq);
    const all = [...$('rd-choices').children];
    if (ok) { btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim')); st.c++; S.correct++; S.today++; S.xp++; S.candy += 2; if (rq.retry || rq.review) gainShard(rq, rq.retry ? 'retry' : 'review'); Snd.ok(); readSay((rq.teach ? TEACH_OK[S.kind] : L4('riddleOk')) + `<br><small style="font-size:.8em;color:#7A6283">별사탕 +${rq.teach ? 3 : 2}</small>`); if (rq.teach) { S.candy += 1; S.teach = (S.teach || 0) + 1; S.log.push({ e: 'teach', u: rq.unit }); if (dayCap('teach', 3)) addFriend(2); } }
    else { btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === rq.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); }); st.w++; Snd.no(); readSay(rq.teach && c === rq.teach ? TEACH_NO[S.kind].replace('{a}', rq.ans) : L4('riddleNo', { a: rq.ans })); if (!S.review.some(r => r.unit === rq.unit && r.type === rq.type)) S.review.push({ unit: rq.unit, type: rq.type, due: S.total + R(3, 6) }); }
    if (!ok && !rq.retry) { const ag = Prob.again(rq); if (ag) { save(); setTimeout(() => readQuiz(ag), 2300); return; } }
    S.read = S.read || {}; S.read[rb.id] = (S.read[rb.id] || 0) + 1; S.readT = (S.readT || []).filter(t => Date.now() - t < 40 * 60000).concat(Date.now()); if (dayCap('read', 3)) addFriend(3); S.log.push({ e: 'read', id: rb.id });
    $('read-close').style.display = ''; hud(); save();
  }
  $('read-next').onclick = () => { Snd.tap(); rb.page++; showPage(); };
  $('read-close').onclick = () => {
    Snd.tap(); overlay('ov-read', false); react('happy', 'hop');
    if (canGrow()) setTimeout(() => levelUp(), 300);
  };
  $('shelf-close').onclick = () => { Snd.tap(); overlay('ov-shelf', false); };
  // 이웃이 처음 고마워할 때 그림책을 선물로 준다
  function giveBook(nbId) {
    const id = Object.keys(BOOKS).find(k => BOOKS[k].from === nbId); if (!id) return '';
    const own = ownBooks(); if (own.includes(id)) return ''; own.push(id); return id;
  }

  // =====================================================================
  // 산책 끝: 이웃이 왼쪽에서 걸어와 인사하고 이야기하다가, 오른쪽 문제 칸에 부탁을 낸다
  // =====================================================================
  // 대화 한 줄: N(글) = 이웃, F(종류, 문장, 짧은 말, 뜻) = 친구. 친구는 자란 만큼 말한다
  //  5단계~ 문장 / 4단계 짧은 말 / 3단계 옹알이 + (뜻) / 알 몸짓. 어느 단계에서도 앞뒤 말이 이어져야 한다
  const N_ = (t) => ({ who: 'N', t }), F_ = (k, t, w, m) => ({ who: 'F', k, t, w, m: m || w });
  const EGG_TALK = { hi: '(알이 반가워서 콩콩 흔들려요)', ask: '(알이 궁금한지 갸우뚱해요)', yes: '(알이 좋다고 통통 흔들려요)', thx: '(알이 고마워서 반짝여요)', sad: '(알이 아쉬운지 살짝 움찔해요)', bye: '(알이 잘 가라고 살랑 흔들려요)' };
  const YES = F_('yes', '좋아, 어디 보자!', '응! 볼래!', '응!'), YES_OWL = F_('yes', '네! 풀어 볼게요!', '네! 해 볼래요!', '네!');
  const NB_CHAT = {
    squirrel: {
      first: [N_('어? 안녕! 나는 꽃밭에 사는 다람쥐 토리야.'), F_('hi', '안녕, 토리! 꽃밭 정말 예쁘다.', '안녕, 토리! 꽃 예뻐!', '안녕, 토리!'), N_('꽃구경 왔구나! 나는 겨울에 먹을 도토리를 모으다가 셈이 막혔어…'), F_('yes', '우리가 도와줄게! 같이 세어 보자.', '내가 도와줄게!', '도와줄게!'), N_('정말? 고마워! 그럼 이 문제 좀 봐 줄래?'), YES],
      again: [
        [N_('또 왔구나! 기다리고 있었어.'), F_('ask', '토리, 도토리는 많이 모았어?', '토리! 도토리 많아?', '도토리 많아?'), N_('도토리를 볼이 빵빵해질 만큼 모았어! 그런데 셈이 헷갈려. 도와줄래?'), YES],
        [N_('쉿! 방금 도토리를 어디에 묻었는지 까먹었어.'), F_('ask', '앗, 같이 찾아 줄까?', '찾아 줄까?'), N_('헤헤, 도토리는 냄새로 찾으면 돼! 대신 셈 문제를 도와줄래?'), YES],
        [N_('안녕! 오늘은 바람에 도토리가 잔뜩 떨어졌어.'), F_('hi', '우와, 신났겠다!', '우와! 좋겠다!', '우와, 좋겠다!'), N_('응! 그래서 셈할 게 또 생겼어. 같이 해 줄래?'), YES]
      ],
      ok: F_('thx', '우와, 꿀이다! 고마워, 토리!', '꿀이다! 고마워!', '고마워!'), no: F_('sad', '아깝다. 다음엔 꼭 맞힐게!', '다음엔 꼭!'),
      bye: [N_('응, 또 놀러 와! 안녕~'), F_('bye', '안녕, 토리! 또 올게!', '안녕, 토리!', '안녕!')]
    },
    penguin: {
      first: [N_('뒤뚱뒤뚱~ 안녕! 나는 바닷가에 사는 펭귄 펭이야.'), F_('hi', '안녕, 펭이! 바다 냄새가 좋다.', '안녕, 펭이! 바다다!', '안녕, 펭이!'), N_('바다 좋지? 그런데 나, 계산하다가 헷갈려서 뒤뚱거리고 있었어.'), F_('yes', '그럼 우리랑 같이 생각해 보자!', '같이 하자!'), N_('정말? 그럼 이 문제야. 잘 들어 봐!'), YES],
      again: [
        [N_('어서 와! 오늘 바다가 엄청 반짝이지?'), F_('hi', '응, 예쁘다! 펭이는 잘 지냈어?', '응! 펭이, 잘 있었어?', '응! 잘 있었어?'), N_('잘 지냈지! 그런데 또 셈할 게 생겼어. 도와줄래?'), YES],
        [N_('방금 파도 위에서 미끄럼을 탔어. 슝~!'), F_('ask', '재밌겠다! 안 다쳤어?', '슝! 안 아파?', '안 아파?'), N_('배로 타면 하나도 안 아파! 그런데 이 문제는 어려워. 같이 풀래?'), YES],
        [N_('오늘은 친구들이랑 잔치를 할 거야.'), F_('ask', '우와, 무슨 잔치야?', '잔치? 무슨 잔치?', '무슨 잔치?'), N_('물고기 잔치! 준비하다 보니 셈할 게 있어. 도와줄래?'), YES]
      ],
      ok: F_('thx', '별사탕이다! 고마워, 펭이!', '별사탕! 고마워!', '고마워!'), no: F_('sad', '응! 다음엔 꼭 맞힐게!', '응! 다음엔 꼭!', '다음엔 꼭!'),
      bye: [N_('그래, 다음에 또 만나! 뒤뚱뒤뚱~'), F_('bye', '잘 가, 펭이! 미끄러지지 마!', '잘 가, 펭이!', '잘 가!')]
    },
    hedgehog: {
      first: [N_('앗, 손님이다! 나는 딸기밭 주인 고슴도치 도치야.'), F_('hi', '안녕, 도치! 딸기가 정말 많다.', '안녕, 도치! 딸기 많다!', '안녕, 도치!'), N_('이 딸기는 내가 다 키웠어! 그런데 딸기 계산이 막혀서 끙끙대고 있었어.'), F_('yes', '우리가 도와줄게!', '내가 도와줄게!', '도와줄게!'), N_('와, 고마워! 가시는 꼭 눕히고 있을게. 이 문제야.'), YES],
      again: [
        [N_('또 놀러 왔구나! 딸기 하나 먹을래?'), F_('thx', '고마워, 도치! 냠냠, 달콤해!', '고마워! 냠냠, 달다!', '고마워! 냠냠!'), N_('헤헤, 천만에! 그럼 나도 하나 부탁할게. 이 문제 좀 도와줄래?'), YES],
        [N_('킁킁, 이 냄새는… 역시 너였구나!'), F_('ask', '내 냄새를 알아? 신기하다!', '내 냄새 알아? 우와!', '내 냄새 알아?'), N_('그럼! 고슴도치는 냄새를 잘 맡거든. 그런데 셈은 어려워. 도와줄래?'), YES],
        [N_('휴, 방금 깜짝 놀라서 몸을 동그랗게 말았어.'), F_('sad', '앗, 우리 때문에 놀랐어? 미안해!', '나 때문에? 미안!', '미안해!'), N_('괜찮아, 너라서 안심했어! 온 김에 이 문제도 같이 봐 줄래?'), YES]
      ],
      ok: F_('thx', '딸기다! 고마워, 도치!', '딸기다! 고마워!', '고마워!'), no: F_('sad', '고마워. 다음엔 꼭 도와줄게!', '다음엔 꼭!'),
      bye: [N_('또 놀러 와! 딸기 익혀 놓을게.'), F_('bye', '응, 또 올게! 안녕, 도치!', '응! 안녕, 도치!', '응! 안녕!')]
    },
    owl: {
      first: [N_('부엉~ 별빛 언덕에 손님이 오다니. 나는 부엉이 박사라네.'), F_('hi', '안녕하세요, 박사님! 별이 정말 많아요.', '안녕하세요! 별 많아요!', '안녕하세요!'), N_('허허, 별을 보다 보면 재미있는 수수께끼가 떠오르지.'), F_('yes', '저희도 들려주세요!', '들려주세요!'), N_('좋네. 그럼 내 수수께끼를 풀어 보겠나?'), YES_OWL],
      again: [
        [N_('부엉, 또 왔구먼. 반갑네.'), F_('ask', '박사님, 오늘도 별을 세셨어요?', '박사님, 별 셌어요?', '별 셌어요?'), N_('오늘도 별을 열심히 세었다네. 세다 보니 수수께끼가 떠올랐지. 풀어 보겠나?'), YES_OWL],
        [N_('허허, 안경을 닦고 보니 자네였구먼.'), F_('hi', '박사님, 안경이 멋있어요!', '안경 멋져요!'), N_('고맙네. 이 안경을 쓰면 수수께끼가 잘 떠오르지. 하나 풀어 보겠나?'), YES_OWL],
        [N_('쉿, 저기 별똥별이 지나갔다네.'), F_('ask', '우와! 소원 비셨어요?', '우와! 소원 빌었어요?', '소원 빌었어요?'), N_('자네가 놀러 오기를 빌었더니 정말 왔구먼! 내 수수께끼를 풀어 보겠나?'), YES_OWL]
      ],
      ok: F_('thx', '고맙습니다, 박사님! 별사탕이다!', '별사탕! 고맙습니다!', '고맙습니다!'), no: F_('sad', '네, 다음엔 꼭 맞힐게요!', '네! 다음엔 꼭이요!', '다음엔 꼭이요!'),
      bye: [N_('그럼 또 놀러 오게나. 부엉~'), F_('bye', '안녕히 계세요, 박사님!', '안녕히 계세요!')]
    }
  };
  function friendSay(L) {
    const lv = level(), nm = `<b class="spk me">${S.name}</b> `;
    if (lv === 'egg') return EGG_TALK[L.k];
    if (lv === 'babble') return nm + babbleSay(L.m, L.k === 'sad');
    return nm + (lv === 'word' ? L.w : L.t);
  }
  let nbs = null; // 이웃 만남 진행 상태
  function neighborScene(done) {
    const N = NEIGH[OUT.id]; if (!N) { done(); return; }
    if (!S.nb) S.nb = {};
    const met = (S.nb[N.id] || 0) > 0, C = NB_CHAT[N.id];
    // 만날 때마다 다른 이야기: 차례대로 돌아간다
    S.nbTalk = S.nbTalk || {}; const k = (S.nbTalk[N.id] || 0) % C.again.length; if (met) S.nbTalk[N.id] = k + 1;
    const lines = met ? C.again[k] : C.first;
    const el = $('nbw'); el.innerHTML = NB_ART[N.id]; el.dataset.id = N.id; el.className = 'nbw in'; el.style.display = '';
    $('qcard').classList.remove('retry', 'review'); // 앞 문제의 '한 번 더' 표시를 지운다
    // 대화 중에는 문제 칸에 이웃 이름표
    $('qtag').textContent = `${N.name}${met ? '' : ' · 처음 만났어요'}`; $('qtag').classList.remove('s1');
    $('qfig').innerHTML = `<div class="nb-portrait">${NB_ART[N.id]}</div>`; $('qtext').innerHTML = '<span class="nb-wait">이야기하는 중… 화면을 누르면 다음 말로 넘어가요</span>'; $('qtext').classList.remove('long'); $('choices').innerHTML = '';
    nbs = { N, lines, i: -1, done, phase: 'walk', end: nbAsk };
    Snd.babble(2, 'bunny'); $('stage').classList.add('meeting');
    setTimeout(() => { if (!nbs || nbs.phase !== 'walk') return; el.classList.remove('in'); el.classList.add('here'); nbs.phase = 'talk'; drawOutPet('idle'); nextNbLine(); }, 1500);
  }
  // 한 줄씩 주고받는다. 말하는 쪽은 폴짝, 듣는 쪽은 고개를 끄덕인다
  function nextNbLine() {
    if (!nbs || nbs.phase !== 'talk') return;
    nbs.i++;
    if (nbs.i >= nbs.lines.length) { nbs.phase = 'ask'; nbs.end(); return; }
    const L = nbs.lines[nbs.i], me = $('opet'), nb = $('nbw');
    (L.who === 'N' ? nb : me).classList.remove('nodding');
    if (L.who === 'N') { speak('out', `<b class="spk">${nbs.N.name}</b> ${L.t}`, { silent: true, who: 'N' }); Snd.babble(2, 'bunny'); nod(me); }
    else { speak('out', friendSay(L)); bounce(me); nod(nb); }
    if (L.bye) nb.classList.add('bye');
    clearTimeout(nbs.t); nbs.t = setTimeout(nextNbLine, L.ms || 2600);
  }
  function bounce(el) { el.classList.remove('talk'); void el.offsetWidth; el.classList.add('talk'); }
  function nod(el) { el.classList.remove('nodding'); void el.offsetWidth; el.classList.add('nodding'); setTimeout(() => el.classList.remove('nodding'), 1300); }
  $('stage').addEventListener('click', () => { if (nbs && nbs.phase === 'talk') { clearTimeout(nbs.t); nextNbLine(); } });
  function nbAsk() {
    const N = nbs.N; nq = nbQuestion(N); nPlace = OUT.id; maybeTeach(nq, true);
    const U = Prob.UNITS[nq.unit] || { sem: 1, name: '' };
    const tag = $('qtag'); tag.textContent = `${N.name}의 부탁 · ${questTag(nq)}${U.sem}학기 ${U.name}${nq.teach ? ' · 친구를 도와줘요' : ''}`; tag.classList.toggle('s1', U.sem === 1);
    $('qfig').innerHTML = ''; $('qtext').innerHTML = nq.q; $('qtext').classList.add('long');
    const box = $('choices'); box.innerHTML = ''; box.className = 'choices' + (nq.choices.length === 3 ? ' three' : '');
    nq.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch' + (nq.txt ? ' txt' : ''); b.innerHTML = c; b.onclick = () => nbBoardAnswer(b, c); box.appendChild(b); });
    const qc = $('qcard'); qc.classList.remove('in'); void qc.offsetWidth; qc.classList.add('in'); nq.lock = false;
    { const lead = questLead(nq); if (lead) speak('out', `<b class="spk">${N.name}</b> ${lead}`, { silent: true, who: 'N' }); const tq = nq; if (tq.teach) setTimeout(() => { if (nq === tq && !tq.lock && nbs && nbs.phase === 'ask') speak('out', TEACH_SAY[S.kind](tq.teach)); }, lead ? 2600 : 600); }
  }
  function nbBoardAnswer(btn, c) {
    if (nq.lock) return; nq.lock = true; const N = nbs.N, ok = c === nq.ans; S.total++; rec(nq.unit, ok, nq);
    const st = S.stats[nq.unit] || (S.stats[nq.unit] = { c: 0, w: 0 }), qx = nbChain(N, nq, ok), tn = teachNote(nq, ok, c); const all = [...$('choices').children];
    let msg;
    if (ok) {
      btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim')); st.c++; S.correct++; S.today++; S.xp++;
      const lv0 = nbLv(S.nb[N.id]); S.nb[N.id] = (S.nb[N.id] || 0) + 1; const [g, n] = N.gift; nbUnlockToast(N, lv0, 3200);
      if (g === 'candy') S.candy += n; else { initGarden(); S.pantry[g] = (S.pantry[g] || 0) + n; }
      const book = giveBook(N.id);
      msg = `${qx && qx.say ? qx.say : N.thx}${book ? ` 그리고 이 그림책 <b>「${BOOKS[book].title}」</b>도 선물이야!` : ''}<br><small style="font-size:.8em;color:#7A6283">${g === 'candy' ? `별사탕 +${n}` : `${ING_NAME[g]} +${n}`}${book ? ' · 그림책 +1' : ''}${qx ? `<br>${qx.small}` : ''}${tn}</small>`;
      Snd.combo(); outReact('happy', 'hop'); S.log.push({ e: 'help', id: N.id });
      if (S.nb[N.id] === 3) setTimeout(() => toast(`<b>${N.name}</b>${Prob.jo(N.name, '이').slice(N.name.length)} 가끔 방에 놀러 온대요!`), 1500);
    } else {
      btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === nq.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); }); st.w++;
      Snd.no(); msg = `${N.miss}<br><small style="font-size:.8em;color:#7A6283">정답은 ${nq.ans}${qx ? `<br>${qx.small}` : ''}${tn}</small>`;
    }
    save(); hud();
    // 이웃 말 → 친구 대답 → 작별 인사를 주고받고, 이웃이 왼쪽으로 걸어 나간다
    const C = NB_CHAT[N.id], fin = () => { $('nbw').style.display = 'none'; $('nbw').className = 'nbw'; $('stage').classList.remove('meeting'); const d = nbs.done; nbs = null; d(); };
    Object.assign(nbs, { lines: [Object.assign(N_(msg), { ms: 3400 }), ok ? C.ok : C.no, C.bye[0], Object.assign({}, C.bye[1], { bye: true, ms: 1900 })], i: -1, phase: 'talk', end: fin });
    nextNbLine();
  }

  // =====================================================================
  // 옷장: 거울 앞에서 부위별로 입히기 · 코디 저장 · 몸 색 · 옷 만들기 · 주문
  // =====================================================================
  const SLOTS = [['head', '머리'], ['face', '얼굴'], ['neck', '목'], ['body', '몸'], ['hand', '손'], ['back', '등']];
  const TINT_NAME = { snow: '눈처럼 하양', base: '처음 색', sunset: '노을 분홍', sky: '하늘', mint: '민트', lav: '라벤더', rainbow: '무지개', cream: '크림', choco: '초코', berry: '딸기', gray: '구름 회색' };
  const SEWABLE = ['apron', 'cape', 'pajama', 'dress', 'bag', 'tie'];
  let wdTab = 'wear', wdSlot = 'head', paintQ = null;
  function initWear() {
    S.wear = S.wear || {}; S.tint = S.tint || 'base'; S.tints = S.tints || ['base']; S.outfits = S.outfits || [null, null, null];
    if (S.acc && ITEMS[S.acc]) { S.wear[ITEMS[S.acc].slot || 'head'] = S.acc; S.acc = null; }
  }
  function wdSay(t) { if (wdAsleep()) t = '(쿨쿨… 자는 동안 옷을 입혀 줘요)'; const b = $('wd-say'); b.querySelector('span').innerHTML = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); if (!wdAsleep()) emoteText('wd', t); }
  // 자는 동안에는 옷을 갈아입혀도 깨어나 반응하지 않는다(자는 얼굴 그대로)
  const wdAsleep = () => S.stage >= 3 && (sleeping || !!S.asleep);
  function wdPet(mood = 'idle') {
    if (wdAsleep()) mood = 'sleep'; else if (mood !== 'idle') emoLock.wd = Date.now();
    let a = showAcc(); if (a && tryOn && ITEMS[tryOn].kind === 'acc') a = Object.assign({}, a, { wear: Object.assign({}, a.wear, { [ITEMS[tryOn].slot]: tryOn }) }); // 사기 전 미리 입어 보기(저장하지 않음)
    $('wd-pet').innerHTML = Art.draw(S.kind, S.stage, mood, a);
  }
  let wdFromEdit = false, tryOn = null; // tryOn: 상점에서 골라 둔(아직 사지 않은) 물건
  function openWardrobe(tab) {
    initWear(); wdTab = tab || 'wear'; paintQ = null; tryOn = null; wdPet('happy');
    wdSay(S.stage < 3 ? '(알에서 나오면 옷을 입을 수 있어요)' : level() === 'talk' ? pick(['오늘은 뭐 입을까?', '거울 앞에 서니까 두근두근!', '예쁘게 꾸며 줘!']) : L3('care'));
    renderWd(); overlay('ov-wd', true);
  }
  function renderWd() {
    document.querySelectorAll('#wd-tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === wdTab));
    renderPresets();
    const body = $('wd-body'), own = (id) => S.items.includes(id);
    if (tryOn && (wdTab !== 'shop' || own(tryOn))) { tryOn = null; wdPet(); } // 상점을 벗어나면 미리 입은 옷은 벗는다
    renderBuyBar();
    if (wdTab === 'wear') {
      const ids = Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'acc' && ITEMS[k].slot === wdSlot);
      body.innerHTML = `<div class="slot-row">${SLOTS.map(([k, n]) => `<button class="slot ${wdSlot === k ? 'on' : ''}" data-slot="${k}">${n}${S.wear[k] ? ' ●' : ''}</button>`).join('')}</div>
        <div class="wd-grid"><button class="wd-item off" data-off="1"><span class="ia"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke="#C9B8D9" stroke-width="3"/><path d="M10 30 L30 10" stroke="#C9B8D9" stroke-width="3"/></svg></span><b>안 입기</b></button>
        ${ids.map(k => { const I = ITEMS[k], o = own(k), on = S.wear[wdSlot] === k; return `<button class="wd-item ${o ? '' : 'lock'} ${on ? 'on' : ''}" data-wear="${k}"><span class="ia">${Art.wearIcon(k, S.kind, S.wcol)}</span><b>${I.name}</b><small>${o ? (on ? '입는 중 · 누르면 벗기' : '') : I.sew ? '재봉 공방에서 만들어요' : I.gift ? '생일 선물' : `주문 · 별사탕 ${I.price}`}</small></button>`; }).join('')}</div>`;
      const curW = S.wear[wdSlot];
      if (curW && Art.WEAR[curW] && Art.WEAR[curW].cm) {
        const cc = (S.wcol || {})[curW] || 'base';
        body.insertAdjacentHTML('beforeend', `<div class="col-row"><b>${ITEMS[curW].name} 색</b>${['base', ...Object.keys(Art.PAL)].map(c => `<button class="col-sw ${cc === c ? 'on' : ''}" data-col="${c}" aria-label="${c === 'base' ? '원래 색' : Art.PAL[c][0]}" style="background:${c === 'base' ? 'conic-gradient(#FFC7D9,#C9B8FF,#A8E6CF,#FFE08A,#FFC7D9)' : Art.PAL[c][1]};border-color:${c === 'base' ? '#C9B8D9' : Art.PAL[c][2]}">${c === 'base' ? '<i>원래</i>' : ''}</button>`).join('')}</div>`);
        body.querySelectorAll('[data-col]').forEach(b => b.onclick = () => {
          S.wcol = S.wcol || {}; const c = b.dataset.col; if (c === 'base') delete S.wcol[curW]; else S.wcol[curW] = c;
          if (!wdAsleep()) Snd.pop(); save(); wdPet('happy'); if (!wdAsleep()) sparks($('wd-mirror'), 8);
          wdSay(level() === 'talk' ? pick(['우와, 이 색 예쁘다!', '이 색 나한테 어울려?', '새 옷 같아!', '이 색 마음에 쏙 들어!']) : L3('care')); renderWd();
        });
      }
      body.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { Snd.tap(); wdSlot = b.dataset.slot; renderWd(); });
      body.querySelector('[data-off]').onclick = () => { Snd.tap(); delete S.wear[wdSlot]; save(); wdPet(); renderWd(); };
      body.querySelectorAll('[data-wear]').forEach(b => b.onclick = () => {
        const k = b.dataset.wear;
        if (!own(k)) { if (ITEMS[k].sew) { Snd.no(); wdTab = 'sew'; renderWd(); } else if (ITEMS[k].gift) Snd.no(); else { Snd.tap(); wdTab = 'shop'; renderWd(); shopPick(k); } return; }
        if (S.stage < 3) { toast('알에서 나오면 입을 수 있어요'); return; }
        if (S.wear[wdSlot] === k) { delete S.wear[wdSlot]; Snd.tap(); save(); wdPet(); wdSay(level() === 'talk' ? `${Prob.jo(ITEMS[k].name, '을')} 벗었어.` : L3('care')); renderWd(); return; }
        S.wear[wdSlot] = k; if (!wdAsleep()) Snd.pop();
        const ts = (TASTE[S.kind].acc || {})[k] || 'like', first = !S.known.acc[k]; S.known.acc[k] = ts; if (first && !wdAsleep()) addFriend(ts === 'love' ? 6 : 2);
        wdPet(ts === 'hate' ? 'sad' : 'happy'); const p = $('wd-pet'); p.classList.remove('hop'); if (!wdAsleep()) { void p.offsetWidth; p.classList.add('hop'); }
        wdSay(level() === 'talk' ? fillJo(lineFrom(TASTE_LINE[S.kind].acc[ts], 'ta'), '{x}', ITEMS[k].name) : ts === 'hate' ? L3('yuck') : L3('care'));
        S.log.push({ e: 'wear', id: k }); save(); renderWd();
      });
    } else if (wdTab === 'album') {
      const al = S.album || [];
      body.innerHTML = `<div class="al-top"><button class="btn primary" id="al-snap">${CAMERA} 지금 모습 찍기</button><button class="btn" id="al-room">📷 사진 앨범 (${(S.photos || []).length})</button><small>사진은 12장까지 모여요</small></div>
        <div class="al-grid">${al.length ? al.map((ph, i) => `<div class="al-ph"><span class="al-pic">${Art.draw(ph.k, ph.st, ph.m || 'happy', { wear: ph.wear, tint: ph.tint, col: ph.col })}</span><small>${ph.d}</small><button class="al-use" data-use="${i}">이 옷 입기</button></div>`).join('') : '<p class="sub">아직 사진이 없어요. 예쁘게 입히고 찍어 봐요!</p>'}</div>`;
      $('al-snap').onclick = snapPhoto;
      $('al-room').onclick = () => { Snd.tap(); openAlbum(); };
      body.querySelectorAll('[data-use]').forEach(b => b.onclick = () => {
        const ph = al[+b.dataset.use]; if (ph.k !== S.kind) return; if (!wdAsleep()) Snd.pop();
        S.wear = Object.fromEntries(Object.entries(ph.wear || {}).filter(([, id]) => S.items.includes(id))); S.wcol = Object.assign({}, ph.col || {}); if (S.tints.includes(ph.tint)) S.tint = ph.tint;
        save(); wdPet('happy'); wdSay(level() === 'talk' ? '그때 그 옷이다! 기억나?' : L3('care')); renderWd();
      });
    } else if (wdTab === 'tint') {
      if (paintQ) return renderPaint();
      const tints = Object.keys(Art.TINT_DEF[S.kind]);
      body.innerHTML = `<p class="sub">물감 공방에서 물감을 만들면 몸 색을 바꿀 수 있어요</p><div class="wd-grid">${tints.map(t => { const o = S.tints.includes(t), on = S.tint === t;
        return `<button class="wd-item ${on ? 'on' : ''}" data-tint="${t}"><span class="ia">${Art.draw(S.kind, Math.max(3, S.stage), 'happy', { wear: {}, tint: t })}</span><b>${TINT_NAME[t]}</b><small>${o ? (on ? '지금 색' : '바꾸기') : '물감 만들기 (문제 2개)'}</small></button>`; }).join('')}</div>`;
      body.querySelectorAll('[data-tint]').forEach(b => b.onclick = () => {
        const t = b.dataset.tint; Snd.tap();
        if (S.stage < 3) { toast('알에서 나오면 색을 바꿀 수 있어요'); return; }
        if (S.tints.includes(t)) { S.tint = t; save(); wdPet('happy'); if (!wdAsleep()) sparks($('wd-mirror'), 14); wdSay(level() === 'talk' ? pick(['우와, 새 색이다! 어울려?', '몸이 반짝반짝해!', '나 이 색 마음에 들어!']) : L3('care')); renderWd(); }
        else if (S.ink) { Snd.no(); toast('몸에 검은 얼룩이 있어요. 먼저 <b>목욕</b>으로 씻겨 줘요'); }
        else { paintQ = { tint: t, got: 0, miss: 0 }; renderPaint(); }
      });
    } else if (wdTab === 'sew') {
      body.innerHTML = `<p class="sub">단계마다 문제를 풀면 옷이 완성돼요 (문제 4개)</p><div class="wd-grid">${SEWABLE.map(k => `<button class="wd-item ${own(k) ? 'on' : ''}" data-sew="${k}"><span class="ia">${Art.wearIcon(k, S.kind, S.wcol)}</span><b>${ITEMS[k].name}</b><small>${own(k) ? '만들었어요 · 다시 만들기' : '만들기'}</small></button>`).join('')}</div>`;
      body.querySelectorAll('[data-sew]').forEach(b => b.onclick = () => { Snd.tap(); overlay('ov-wd', false); startSew(b.dataset.sew); });
    } else {
      const rank = (k) => k === 'partyballoon' && partyOn() ? -9 : (ITEMS[k].kind === 'acc' ? 0 : ITEMS[k].toy ? 1 : 2) * (wdFromEdit ? -1 : 1);
      const ids = Object.keys(ITEMS).filter(k => !own(k) && ITEMS[k].price && !ITEMS[k].sew && !ITEMS[k].gift).sort((a, b) => rank(a) - rank(b));
      body.innerHTML = `<p class="sub">가진 별사탕 <b>${S.candy}</b>개 · 누르면 먼저 구경해요</p><div class="wd-grid">${ids.map(k => `<button class="wd-item ${tryOn === k ? 'sel' : ''}" data-buy="${k}"><span class="ia">${ITEMS[k].kind === 'acc' ? Art.wearIcon(k, S.kind) : Scene.item(k)}</span><b>${ITEMS[k].name}</b><small>${ITEMS[k].kind === 'acc' ? '옷' : ITEMS[k].toy ? '놀잇감' : '가구'} · 별사탕 ${ITEMS[k].price}</small></button>`).join('') || '<p class="sub">모두 모았어요!</p>'}</div>`;
      body.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { Snd.tap(); shopPick(tryOn === b.dataset.buy ? null : b.dataset.buy); });
    }
  }
  // 상점: 누르면 거울에서 입어 보고, 아래 '구입' 단추를 눌러야 산다
  function shopPick(k) {
    tryOn = k;
    $('wd-body').querySelectorAll('[data-buy]').forEach(b => b.classList.toggle('sel', b.dataset.buy === k));
    renderBuyBar();
    const sel = $('wd-body').querySelector('[data-buy].sel'); if (sel) sel.scrollIntoView({ block: 'nearest' });
    const acc = k && ITEMS[k].kind === 'acc';
    wdPet(acc ? 'happy' : 'idle');
    if (!acc) return;
    if (S.stage < 3) { wdSay('(알에서 나오면 입어 볼 수 있어요)'); return; }
    const p = $('wd-pet'); p.classList.remove('hop'); if (!wdAsleep()) { void p.offsetWidth; p.classList.add('hop'); }
    wdSay(level() === 'talk' ? pick(['이거 어때? 어울려?', '입어 보니까 두근두근!', '거울 좀 볼게… 어때?']) : L3('care'));
  }
  function renderBuyBar() {
    const bar = $('wd-buy'), I = wdTab === 'shop' && tryOn ? ITEMS[tryOn] : null;
    bar.hidden = !I; if (!I) { bar.innerHTML = ''; return; }
    const lack = I.price - S.candy;
    bar.innerHTML = `<span class="bi">${I.kind === 'acc' ? Art.wearIcon(tryOn, S.kind) : Scene.item(tryOn)}</span><span class="bt"><b>${I.name}</b><small>별사탕 ${I.price}${lack > 0 ? ` · ${lack}개 모자라요` : ''}</small></span><button class="btn ${lack > 0 ? '' : 'primary'}" id="wd-buy-go">구입</button>`;
    $('wd-buy-go').onclick = () => buyPicked(tryOn);
  }
  function buyPicked(k) {
    const I = ITEMS[k]; if (!I || S.items.includes(k)) return;
    if (S.candy < I.price) { Snd.no(); toast(`별사탕이 ${I.price - S.candy}개 더 필요해요. 나들이에서 문제를 풀어 모아요!`); return; }
    S.candy -= I.price; S.items.push(k); tryOn = null; Snd.combo(); hud(); save();
    toast(`<b>${I.name}</b>${Prob.jo(I.name, '이').slice(I.name.length)} 도착했어요!`);
    if (k === 'partyballoon') { initRooms(); S.place.main[k] = Scene.clampPos(k, 500, 150); S.log.push({ e: 'decor', id: k }); syncDecor(); save(); overlay('ov-wd', false); renderHome(); return; }
    if (I.kind === 'acc') {
      wdSlot = I.slot; wdTab = 'wear'; renderWd();
      // 입어 보던 옷은 산 뒤에도 그대로 입고 있게(옷장에서 누른 것과 같은 반응)
      const w = $('wd-body').querySelector(`[data-wear="${k}"]`); if (S.stage >= 3 && w) w.click(); else wdPet();
    } else { setTimeout(() => toast(I.toy ? `<b>꾸미기</b>에서 방에 놓으면 ${NM()}랑 같이 놀 수 있어요!` : '<b>꾸미기</b>에서 방에 놓을 수 있어요'), 2500); renderWd(); }
  }
  const CAMERA = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  // 사진 찍기: 거울이 번쩍 하고, 지금 모습이 앨범에 모인다
  function snapPhoto() {
    if (S.stage < 3) { toast('알에서 나오면 사진을 찍을 수 있어요'); return; }
    const m = $('wd-mirror'), f = document.createElement('div'); f.className = 'snapflash'; m.appendChild(f); setTimeout(() => f.remove(), 600);
    Snd.pop(); setTimeout(() => Snd.chime && Snd.chime(), 120);
    const d = new Date(), pose = pick(['happy', 'smug', 'wide']);
    S.album = S.album || []; S.album.unshift({ k: S.kind, st: S.stage, m: pose, wear: Object.assign({}, S.wear), tint: S.tint, col: Object.assign({}, S.wcol || {}), d: `${d.getMonth() + 1}월 ${d.getDate()}일` });
    if (S.album.length > 12) S.album.length = 12;
    S.log.push({ e: 'photo' }); save(); wdPet(pose);
    wdSay(level() === 'talk' ? pick(['찰칵! 예쁘게 나왔어?', '브이~ 한 장 더 찍자!', '우와, 사진 속 나 진짜 귀엽다!']) : L3('care'));
    if (wdTab === 'album') setTimeout(renderWd, 350);
  }
  function renderPresets() {
    $('wd-presets').innerHTML = S.outfits.map((o, i) => `<div class="preset"><button class="pre-load" data-load="${i}" ${o ? '' : 'disabled'}>${o ? Art.draw(S.kind, Math.max(3, S.stage), 'idle', { wear: o.wear, tint: o.tint }) : `<span>코디 ${i + 1}</span>`}</button><button class="pre-save" data-save="${i}">저장</button></div>`).join('');
    $('wd-presets').querySelectorAll('[data-load]').forEach(b => b.onclick = () => {
      const o = S.outfits[+b.dataset.load]; if (!o) return; if (!wdAsleep()) Snd.pop();
      S.wear = Object.assign({}, Object.fromEntries(Object.entries(o.wear).filter(([, id]) => S.items.includes(id)))); if (S.tints.includes(o.tint)) S.tint = o.tint;
      save(); wdPet('happy'); wdSay(level() === 'talk' ? '이 코디 좋아!' : L3('care')); renderWd();
    });
    $('wd-presets').querySelectorAll('[data-save]').forEach(b => b.onclick = () => { Snd.combo(); S.outfits[+b.dataset.save] = { wear: Object.assign({}, S.wear), tint: S.tint, col: Object.assign({}, S.wcol || {}) }; save(); toast(`지금 모습을 <b>코디 ${+b.dataset.save + 1}</b>에 저장했어요`); renderPresets(); });
  }
  // 물감 공방: 분수 문제 2개를 맞히면 새 색 물감이 완성
  function renderPaint() {
    const body = $('wd-body'), P = paintQ;
    P.q = Prob.themed('paint'); maybeTeach(P.q, true);
    body.innerHTML = `<div class="paint-head"><span class="paint-pot" style="--c:${(Art.TINT_DEF[S.kind][P.tint].g || Art.TINT_DEF[S.kind][P.tint].lin || ['#fff'])[2] || '#FFD3E2'}"></span><b>${TINT_NAME[P.tint]} 물감 만들기</b><span>${P.got} / 2</span></div><p class="paint-warn ${P.miss ? 'on' : ''}">${P.miss ? '한 번만 더 틀리면 물감이 터져서 염색에 실패해요!' : '2번 틀리면 염색에 실패해요. 차근차근 풀어요'}</p>
      <div class="qcard small"><div class="qtag">물감 공방${P.q.teach ? ' · 친구를 도와줘요' : ''}</div><div class="qtext long">${P.q.q}</div></div><div class="choices${P.q.choices.length === 3 ? ' three' : ''}" id="paint-ch"></div><button class="btn ghost" id="paint-stop">그만할래요</button>`;
    P.q.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch'; b.innerHTML = c; b.onclick = () => paintAnswer(b, c); $('paint-ch').appendChild(b); });
    $('paint-stop').onclick = () => { Snd.tap(); paintQ = null; renderWd(); };
    P.lock = false; if (P.q.teach) wdSay(TEACH_SAY[S.kind](P.q.teach));
  }
  function paintAnswer(btn, c) {
    const P = paintQ; if (P.lock) return; P.lock = true; const q = P.q, ok = c === q.ans, _r = rec(q.unit, ok, q), st = S.stats[q.unit] || (S.stats[q.unit] = { c: 0, w: 0 }); S.total++;
    const all = [...$('paint-ch').children];
    if (ok) {
      btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim')); st.c++; S.correct++; S.today++; S.xp++; P.got++; Snd.ok();
      if (q.teach) { S.candy += 1; S.teach = (S.teach || 0) + 1; S.log.push({ e: 'teach', u: q.unit }); if (dayCap('teach', 3)) addFriend(2); if (P.got < 2) wdSay(TEACH_OK[S.kind]); }
      if (P.got >= 2) {
        S.tints.push(P.tint); S.tint = P.tint; S.log.push({ e: 'tint', id: P.tint }); paintQ = null; save();
        setTimeout(() => { Snd.level(); wdPet('happy'); sparks($('wd-mirror'), 20); wdSay(level() === 'talk' ? `${TINT_NAME[P.tint]} 색이 됐어! 나 어때?` : L3('care')); renderWd(); }, 700);
        return;
      }
    } else {
      btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === q.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); }); st.w++; Snd.no();
      P.miss = (P.miss || 0) + 1; if (q.teach && c === q.teach) wdSay(TEACH_NO[S.kind].replace('{a}', q.ans));
      if (P.miss >= 2) { save(); setTimeout(() => paintFail(P), 1300); return; }
    }
    save(); setTimeout(renderPaint, ok ? 800 : 1800);
  }
  // 염색 실패: 물감이 펑 터져 몸 곳곳에 검은 얼룩이 묻는다 → 목욕해야 지워진다
  function paintFail(P) {
    paintQ = null; S.ink = 1; S.needs.clean = Math.min(S.needs.clean, 30); S.log.push({ e: 'inkfail', id: P.tint }); save();
    const m = $('wd-mirror'); for (let i = 0; i < 10; i++) { const d = document.createElement('i'); d.className = 'inksplat'; d.style.left = (35 + Math.random() * 30) + '%'; d.style.top = (30 + Math.random() * 35) + '%'; d.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); d.style.setProperty('--dy', (Math.random() * 120 - 60) + 'px'); m.appendChild(d); setTimeout(() => d.remove(), 900); }
    Snd.pop(); setTimeout(() => Snd.no(), 120); wdPet('sad');
    wdSay(level() === 'talk' ? pick(['으앙! 물감이 펑 터졌어… 몸에 얼룩이 잔뜩 묻었어. 목욕시켜 줘!', '앗, 염색이 망했어! 까만 얼룩투성이야… 씻겨 줄래?']) : '(으앙… 까만 얼룩투성이가 됐어요)');
    toast(`<b>염색에 실패했어요!</b> 몸에 검은 얼룩이 묻었어요. <b>목욕</b>으로 씻겨 줘요`, 3600);
    renderWd();
  }
  document.querySelectorAll('#wd-tabs .tab').forEach(b => b.onclick = () => { Snd.tap(); wdTab = b.dataset.tab; paintQ = null; renderWd(); });
  $('wd-close').onclick = () => { Snd.tap(); overlay('ov-wd', false); paintQ = null; tryOn = null; renderHome(); if (wdFromEdit) { wdFromEdit = false; setTimeout(enterEdit, 200); return; } if (!wdAsleep()) react('happy', 'hop'); if (canGrow()) setTimeout(() => levelUp(), 300); };

  // ---------- 재봉 공방 (나들이처럼 단계마다 문제) ----------
  const SEW_STEPS = [['천 자르기', 'cut', 'area'], ['바느질하기', 'stitch', 'rule'], ['무늬 넣기', 'pattern', 'sym'], ['리본·레이스 달기', 'ribbon', 'frac']];
  const SEW_COLOR = { apron: '#FFE0EA', cape: '#D9CCFF', pajama: '#D6E7FF', dress: '#FFC7D9', bag: '#FFD3C4', tie: '#BFDCFF' };
  const SEW_FAIL = 2; // 옷 만들기: 한 번 더 기회까지 틀린 문제가 이만큼이면 옷이 엉망이 된다
  function startSew(id) { initWear(); OUT = { type: 'sew', id, step: 0, n: 4, res: [], finds: [], fill: 0, anim: false }; beginOut(); setTimeout(() => toast(`한 번 더 기회까지 틀린 문제가 <b>${SEW_FAIL}개</b>가 되면 옷이 엉망이 돼요! 차근차근 풀어요`, 3200), 600); }

  // ---------- 바람 들어주기 ----------
  function fulfill(t, id, where = 'home') {
    const w = S.wishes.find(x => !x.done && x.t === t && x.id === id); if (!w) return false;
    w.done = true; S.candy += 5; addFriend(10); S.log.push({ e: 'wish', t, id });
    setTimeout(() => { toast(`바람을 들어줬어요! <b>우정 +10 · 별사탕 +5</b>`); Snd.combo(); }, 600);
    if (S.wishes.every(x => x.done)) { S.candy += 10; addFriend(10); S.log.push({ e: 'allwish' }); setTimeout(() => { toast('오늘의 바람을 모두 들어줬어요! <b>보너스 별사탕 +10</b>'); if (where === 'home') speak('home', line('allWish')); }, 3000); }
    save(); return true;
  }

  // ---------- 돌보기 (같이 하기) ----------
  // 거절: 싫다고 했는데 90초 안에 같은 걸 또 권하면, 세 번째부터 속상해하고 우정이 조금 준다
  function loseFriend(v) { const f = S.fxp; S.fxp = Math.min(f, Math.max(FRIEND_XP[S.flv] || 0, f - v)); hud(); return S.fxp < f; } // 우정 단계 아래로는 안 내려간다. 실제로 줄었는지 알려 준다
  // 거절 모습: 표정(art) + 몸짓(css) + 둘레 효과
  const NO_FX = {
    dizzy: { mood: 'dizzy', cls: 'act-dizzy', fx: 'orbit' },   // 눈이 뱅글뱅글
    sleepy: { mood: 'sleepy', cls: 'act-yawn', fx: 'zz' },     // 하품하며 졸려
    full: { mood: 'full', cls: 'act-belly', fx: 'puff' },      // 배를 통통
    clean: { mood: 'smug', cls: 'act-nono', fx: 'shine' },     // 뽀송뽀송 반짝
    awake: { mood: 'wide', cls: 'act-boing', fx: 'bang' },     // 말똥말똥 통통 튐
    later: { mood: 'smug', cls: 'act-sway', fx: 'heart' },     // 이따 또 해 줘
    blue: { mood: 'sad', cls: 'act-droop', fx: 'cloud' },      // 기분이 별로
    tickle: { mood: 'tickle', cls: 'act-squirm', fx: 'tick' }, // 간지러워
    upset: { mood: 'pout', cls: 'act-turn', fx: 'fume' }       // 속상해
  };
  // ---------- 대사마다 어울리는 표정·몸짓·효과 ----------
  // 말하는 내용(낱말)을 보고 감정을 고른다. 위에서부터 먼저 맞는 것.
  const EMO_RULES = [
    ['sleepy', /졸려|졸리|졸아|꾸벅|쿨쿨|꿈을 꾸|하암|잘 자|Zzz|새근|음냐|자고 싶|낮잠|꿈나라|눈꺼풀|눈이 자꾸 감/],
    ['hungry', /배고|꼬르륵|출출|먹고 싶|배가 고|뭐 먹을/],
    ['dirty', /찝찝|씻고 싶|씻겨|꼬질|더러|먼지가 묻/],
    ['scared', /무서|천둥|깜짝|으악|덜덜|번쩍/],
    ['cheer', /괜찮아|힘내|다음엔 (우리|꼭|맞|같이)|할 수 있|정답은|천천히|같이 해 보/],
    ['excited', /안 아파|덕분|꺄아|행복|반가/],
    ['sad', /슬퍼|속상|미안|흑|흐엉|으앙|훌쩍|아파|외로|시무룩|못 했|틀렸|싫어|그만|별로|우웩|저리 가|젖었/],
    ['yum', /맛있|냠|쩝|오물|달콤|꿀꺽|맛이|고소|새콤|배부르|냄새 좋|냄새가 (나|벌써)|킁킁/],
    ['sing', /♪|♫|노래|흥얼|랄라|룰루|피아노/],
    ['love', /사랑|고마워|좋아해|소중|제일 친한|단짝|♥|보고 싶었|기다렸/],
    ['proud', /정답!|맞았|맞혔|잘했|해냈|성공|완성|연속|다 모았|또 하나/],
    ['excited', /우와|와아|야호|신나|최고|대단|멋져|좋아!|짱|깡총|폴짝|두근|재밌/],
    ['wonder', /별|달님|무지개|하늘|구름|반짝|예쁘|노을|오로라|신기/],
    ['curious', /\?|궁금|뭐지|어디|무슨|할까|일까/]
  ];
  // 대사가 몸짓을 말하면(데굴데굴, 빙글, 바들바들 …) 그 몸짓을 꼭 한다
  const ACT_RULES = [
    [/데굴|굴러|굴렀|뒹굴/, { cls: 'act-roll' }], [/빙글|빙그르|한 바퀴/, { cls: 'act-spin' }], [/춤/, { cls: 'act-dance', fx: 'note' }],
    [/바들|오들|덜덜|떨어요/, { cls: 'act-shiver', fx: 'cold' }], [/땀을|뜨끈뜨끈|너무 더운/, { cls: 'act-droop', fx: 'sweat' }],
    [/움찔|깜짝|기우뚱/, { cls: 'act-startle' }], [/두리번|빼꼼|누구지/, { cls: 'act-look', fx: 'q' }], [/등을 돌/, { cls: 'act-turn' }],
    [/발.{0,3}동동|발로|꼼지락/, { cls: 'act-stomp' }], [/둥실|날아갈/, { cls: 'act-float' }], [/꼬옥|토닥/, { cls: 'act-hug', fx: 'heart' }],
    [/킁킁/, { cls: 'act-sniff' }], [/꾸벅|새근|꿈을|쿨쿨/, { cls: 'act-yawn', fx: 'zz' }], [/♪|노래/, { cls: 'act-sway', fx: 'note' }],
    [/따뜻|따끈|포근/, { cls: 'act-hug', fx: 'warm' }], [/시원/, { cls: 'act-sway', fx: 'breeze' }],
    [/반짝|빛나|별빛/, { cls: 'act-nod', fx: 'shine' }], [/뛰었|깡총|콩콩|폴짝|퐁퐁|통통|콩!/, { cls: 'act-boing' }],
    [/갸우뚱|갸웃/, { cls: 'act-tilt', fx: 'q' }], [/흔들|꿈틀/, { cls: 'act-wobble' }], [/쏙/, { cls: 'act-hug' }]
  ];
  const actOf = (html) => { const t = String(html).replace(/<[^>]+>/g, ''); const r = ACT_RULES.find(([re]) => re.test(t)); return r ? r[1] : null; };
  const emoOf = (html) => { const t = String(html).replace(/<[^>]+>/g, ''); const r = EMO_RULES.find(([, re]) => re.test(t)); return r ? r[0] : 'talk'; };
  const EMO = {
    // 거절
    dizzy: { mood: 'dizzy', cls: 'act-dizzy', fx: 'orbit' }, full: { mood: 'full', cls: 'act-belly', fx: 'puff' },
    clean: { mood: 'smug', cls: 'act-nono', fx: 'shine' }, awake: { mood: 'wide', cls: 'act-boing', fx: 'bang' },
    later: { mood: 'smug', cls: 'act-sway', fx: 'heart' }, blue: { mood: 'sad', cls: 'act-droop', fx: 'cloud' },
    tickle: { mood: 'tickle', cls: 'act-squirm', fx: 'tick' }, upset: { mood: 'pout', cls: 'act-turn', fx: 'fume' },
    // 여러 대사
    sleepy: { mood: 'sleepy', cls: 'act-yawn', fx: 'zz' }, hungry: { mood: 'sad', cls: 'act-belly', fx: 'growl' },
    dirty: { mood: 'sad', cls: 'act-squirm', fx: 'stink' }, scared: { mood: 'wide', cls: 'act-shiver', fx: 'sweat' },
    cheer: { mood: 'happy', cls: 'act-nod', fx: 'shine' }, sad: { mood: 'sad', cls: 'act-droop', fx: 'cloud' },
    yum: { mood: 'chew', cls: 'act-munch', fx: 'heart' }, sing: { mood: 'happy', cls: 'act-sway', fx: 'note' },
    love: { mood: 'happy', cls: 'act-sway', fx: 'heart' }, proud: { mood: 'smug', cls: 'act-boing', fx: 'star' },
    excited: { mood: 'happy', cls: 'act-boing', fx: 'shine' }, wonder: { mood: 'wide', cls: 'act-lookup', fx: 'shine' },
    curious: { mood: null, cls: 'act-tilt', fx: 'q' }, talk: { mood: null, cls: 'act-nod', fx: null }
  };
  const ACT_CLS = [...new Set(Object.values(EMO).map(x => x.cls).concat(['act-roll', 'act-spin', 'act-dance', 'act-startle', 'act-look', 'act-stomp', 'act-float', 'act-hug', 'act-sniff', 'act-wobble']))];
  // 화면마다 친구 그림이 다르다: 방, 나들이(요리·산책·바느질), 돌보기, 책 읽기, 옷장, 수수께끼
  const emoLock = {};
  const nbDraw = (id) => (m) => { const e = $(id); if (e && e.dataset.id) e.innerHTML = nbArt(e.dataset.id, m); };
  const EMO_CTX = {
    home: () => ({ el: $('pet'), draw: (m) => drawPet(m), ok: () => !sleeping && !sulking && !toyOn }),
    out: () => ({ el: $('opet'), draw: (m) => drawOutPet(m || 'idle'), ok: () => true }),
    act: () => ({ el: $('act-pet'), draw: (m) => actPet(m || 'idle'), ok: () => S.stage >= 3 }),
    read: () => ({ el: $('read-pet'), draw: (m) => { $('read-pet').innerHTML = Art.draw(S.kind, S.stage, m || 'happy', showAcc()); }, ok: () => S.stage >= 3 }),
    wd: () => ({ el: $('wd-pet'), draw: (m) => wdPet(m || 'idle'), ok: () => S.stage >= 3 }),
    // 이웃: 표정·몸짓·효과 (그림 위 data-id 로 누구인지 안다)
    nbw: () => ({ el: $('nbw'), draw: nbDraw('nbw'), ok: () => $('nbw').style.display !== 'none' }),
    nbart: () => ({ el: $('nb-art'), draw: nbDraw('nb-art'), ok: () => true }),
    visitor: () => ({ el: $('visitor'), draw: nbDraw('visitor'), ok: () => $('visitor').style.display !== 'none' }),
    riddle: () => ({ el: $('riddle-pet'), draw: (m) => { $('riddle-pet').innerHTML = Art.draw(S.kind, S.stage, m || 'happy', showAcc()); }, ok: () => S.stage >= 3 })
  };
  // F: EMO 항목. soft=true면 다른 동작이 방금 정한 표정·몸짓은 두고 둘레 효과만 낸다
  function emote(where, F, soft, force) {
    const C = EMO_CTX[where] && EMO_CTX[where](); if (!C || !C.el || !C.ok()) return;
    const el = C.el; if (!el.getBoundingClientRect().width) return;
    const egg = S.stage <= 2 && !['nbw', 'nbart', 'visitor'].includes(where)
    const eggFace = egg && S.stage === 2 && ['sleepy', 'happy', 'pout'].includes(F.mood); // 금 간 알은 눈이 보여서 졸림·웃음·삐침 눈을 그린다
    if (!soft || force) {
      clearTimeout(el._emoT);
      if (egg && S.stage === 2 && !soft) C.draw(eggFace ? F.mood : undefined); else if (F.mood && !soft && !egg) C.draw(F.mood);
      el.classList.remove(...ACT_CLS, 'hop', 'shake', 'squish', 'wobble', 'talk'); void el.offsetWidth; el.classList.add(F.cls);
      el._emoT = setTimeout(() => { el.classList.remove(F.cls); if (!soft && (egg ? S.stage === 2 : F.mood)) C.draw(); }, 2400);
    }
    if (F.fx) petFx(F.fx, el);
  }
  // 대사를 띄울 때 부른다: 방금 다른 동작(react 등)이 있었으면 효과만
  function emoteText(where, html) {
    const k = emoOf(html), A = actOf(html), F = A ? Object.assign({}, EMO[k], A, { fx: A.fx || EMO[k].fx }) : EMO[k];
    const soft = Date.now() - (emoLock[where] || 0) < 500;
    if (soft && k === 'talk' && !A) return;
    emote(where, F, soft, !!A);
  }
  function petNo(kind) { emoLock.home = 0; emote('home', EMO[kind] || EMO.upset); emoLock.home = Date.now(); }
  // 친구 머리 둘레에 떠오르는 것 (그 친구 그림이 들어 있는 상자 기준)
  function petFx(kind, el) {
    if (S.lowfx && kind !== 'zz') return;
    el = el || $('pet');
    const host = el.offsetParent || $('room'), r = host.getBoundingClientRect(), pr = el.getBoundingClientRect();
    const cx = pr.left - r.left + pr.width / 2, top = pr.top - r.top + pr.height * .18, w = pr.width;
    if (kind === 'orbit') {
      const o = document.createElement('div'); o.className = 'petorbit'; o.innerHTML = '<i>★</i><i>✦</i><i>★</i>';
      Object.assign(o.style, { left: cx + 'px', top: top + 'px', width: w * .55 + 'px', height: w * .2 + 'px' }); host.appendChild(o); setTimeout(() => o.remove(), 2400); return;
    }
    const CH = { zz: ['z', 'Z', 'z'], puff: ['통', '통'], shine: ['✦', '✧', '✦', '✧'], bang: ['!', '!'], heart: ['♥', '♥'], cloud: ['☁'], tick: ['~', '~', '~'], fume: ['#'],
      growl: ['꼬르륵'], stink: ['~', '~'], sweat: ['', ''], note: ['♪', '♫', '♪'], star: ['★', '✦'], q: ['?'], cold: ['*', '*', '*'], warm: ['♥', '~', '♥'], breeze: ['~', '~', '~'] }[kind] || [];
    CH.forEach((ch, i) => {
      const e = document.createElement('span'); e.className = 'petfx pf-' + kind; e.textContent = ch;
      const side = (i % 2 ? 1 : -1);
      const dx = kind === 'tick' || kind === 'stink' || kind === 'cold' || kind === 'breeze' ? side * .42 * w : kind === 'shine' ? (i - 1.5) * w * .26 : kind === 'puff' || kind === 'sweat' ? side * .34 * w : kind === 'growl' ? 0 : (i - (CH.length - 1) / 2) * w * .16 + w * .2;
      const dy = kind === 'puff' || kind === 'growl' ? pr.height * .45 : kind === 'shine' ? pr.height * (.1 + (i % 2) * .25) : kind === 'tick' || kind === 'stink' || kind === 'cold' || kind === 'breeze' ? pr.height * (.2 + i * .12) : kind === 'sweat' ? pr.height * .08 : 0;
      Object.assign(e.style, { left: (cx + dx) + 'px', top: (top + dy) + 'px', animationDelay: (i * .25) + 's' });
      host.appendChild(e); setTimeout(() => e.remove(), 2600 + i * 250);
    });
  }
  function refuse(key, text, kind) {
    const now = Date.now(), r = S.refuse && S.refuse.key === key && now - S.refuse.t < 90000 ? S.refuse : { key, n: 0 };
    r.n++; r.t = now; S.refuse = r;
    if (r.n >= 3) {
      const talk = level() === 'talk';
      speak('home', talk ? pick(['싫다고 했잖아… 자꾸 그러면 속상해.', '내 말 안 들어 주는 거야? 흥.', '아까 말했는데… 나 지금은 정말 싫어.']) : '(시무룩… 고개를 홱 돌려요)', { silent: !talk });
      petNo('upset'); addNeed('mood', -4);
      if (S.stage >= 3 && dayCap('scold', 5)) { const down = loseFriend(2); toast(`싫다는 걸 자꾸 권해서 속상해해요.${down ? ' <b>우정이 조금 줄었어요</b>' : ''}`); }
    } else { speak('home', text, { silent: level() !== 'talk' }); petNo(kind || 'upset'); if (r.n === 2) setTimeout(() => toast('친구가 싫다고 해요. 자꾸 권하면 <b>속상해할 수 있어요</b>'), 900); }
    renderNeeds(); save();
  }
  // 책 읽기: 졸리거나, 기분이 너무 안 좋거나, 방금 많이 읽었으면 싫어한다
  function readNo() {
    if (S.stage <= 2) return null;
    const N = S.needs, talk = level() === 'talk', now = Date.now();
    if (N.energy < 20) return ['sleepy', talk ? '졸려서 글씨가 가물가물해… 먼저 재워 줘.' : '(하암… 눈이 감겨요)'];
    if (N.mood < 25) return ['blue', talk ? '지금은 책 읽을 기분이 아니야…' : '(시무룩)'];
    const recent = (S.readT || []).filter(t => now - t < 40 * 60000);
    if (recent.length >= 3) return ['dizzy', talk ? '책을 너무 많이 읽었더니 눈이 뱅글뱅글~ 조금 이따 읽자.' : '(눈이 뱅글뱅글)'];
    return null;
  }
  // ---------- 알 돌보기: 담요·부채·노래 (방에서 바로) ----------
  function eggCare(id) {
    const t = S.temp == null ? 50 : S.temp, now = Date.now(), wk = $('walker');
    if (id === 'warm' || id === 'cool') {
      const ev = S.tempEv, need = ev === 'cold' ? 'warm' : ev === 'hot' ? 'cool' : null;
      if (!ev) { if (wished('care', 'pet')) { rubHint(); return; } speak('home', id === 'warm' ? '(알이 지금 딱 알맞게 따뜻해요. 바들바들 떨면 담요를 덮어 줘요)' : '(알이 지금 딱 알맞게 시원해요. 땀을 뻘뻘 흘리면 부채질해 줘요)', { silent: true, noEmo: true }); return; }
      if (id !== need) { speak('home', ev === 'cold' ? '(어? 알이 더 추워하는 것 같아요. 바들바들… 담요가 필요해요)' : '(어? 알이 더 더워하는 것 같아요. 뻘뻘… 시원한 바람이 필요해요)', { silent: true }); return; }
    }
    if (id === 'sing' && S.singT && now - S.singT < 5 * 60000 && !wished('care', id)) return refuse('egg-sing', '(알이 아까 들은 노래에 아직 살랑살랑 흔들리고 있어요 ♪ 조금 이따 또 불러 줘요)', 'later');
    if (eggBusy) return; if (id === 'warm') return blanketPlay(); if (id === 'cool') return fanPlay(); if (id === 'sing') return singPlay();
  }
  // ---------- 알 온도: 가끔 찬 바람이나 햇볕 때문에 춥거나 더워진다 ----------
  const TEMP_EV = {
    cold: ['(창문 틈으로 찬 바람이 솔솔… 알이 바들바들 떨어요)', '(방이 으슬으슬해졌어요. 알이 오들오들 떨어요)', '(쌀쌀한 바람이 불어와요. 알이 바들바들…)'],
    hot: ['(방이 후끈해졌어요. 알이 땀을 뻘뻘…)', '(난로 바람이 너무 뜨거워요. 알이 땀을 뻘뻘 흘려요)'],
    hotDay: ['(햇볕이 쨍쨍 들어와요. 알이 땀을 뻘뻘 흘려요)'], coldNight: ['(밤바람이 쌀쌀해요. 알이 오들오들 떨어요)']
  };
  function tempLook() {
    const wk = $('walker'); wk.classList.toggle('egg-cold', S.stage <= 2 && S.tempEv === 'cold'); wk.classList.toggle('egg-hot', S.stage <= 2 && S.tempEv === 'hot');
    clearInterval(tempLook.iv);
    if (S.stage <= 2 && S.tempEv) tempLook.iv = setInterval(() => { if ($('scr-home').classList.contains('on') && S.tempEv && !document.querySelector('.overlay.on')) petFx(S.tempEv === 'cold' ? 'cold' : 'sweat', $('pet')); else if (!S.tempEv) clearInterval(tempLook.iv); }, 3800);
  }
  function tempEvent(force) {
    if (S.stage > 2 || S.tempEv || eggBusy || (!force && !inCare()) || !$('scr-home').classList.contains('on') || document.querySelector('.overlay.on')) return false;
    const now = Date.now();
    if (!force && (now - (S.tempEvT || 0) < 6 * 60000 || !dayCap('tempev', 5))) return false;
    const env = eggEnv(), cold = Math.random() < (env < 50 ? .75 : env > 50 ? .25 : .5);
    S.tempEv = cold ? 'cold' : 'hot'; S.tempEvT = now; S.temp = cold ? 16 : 84; save();
    renderNeeds(); renderCare(); tempLook(); Snd.pop && Snd.pop();
    speak('home', pick(TEMP_EV[S.tempEv].concat(cold ? (isNight() ? TEMP_EV.coldNight : []) : (isNight() || S.weather !== 'sun' ? [] : TEMP_EV.hotDay))), { silent: true });
    setTimeout(() => toast(cold ? '알이 추워해요! <b>담요 덮기</b>로 따뜻하게 해 줘요' : '알이 더워해요! <b>부채질</b>로 시원하게 해 줘요'), 1200);
    return true;
  }
  // 알 돌보기를 끝까지 해냈을 때
  function eggDone(id, lv = 1) {
    const t = S.temp == null ? 50 : S.temp;
    if (id === 'warm' || id === 'cool') {
      const fixed = S.tempEv === (id === 'warm' ? 'cold' : 'hot'); S.temp = 50; S.tempEv = null; tempLook();
      if (fixed) { S.xp += 2; S.candy += 2; setTimeout(() => toast('알이 다시 편안해졌어요! <b>자라기 +2 · 별사탕 +2</b>'), 700); }
      if (id === 'warm') { Snd.heart(); speak('home', pick(['(포근한 담요를 덮어 줬어요. 알이 이제 안 떨어요)', '(담요 속에서 알이 따끈따끈, 편안해졌어요)']), { silent: true }); }
      else { Snd.pop(); speak('home', pick(['(살랑살랑 부채질… 알의 땀이 쏙 들어갔어요)', '(시원한 바람에 알이 살랑 흔들려요. 이제 시원해요)']), { silent: true }); }
    }
    if (id === 'sing') { S.singT = Date.now(); addNeed('mood', lv >= 2 ? 14 : 7); if (lv >= 2 && dayCap('egg-sing', 3)) addFriend(2);
      speak('home', lv >= 2 ? pick(['(♪ 노래에 맞춰 알이 신나게 흔들흔들 춤을 춰요!)', '(알 속에서 콩콩, 박자에 맞춰 대답해요!)']) : '(알이 노래를 듣고 살랑 흔들려요)', { silent: true }); }
    S.eggCare = (S.eggCare || 0) + 1; S.log.push({ e: 'care', id }); fulfill('care', id);
    nestGrow(); save(); renderNeeds(); renderWishes(); renderCare();
    if (canGrow()) setTimeout(() => levelUp(), 1800);
  }
  let eggBusy = false;
  const roomPt = (e) => { const r = $('room').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const eggBox = () => { const r = $('room').getBoundingClientRect(), p = $('pet').getBoundingClientRect(); return { x: p.left - r.left + p.width / 2, y: p.top - r.top + p.height * .55, w: p.width, h: p.height }; };
  function eggHint(t) { const h = document.createElement('div'); h.className = 'egghint'; h.textContent = t; $('room').appendChild(h); return h; }
  // 담요 덮기: 방 한쪽의 담요를 손가락으로 끌어다 알 위에 놓는다
  function blanketPlay() {
    eggBusy = true; poked(); const room = $('room'), E = eggBox();
    const bl = document.createElement('div'); bl.className = 'dragprop blanket'; bl.innerHTML = blanketH();
    const w = E.w * .9; Object.assign(bl.style, { width: w + 'px', height: w + 'px', left: Math.max(8, E.x - E.w * 1.7) + 'px', top: (E.y - w * .55) + 'px' });
    room.appendChild(bl); const hint = eggHint('담요를 끌어다 알 위에 덮어 주세요');
    let drag = null;
    const end = (ok) => { hint.remove(); bl.remove(); eggBusy = false; if (ok) { const wk = $('walker'), prop = document.createElement('div'); prop.className = 'eggprop warm'; prop.innerHTML = blanketH(); wk.querySelectorAll('.eggprop').forEach(e => e.remove()); wk.appendChild(prop); setTimeout(() => prop.remove(), 4200); eggDone('warm'); } };
    bl.addEventListener('pointerdown', (e) => { const [x, y] = roomPt(e); drag = { dx: x - bl.offsetLeft, dy: y - bl.offsetTop }; bl.classList.add('held'); try { bl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    bl.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = roomPt(e); bl.style.left = (x - drag.dx) + 'px'; bl.style.top = (y - drag.dy) + 'px'; });
    const up = () => { if (!drag) return; drag = null; bl.classList.remove('held'); const E2 = eggBox(), cx = bl.offsetLeft + bl.offsetWidth / 2, cy = bl.offsetTop + bl.offsetHeight / 2;
      if (Math.abs(cx - E2.x) < E2.w * .45 && Math.abs(cy - E2.y) < E2.h * .55) end(true); else { Snd.tap(); hint.textContent = '조금 더 알 쪽으로! 알 위에 놓아 주세요'; } };
    bl.addEventListener('pointerup', up); bl.addEventListener('pointercancel', up);
    setTimeout(() => { if (bl.isConnected) end(false); }, 25000);
  }
  // 부채질: 부채를 손가락으로 잡고 좌우로 살랑살랑 흔든다
  function fanPlay() {
    eggBusy = true; poked(); const room = $('room'), E = eggBox();
    const fan = document.createElement('div'); fan.className = 'dragprop fan'; fan.innerHTML = fanH();
    const w = E.w * .8; Object.assign(fan.style, { width: w + 'px', height: w + 'px', left: (E.x + E.w * .25) + 'px', top: (E.y - w * .8) + 'px' });
    room.appendChild(fan); const hint = eggHint('부채를 잡고 좌우로 살랑살랑 흔들어 주세요');
    const bar = document.createElement('div'); bar.className = 'eggmeter'; bar.innerHTML = '<i></i>'; room.appendChild(bar);
    Object.assign(bar.style, { left: (E.x - E.w * .4) + 'px', top: (E.y + E.h * .55) + 'px', width: E.w * .8 + 'px' });
    let drag = null, lx = 0, dir = 0, swings = 0, lastWind = 0; const NEED = 8;
    const end = (ok) => { hint.remove(); fan.remove(); bar.remove(); eggBusy = false; if (ok) eggDone('cool'); };
    fan.addEventListener('pointerdown', (e) => { const [x] = roomPt(e); drag = { dx: x - fan.offsetLeft }; lx = x; fan.classList.add('held'); try { fan.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    fan.addEventListener('pointermove', (e) => {
      if (!drag) return; const [x] = roomPt(e); fan.style.left = (x - drag.dx) + 'px';
      const d = x - lx; if (Math.abs(d) < 14) return; const nd = Math.sign(d); lx = x;
      fan.style.transform = `rotate(${nd * 14}deg)`;
      if (nd !== dir) { dir = nd; swings++; bar.firstChild.style.width = Math.min(100, swings / NEED * 100) + '%';
        const now = Date.now(); if (now - lastWind > 250) { lastWind = now; petFx('breeze', $('pet')); Snd.tap(); const p = $('pet'); p.classList.remove('act-sway'); void p.offsetWidth; p.classList.add('act-sway'); }
        if (swings >= NEED) end(true); }
    });
    const up = () => { drag = null; fan.classList.remove('held'); fan.style.transform = ''; };
    fan.addEventListener('pointerup', up); fan.addEventListener('pointercancel', up);
    setTimeout(() => { if (fan.isConnected) end(false); }, 25000);
  }
  // 노래 불러 주기: 음표가 줄을 따라 알 쪽으로 오면, 하트 고리에 닿을 때 박자 맞춰 톡!
  const SONGS = [
    { name: '반짝반짝 작은 별', n: [[523, 1], [523, 1], [784, 1], [784, 1], [880, 1], [880, 1], [784, 2]] },
    { name: '나비야', n: [[784, 1], [659, 1], [659, 2], [698, 1], [587, 1], [587, 2], [523, 1], [587, 1], [659, 1], [698, 1], [784, 1], [784, 1], [784, 2]] },
    { name: '산토끼', n: [[784, 1], [659, 1], [659, 1], [784, 1], [659, 1], [523, 1], [587, 1], [659, 1], [587, 1], [523, 2]] }
  ];
  function singPlay() {
    eggBusy = true; poked(); const room = $('room'), E = eggBox(), song = pick(SONGS), BEAT = 520, TRAVEL = 1900;
    const lane = document.createElement('div'); lane.className = 'singlane'; room.appendChild(lane);
    const tx = E.x + E.w * .62, ty = E.y - E.h * .05, laneW = room.getBoundingClientRect().width - tx;
    Object.assign(lane.style, { left: tx + 'px', top: ty + 'px', width: Math.max(80, laneW - 10) + 'px' });
    const ring = document.createElement('button'); ring.className = 'singring'; ring.setAttribute('aria-label', '박자 맞추기'); ring.innerHTML = '<span>♥</span>';
    Object.assign(ring.style, { left: tx + 'px', top: ty + 'px' }); room.appendChild(ring);
    const hint = eggHint(`🎵 ${song.name} · 음표가 하트에 닿을 때 하트를 톡!`);
    const notes = []; let t = 900, hits = 0, done = 0;
    song.n.forEach(([f, len]) => { notes.push({ f, at: t, hit: false }); t += BEAT * len; });
    const t0 = performance.now(); let raf = 0;
    notes.forEach(nt => { const el = document.createElement('i'); el.className = 'singnote'; el.textContent = '♪'; room.appendChild(el); nt.el = el; });
    const judge = (txt, cls) => { const j = document.createElement('b'); j.className = 'singjudge ' + cls; j.textContent = txt; Object.assign(j.style, { left: tx + 'px', top: (ty - 40) + 'px' }); room.appendChild(j); setTimeout(() => j.remove(), 700); };
    const step = () => {
      const now = performance.now() - t0;
      notes.forEach(nt => {
        if (nt.gone) return; const k = (nt.at - now) / TRAVEL;
        nt.el.style.left = (tx + Math.max(-.08, k) * Math.max(80, laneW - 30)) + 'px'; nt.el.style.top = (ty - 14) + 'px'; nt.el.style.opacity = k > 1 ? 0 : 1;
        if (!nt.hit && now - nt.at > 230) { nt.gone = true; nt.el.classList.add('miss'); setTimeout(() => nt.el.remove(), 300); judge('앗', 'miss'); Snd.note(nt.f, false); done++; }
      });
      if (done >= notes.length) return finish(); raf = requestAnimationFrame(step);
    };
    const tap = (e) => {
      e && e.preventDefault(); const now = performance.now() - t0;
      const nt = notes.filter(n => !n.gone && !n.hit).sort((a, b) => Math.abs(a.at - now) - Math.abs(b.at - now))[0];
      ring.classList.remove('pulse'); void ring.offsetWidth; ring.classList.add('pulse');
      if (!nt) return; const d = Math.abs(nt.at - now);
      if (d <= 230) { nt.hit = true; nt.gone = true; hits++; done++; Snd.note(nt.f, true); nt.el.classList.add('hit'); setTimeout(() => nt.el.remove(), 300); judge(d <= 110 ? '딱!' : '좋아', d <= 110 ? 'great' : 'good');
        const p = $('pet'); p.classList.remove('act-wobble'); void p.offsetWidth; p.classList.add('act-wobble'); petFx('note', p); }
      else if (d < 600) { Snd.tap(); }
    };
    ring.addEventListener('pointerdown', tap);
    const finish = () => {
      cancelAnimationFrame(raf); ring.remove(); lane.remove(); hint.remove(); notes.forEach(n => n.el && n.el.remove()); eggBusy = false;
      const r = hits / notes.length;
      if (r >= .7) { Snd.combo(); eggDone('sing', 2); }
      else if (r >= .4) eggDone('sing', 1);
      else { speak('home', '(알이 갸우뚱… 박자가 조금 어려웠나 봐요. 다시 불러 줄래요?)', { silent: true }); }
      toast(`${song.name} · 박자 <b>${hits} / ${notes.length}</b>`);
    };
    raf = requestAnimationFrame(step);
  }
  // 둥지: 알을 돌볼수록 포근해진다 (짚 둥지 → 깃털 둥지 → 구름 요람)
  function nestGrow() {
    const lv = S.eggCare >= 10 ? 2 : S.eggCare >= 4 ? 1 : 0;
    if (lv <= (S.nest || 0)) return; S.nest = lv; drawNest();
    setTimeout(() => { Snd.combo(); sparks($('room'), 14); toast(lv === 1 ? '알을 잘 돌봐 줘서 둥지에 <b>폭신한 깃털 이불</b>을 깔았어요!' : '둥지가 <b>구름 요람</b>으로 바뀌었어요! 이제 알이 더 포근해요'); }, 900);
  }
  function drawNest() {
    const wk = $('walker'); wk.querySelectorAll('.nest').forEach(e => e.remove());
    if (S.stage > 2) return;
    const lv = S.nest || 0;
    wk.insertAdjacentHTML('afterbegin', `<div class="nest nest-b n${lv}${pxp() ? ' px' : ''}">${nestB(lv)}</div>` + (lv === 2 ? `<div class="nest nest-c${pxp() ? ' px' : ''}">${canopyH()}</div>` : ''));
    if (!pxp()) wk.insertAdjacentHTML('beforeend', `<div class="nest nest-f n${lv}">${nestF(lv)}</div>`);
  }
  const NEST_BACK = [
    `<svg viewBox="0 0 200 90"><ellipse cx="100" cy="52" rx="84" ry="24" fill="#B98A57"/><ellipse cx="100" cy="50" rx="72" ry="17" fill="#8C6440"/>${[...Array(9)].map((_, i) => `<path d="M${30 + i * 17} ${40 + (i % 2) * 4} q8 -6 16 0" stroke="#D9AE7A" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}</svg>`,
    `<svg viewBox="0 0 200 90"><ellipse cx="100" cy="52" rx="84" ry="24" fill="#B98A57"/><ellipse cx="100" cy="50" rx="72" ry="17" fill="#FFE6EF"/><path d="M40 48 q60 -14 120 0" stroke="#F7A0C1" stroke-width="3" fill="none" stroke-dasharray="6 6"/>${[[38, 40, -30], [160, 40, 30], [70, 36, -12]].map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 c-4 -10 2 -20 0 -24 c4 6 8 14 0 24z" fill="#fff" stroke="#E8D9EC" stroke-width="1.2"/>`).join('')}</svg>`,
    `<svg viewBox="0 0 200 90"><ellipse cx="100" cy="54" rx="80" ry="20" fill="#C9B8FF"/><ellipse cx="100" cy="52" rx="68" ry="14" fill="#FFF6FA"/></svg>`
  ];
  // 구름 요람의 지붕과 별·달 모빌
  const NEST_CANOPY = `<svg viewBox="0 0 200 150"><path d="M18 150 Q14 24 100 14 Q186 24 182 150" fill="none" stroke="#C9B8FF" stroke-width="10" stroke-linecap="round"/><path d="M18 150 Q14 24 100 14 Q186 24 182 150" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M28 120 Q30 40 100 26 Q60 50 50 120Z" fill="#EEE8FF" opacity=".85"/><path d="M172 120 Q170 40 100 26 Q140 50 150 120Z" fill="#EEE8FF" opacity=".85"/><g class="mob"><path d="M100 14 v18 M70 32 h60 M70 32 v12 M100 32 v20 M130 32 v12" stroke="#B39AF0" stroke-width="1.6"/><path d="M70 44 l2 4.4 4.8.6 -3.5 3.3 .9 4.7 -4.2 -2.3 -4.2 2.3 .9 -4.7 -3.5 -3.3 4.8 -.6z" fill="#FFD36E" stroke="#E8A93C" stroke-width="1"/><path d="M100 52 a6 6 0 1 0 4.5 -9 a4.8 4.8 0 1 1 -4.5 9z" fill="#FFE08A" stroke="#E8A93C" stroke-width="1"/><circle cx="130" cy="49" r="5" fill="#FFC7D9" stroke="#E5679A" stroke-width="1"/></g></svg>`;
  const NEST_FRONT = [
    `<svg viewBox="0 0 200 90"><path d="M16 50 Q100 70 184 50 Q176 86 100 88 Q24 86 16 50Z" fill="#C99A64" stroke="#8C6440" stroke-width="2.4"/>${[...Array(8)].map((_, i) => `<path d="M${30 + i * 19} ${60 + (i % 2) * 6} q9 7 18 0" stroke="#E8C08C" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('')}<path d="M24 56 q10 -4 14 4 M170 56 q-8 -6 -14 2" stroke="#8C6440" stroke-width="2" fill="none"/></svg>`,
    `<svg viewBox="0 0 200 90"><path d="M16 50 Q100 70 184 50 Q176 86 100 88 Q24 86 16 50Z" fill="#C99A64" stroke="#8C6440" stroke-width="2.4"/><path d="M22 52 Q100 72 178 52 Q172 62 100 66 Q28 62 22 52Z" fill="#FFC7D9" stroke="#E5679A" stroke-width="1.6"/>${[...Array(6)].map((_, i) => `<circle cx="${38 + i * 25}" cy="${60 + (i % 2) * 2}" r="2" fill="#fff"/>`).join('')}${[...Array(7)].map((_, i) => `<path d="M${34 + i * 20} ${72 + (i % 2) * 4} q9 6 18 0" stroke="#E8C08C" stroke-width="2.4" fill="none" stroke-linecap="round"/>`).join('')}</svg>`,
    `<svg viewBox="0 0 200 90"><path d="M20 50 Q100 68 180 50 L172 74 Q100 90 28 74Z" fill="#F7E3C8" stroke="#C99A64" stroke-width="2.4"/><path d="M24 58 Q100 74 176 58" stroke="#FFC7D9" stroke-width="4" fill="none"/><path d="M100 64 c-5 -5 -9 -1 -5 3 l5 5 5 -5 c4 -4 0 -8 -5 -3z" fill="#F28DB2"/><path d="M14 74 Q100 104 186 74" stroke="#C99A64" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`
  ];
  const EGG_BLANKET = '<svg viewBox="0 0 160 156"><path d="M34 100 Q50 84 80 84 Q110 84 126 100 L132 138 Q80 148 28 138Z" fill="#FFC7D9" stroke="#E5679A" stroke-width="3" stroke-linejoin="round"/><path d="M38 104 Q80 88 122 104" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="7 7"/><path d="M34 100 q-8 14 -6 38 M126 100 q8 14 6 38" stroke="#E5679A" stroke-width="2" fill="none" opacity=".5"/>' + [[54, 118], [80, 112], [106, 118], [66, 130], [94, 130]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" opacity=".9"/>`).join('') + '</svg>';
  const EGG_FAN = '<svg viewBox="0 0 160 156"><g class="fanw"><path d="M120 60 L150 20 Q160 40 156 62 Z" fill="#B9E3FF" stroke="#5D8FD0" stroke-width="2.6" stroke-linejoin="round"/><path d="M120 60 L152 34 M120 60 L156 48" stroke="#5D8FD0" stroke-width="1.6"/><path d="M120 60 l-10 14" stroke="#C99A64" stroke-width="5" stroke-linecap="round"/></g><path d="M100 50 q-8 6 0 12 M92 70 q-8 6 0 12" stroke="#9CC8FF" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';
  const wished = (t, id) => S.wishes.some(w => !w.done && w.t === t && w.id === id);
  // 지금 이 돌보기가 필요 없으면 친구가 하는 말 (필요하면 null)
  function careNo(id) {
    if (S.stage <= 2) return null;
    const N = S.needs, talk = level() === 'talk', now = Date.now();
    if (wished('care', id) || (id === 'nap' && S.sick)) return null; // 아플 때는 기운이 있어도 재울 수 있다
    if (id === 'bath' && N.clean >= 70) return ['clean', talk ? pick(['아직 뽀송뽀송해! 목욕은 나중에 할래.', '나 지금 깨끗한걸? 냄새 맡아 봐!']) : '(고개를 절레절레)'];
    if (id === 'nap' && S.napT && now - S.napT < 10 * 60000 && N.energy >= 70) return ['awake', talk ? '방금 일어났는걸? 하나도 안 졸려!' : '(눈이 말똥말똥)'];
    if (id === 'nap' && N.energy >= 70) return ['awake', talk ? pick(['하나도 안 졸려! 더 놀고 싶어.', '아직 기운이 펄펄해!']) : '(눈이 말똥말똥)'];
    if (id === 'play' && S.sick) return ['blue', talk ? '콜록… 오늘은 놀기보다 쉬고 싶어.' : '(콜록콜록…)'];
    if (id === 'play' && N.energy < 25) return ['sleepy', talk ? '너무 졸려서 못 놀겠어… 먼저 재워 줘.' : '(하암…)'];
    if (id === 'pet' && S.petT && now - S.petT < 10 * 60000) return ['later', talk ? '아까 많이 쓰다듬어 줬잖아. 이따 또 해 줘!' : '(헤헤, 이따가!)'];
    return null;
  }
  // 쓰다듬기는 창을 따로 띄우지 않는다: 방에서 친구를 직접 문지르도록 손가락 모양으로 알려 준다
  function rubHint() {
    if (sleeping && S.stage >= 3) { speak('home', '(새근새근 자고 있어요. 깨어나면 쓰다듬어 줘요)', { silent: true }); return; }
    const wk = $('walker'); wk.querySelectorAll('.rubhint').forEach(e => e.remove());
    const h = document.createElement('div'); h.className = 'rubhint'; h.innerHTML = Art.icon('hand'); wk.appendChild(h); setTimeout(() => h.remove(), 2600);
    speak('home', S.stage <= 2 ? '(손가락으로 알을 살살 문질러 주세요)' : level() === 'talk' ? '여기! 손가락으로 살살 쓰다듬어 줘~' : '(손가락으로 살살 쓰다듬어 주세요)', { silent: S.stage <= 2 || level() !== 'talk' });
  }
  function doCare(id) {
    if (id === 'pet') return rubHint();
    if (id === 'brush') { if (sleeping) wakeFuss('care'); return brushPlay(); }
    if (id === 'sick') return sickCare();
    if (S.stage <= 2) return eggCare(id);
    if (id === 'nap' && sleeping) { speak('home', '(벌써 새근새근 자고 있어요)', { silent: true }); return; }
    if (id === 'nap' && noMed()) { speak('home', level() === 'talk' ? '콜록콜록… 아파서 잠이 안 와. 약 먹어야 잘 수 있어.' : '(콜록콜록… 뒤척뒤척)'); setTimeout(() => toast('<b>감기 돌보기</b>에서 <b>약</b>을 먼저 먹여 주세요'), 700); return; }
    if (id !== 'feed') { const no = careNo(id); if (no) { refuse('care-' + id, no[1], no[0]); if (id === 'nap') setTimeout(() => toast(`기운(달 막대)이 <b>${Math.round(S.needs.energy)}</b>이에요. <b>70보다 적을 때</b> 재울 수 있어요`), 700); return; } }
    if (id === 'feed') {
      fqSweep(); let own = Object.keys(S.foods).filter(k => S.foods[k] > 0);
      if (own.length && S.stage >= 3 && S.needs.full >= 85) {
        own = own.filter(k => wished('food', k));
        if (!own.length) { refuse('feed', level() === 'talk' ? pick(['배불러… 이따 먹을래.', '배가 빵빵해! 조금 있다가 먹을게.']) : '(배를 통통)', 'full'); return; }
        toast('배부르지만 <b>먹고 싶다던 간식</b>은 먹을 수 있어요');
      }
      if (!own.length && S.trash) { openFridge([]); return; }
      if (!own.length) { speak('home', level() === 'talk' ? line('noFood') : level() === 'word' ? pick(['간식 없어… 만들자!', '냉장고 텅텅! 만들러 가자!']) : babbleSay('간식이 없어. 만들러 가자!', true)); toast('냉장고가 비었어요. <b>간식 만들기</b>로 만들어요!'); return; }
      if (sleeping) wakeFuss('care');
      openFridge(own);
      return;
    }
    if (id === 'nap') return napInBed();
    if (sleeping && id !== 'nap') { if (id !== 'sick') wakeFuss('care'); sleeping = false; S.asleep = false; S.needs.energy = Math.max(S.needs.energy, 30); }
    runAct(id);
  }
  function openFridge(own) {
    const now = gnow(), opts = [];
    own.forEach(k => { const a = fq(k); [3, 2, 1].forEach(st => {
      const us = a.filter(u => fqStar(u, now) === st); if (!us.length) return; const h = Math.min(...us.map(u => fqLeft(u, now))) / 36e5;
      const warn = st === 1 ? (h < 4 ? '곧 상해요!' : `돌봄 시간으로 ${Math.ceil(h)}시간 뒤 상해요`) : h < 4 ? '곧 맛이 떨어져요' : '';
      opts.push({ id: k + '|' + st, art: Scene.food(k) + (st === 3 ? FQ_SPARK : ''), name: FOODS[k].name, small: `<span class="fq-st s${st}">${STARS(st)}</span> ${us.length}개${warn ? `<span class="fq-warn">${warn}</span>` : ''}`, badge: wishBadge('food', k) || tasteBadge('food', k) });
    }); });
    if (S.trash) opts.push({ id: 'trash', art: TRASH_ART, name: '음식물 쓰레기', small: `${S.trash}개 · 눌러서 버리기`, badge: '<span class="badge hate">못 먹어요</span>' });
    openPick('무엇을 먹여 줄까요?', own.length ? '별이 많을수록 맛있어요. 돌봄 시간이 지나면 별이 줄고, 다 줄면 상해요' : '먹을 수 있는 간식이 없어요. 상한 것은 버려요', opts, (v) => {
      if (v === 'trash') { const n = S.trash; S.trash = 0; save(); Snd.pop(); toast(`음식물 쓰레기 <b>${n}개</b>를 버렸어요`); if (S.stage >= 3) speak('home', level() === 'talk' ? pick(['으, 냄새! 깨끗하게 버렸다.', '상한 건 먹으면 배 아파. 버려서 다행이야!']) : '(코를 꼭 막아요)'); return; }
      const [k, st] = v.split('|'); feedStar = +st || 2; runAct('feed', k);
    });
  }
  function napInBed() {
    const night = isNight(), talk = level() === 'talk', now = Date.now(), up = S.roomId === 'attic';
    if (up) { S.roomId = 'main'; walkerHome(); }
    S.asleep = true; S.sleepAt = Date.now(); S.covered = false; S.napT = now; S.napEnd = night ? 0 : now + 45000;
    if (dayCap('care-nap', 2)) addFriend(3); S.log.push({ e: 'care', id: 'nap' }); fulfill('care', 'nap');
    if (S.sick) { S.sick.lv--; setTimeout(checkWell, 2800); }
    save(); syncSleep(); renderHome();
    if (up) speak('home', talk ? pick(['다락방엔 침대가 없어. 내 방 침대에서 잘래… 하암.', '내 방 침대로 내려가서 잘게. 잘 자!']) : '(하암… 내 방 침대로 내려가 잠들어요)', { silent: !talk });
    else speak('home', talk ? (night ? pick(['하암… 이제 자야겠다. 잘 자!', '침대 포근하다… 잘 자, 내일 또 놀자!']) : pick(['하암… 낮잠 잘래. 조금만 자고 일어날게!', '침대에 쏙! 잠깐만 낮잠 잘게.'])) : '(하암… 침대에 쏙 들어가 잠들어요)', { silent: !talk });
    setTimeout(() => toast('이불을 끌어다 덮어 주면 더 포근하게 자요'), 1600);
    if (!night) { clearTimeout(napInBed.t); napInBed.t = setTimeout(() => { if (S.asleep && S.napEnd && syncSleep() && $('scr-home').classList.contains('on') && !document.querySelector('.overlay.on')) { renderHome(); save(); speak('home', talk ? pick(['잘 잤다! 기운이 펄펄 나!', '낮잠 자고 나니까 개운해!']) : '(기지개를 쭉 켜고 일어났어요)'); } }, 45500); }
  }
  function wishBadge(t, id) { return S.wishes.some(w => !w.done && w.t === t && w.id === id) ? '<span class="badge wishb">바람</span>' : ''; }
  function tasteBadge(t, id) { const k = S.known[t][id]; return k === 'love' ? '<span class="badge love">좋아해</span>' : k === 'hate' ? '<span class="badge hate">별로래</span>' : ''; }

  let actClean = [], actGot = 0;
  function actSay(t) { const b = $('act-bubble'); b.querySelector('span').innerHTML = t; b.style.display = 'flex'; emoteText('act', t); }
  function actPet(mood) { if (mood && mood !== 'idle') emoLock.act = Date.now(); setPetHTML($('act-pet'), Art.draw(S.kind, S.stage, mood, showAcc())); }
  function runAct(id, foodId) {
    const room = $('act-room'), field = $('act-field'), bottom = $('act-bottom');
    room.classList.remove('dark'); bottom.innerHTML = ''; $('act-bubble').style.display = 'none';
    field.querySelectorAll('.bub,.zz,.spark,.float-heart').forEach(e => e.remove());
    const meter = $('act-meter'); meter.style.display = 'none'; meter.firstElementChild.style.width = '0';
    actPet('idle');
    $('act-title').textContent = id === 'feed' ? `${FOODS[foodId].name} 먹이기` : id === 'balloon' ? '풍선 달기' : id === 'pet' && S.stage <= 2 ? '알 데우기' : careName(id);
    overlay('ov-act', true); requestAnimationFrame(() => actScene(id));
    let done = false;
    const finish = () => {
      if (done) return; done = true; actClean.forEach(f => f()); actClean = []; room.classList.remove('dark');
      let ln = '', mood = 'happy';
      if (id === 'feed') {
        const ts = TASTE[S.kind].food[foodId]; S.known.food[foodId] = ts;
        const fs = takeFood(foodId, feedStar), mul = fs === 3 ? 1.3 : fs === 1 ? .3 : 1; feedStar = 2;
        addNeed('full', Math.round((ts === 'love' ? 45 : 35) * mul)); addNeed('mood', Math.round((ts === 'love' ? 25 : ts === 'hate' ? 0 : 12) * mul) + (fs === 3 && ts !== 'hate' ? 8 : 0));
        addFriend((ts === 'love' ? 8 : ts === 'hate' ? 1 : 4) + (fs === 3 ? 2 : 0)); if (ts === 'hate') mood = 'sad';
        ln = level() === 'talk' ? fillJo(lineFrom(TASTE_LINE[S.kind].food[ts], 'tf' + ts), '{x}', FOODS[foodId].name) : L3(ts === 'hate' ? 'yuck' : 'yum');
        if (fs === 3 && ts !== 'hate') { if (level() === 'talk') ln = pick([`이건 최고로 맛있다! 별 세 개짜리 ${FOODS[foodId].name}이야!`, '우와, 이건 최고로 맛있어! 입에서 살살 녹아!', '최고로 맛있다! 어떻게 이렇게 잘 만들었어?']); ln += '<br><small style="font-size:.8em;color:#C9578A">✦ 특별히 맛있는 간식! 배부름·기분이 더 많이 올라요</small>'; }
        if (fs === 1) { if (level() === 'talk' && ts !== 'hate') ln = pick(['냠… 조금 싱거운가? 그래도 고마워!', '음… 살짝 덜 익은 맛이야. 다음엔 더 맛있게 만들어 줘!']); else if (level() !== 'talk') ln += '<br><small style="font-size:.8em;color:#7A6283">(쩝쩝… 아직 배고픈 얼굴이에요)</small>'; ln += '<br><small style="font-size:.8em;color:#7A6283">별 하나짜리 간식이라 배가 조금만 불러요. 문제를 더 맞히면 맛있어져요!</small>'; }
        if (level() !== 'talk' && ts === 'love') ln += '<br><small style="font-size:.8em;color:#7A6283">엄청 좋아하는 것 같아요!</small>';
        if (level() !== 'talk' && ts === 'hate') ln += '<br><small style="font-size:.8em;color:#7A6283">별로 안 좋아하는 것 같아요</small>';
        S.brushDue = Date.now(); S.log.push({ e: 'feed', id: foodId, ts, st: fs }); fulfill('food', foodId, 'act'); if (foodId === 'bdcake') partyProgress('fed');
      } else if (id === 'balloon') {
        partyProgress('balloons'); addFriend(3);
        ln = level() === 'talk' ? kx('balloon') : L3('care');
      } else {
        const hadInk = id === 'bath' && S.ink; if (id === 'bath') { addNeed('clean', 100); S.ink = 0; } if (id === 'nap') { addNeed('energy', 100); if (S.sick) { S.sick.lv--; setTimeout(checkWell, 2800); } }
        if (id === 'play') { addNeed('mood', 25); addNeed('energy', -10); } if (id === 'pet') addNeed('mood', 15);
        if (dayCap('care-' + id, 2)) addFriend(3); if (id === 'pet') S.petT = Date.now(); if (id === 'nap') S.napT = Date.now(); S.log.push({ e: 'care', id }); fulfill('care', id, 'act');
        ln = level() === 'talk' ? lineFrom(LINES[S.kind].talk.act[{ bath: 'bubble', play: 'bubble', nap: 'nap', pet: 'pet' }[id]], 'act' + id) : L3('care');
        if (id === 'play' && actGot) { S.candy += actGot; ln += `<br><small style="font-size:.8em;color:#7A6283">규칙에 맞는 방울 ${actGot}개! 별사탕 +${actGot}</small>`; }
        if (id === 'bath' && level() === 'talk') ln = kx('bath');
        if (hadInk) { ln += '<br><small style="font-size:.8em;color:#7A6283">검은 얼룩이 깨끗하게 지워졌어요!</small>'; actPet('happy'); }
      }
      actPet(mood); Snd.heart(); if (mood === 'happy') sparks(field, 14);
      actSay(ln); if (level() !== 'egg') Snd.babble(2, S.kind);
      save();
      setTimeout(() => { overlay('ov-act', false); sleeping = false; if (S.needs.energy >= 30) S.asleep = false; renderHome(); react(mood, mood === 'happy' ? 'hop' : null); if (canGrow()) setTimeout(() => levelUp(), 1200); else growHint(); }, 2600);
    };
    const tm = setTimeout(finish, id === 'play' ? 60000 : 40000); actClean.push(() => clearTimeout(tm));
    ({ feed: actFeed, pet: actRub, bath: actBath, play: actMathBubble, balloon: actBalloon, nap: actNap })[id](field, bottom, finish, id, foodId);
  }
  // 돌보기 창에도 그 일을 하는 자리를 그린다 (허공에 떠 있지 않게)
  // 친구 그림에서 몸이 실제로 그려진 범위 (화면 좌표)
  function bodyRect(el) {
    const sv = el.querySelector('svg'); let L = 1e9, T = 1e9, Rr = -1e9, B = -1e9;
    if (sv) [...sv.children].forEach(c => { if (c.tagName === 'defs') return; const r = c.getBoundingClientRect(); if (!r.width) return; L = Math.min(L, r.left); T = Math.min(T, r.top); Rr = Math.max(Rr, r.right); B = Math.max(B, r.bottom); });
    if (L > Rr) { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, bottom: r.bottom }; }
    return { left: L, top: T, width: Rr - L, height: B - T, bottom: B };
  }
  function actScene(id) {
    const field = $('act-field'); field.querySelectorAll('.actprop').forEach(e => e.remove());
    const fr = field.getBoundingClientRect(), pr = $('act-pet').getBoundingClientRect(); if (!pr.width) return;
    const L = pr.left - fr.left, T = pr.top - fr.top, W = pr.width, H = pr.height;
    const put = (cls, html, x, y, w, h, z) => { const d = document.createElement('div'); d.className = 'actprop ' + cls; d.innerHTML = html; Object.assign(d.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', zIndex: z }); field.appendChild(d); };
    put('floor', '', 0, T + H * .9, fr.width, fr.height, 0);
    // 도트 소품: 너비를 정하면 높이는 그림 비율로
    const pbox = (n, w) => w * PIXPROPS[n][1] / PIXPROPS[n][0];
    if (PX && id === 'bath') {
      const br = bodyRect($('act-pet')), bw = br.width, bh = br.height, wt = br.bottom - fr.top - bh * .13;
      const tw = bw * 1.55, k = tw / PIXPROPS.tubback[0], th = pbox('tubback', tw), tx = br.left - fr.left + bw / 2 - tw / 2, ty = wt - 29 * k;
      put('tubback', psvg('tubback', ...PIXPROPS.tubback), tx, ty, tw, th, 0);
      put('tubfront', psvg('tubfront', ...PIXPROPS.tubfront), tx, ty, tw, th, 3);
    } else if (PX && (id === 'feed' || id === 'play')) {
      const n = id === 'feed' ? 'cushion' : 'rug', w = W * (id === 'feed' ? .8 : 1.1), h = pbox(n, w);
      put(n, psvg(n, ...PIXPROPS[n]), L + W / 2 - w / 2 + (id === 'feed' ? W * .05 : 0), T + H * .9 - h * .5, w, h, 0);
    } else if (id === 'bath') {
      // 욕조는 몸 아래쪽 1/4만 물에 잠기게: 몸 전체가 보인다
      const br = bodyRect($('act-pet')), bx = br.left - fr.left, bw = br.width, bh = br.height, wt = br.bottom - fr.top - bh * .13;
      put('tubback', `<svg viewBox="0 0 200 60" preserveAspectRatio="none"><ellipse cx="100" cy="30" rx="98" ry="26" fill="#BFE0FF" stroke="#7FB0EA" stroke-width="4"/><ellipse cx="100" cy="30" rx="86" ry="18" fill="#DCEFFF"/></svg>`, bx - bw * .32, wt - bh * .1, bw * 1.64, bh * .22, 0);
      put('tubfront', `<svg viewBox="0 0 200 90" preserveAspectRatio="none"><path d="M4 6 H196 Q194 72 150 82 H50 Q6 72 4 6Z" fill="#fff" stroke="#7FB0EA" stroke-width="4"/><path d="M14 22 H186" stroke="#DCEFFF" stroke-width="6"/>${[30, 60, 95, 130, 165].map((x, i) => `<circle cx="${x}" cy="${4 - (i % 2) * 4}" r="${10 + (i % 3) * 3}" fill="#fff" stroke="#CFE3FF" stroke-width="2"/>`).join('')}<path d="M44 86 l-6 8 M156 86 l6 8" stroke="#C99A64" stroke-width="5" stroke-linecap="round"/></svg>`, bx - bw * .32, wt, bw * 1.64, bh * .5, 3);
    } else if (id === 'nap') {
      put('bedback', `<svg viewBox="0 0 200 120" preserveAspectRatio="none"><path d="M10 120 V30 Q10 6 34 6 H166 Q190 6 190 30 V120Z" fill="#F7E3C8" stroke="#C99A64" stroke-width="4"/><path d="M100 30 c-8 -8 -16 -2 -9 6 l9 9 9 -9 c7 -8 -1 -14 -9 -6z" fill="#F28DB2"/><ellipse cx="100" cy="92" rx="70" ry="16" fill="#fff" stroke="#E8D9EC" stroke-width="3"/></svg>`, L - W * .15, T + H * .05, W * 1.3, H * .8, 0);
      put('bedfront', `<svg viewBox="0 0 200 60" preserveAspectRatio="none"><rect x="4" y="4" width="192" height="40" rx="12" fill="#FFF6FA" stroke="#E8D9EC" stroke-width="3"/><rect x="2" y="40" width="196" height="16" rx="6" fill="#F7E3C8" stroke="#C99A64" stroke-width="3"/></svg>`, L - W * .2, T + H * .8, W * 1.4, H * .22, 3);
    } else if (id === 'feed') {
      put('cushion', `<svg viewBox="0 0 200 50" preserveAspectRatio="none"><ellipse cx="100" cy="28" rx="96" ry="20" fill="#FFC7D9" stroke="#E5679A" stroke-width="3"/><ellipse cx="100" cy="22" rx="80" ry="12" fill="#FFE1EC"/></svg>`, L + W * .05, T + H * .84, W * .9, H * .16, 0);
    } else if (id === 'play') {
      put('rug', `<svg viewBox="0 0 200 40" preserveAspectRatio="none"><ellipse cx="100" cy="20" rx="98" ry="18" fill="#E3D8FF" stroke="#B9A7F5" stroke-width="3"/><ellipse cx="100" cy="20" rx="70" ry="10" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/></svg>`, L - W * .2, T + H * .86, W * 1.4, H * .14, 0);
    }
  }
  function actFeed(field, bottom, finish, id, foodId) {
    $('act-hint').textContent = '간식을 끌어서 입에 쏙 넣어 줘요';
    const s = document.createElement('div'); s.className = 'snack' + (feedStar === 3 ? ' fq3' : ''); s.innerHTML = Scene.food(foodId) + (feedStar === 3 ? FQ_SPARK : '');
    let sx = 0, sy = 0, on = false;
    s.addEventListener('pointerdown', (e) => { on = true; sx = e.clientX; sy = e.clientY; s.classList.add('drag'); try { s.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    s.addEventListener('pointermove', (e) => { if (on) s.style.transform = `translate(${e.clientX - sx}px,${e.clientY - sy}px) scale(1.1)`; });
    const up = () => {
      if (!on) return; on = false; s.classList.remove('drag');
      const a = s.getBoundingClientRect(), p = $('act-pet').getBoundingClientRect();
      if (Math.hypot(a.left + a.width / 2 - (p.left + p.width / 2), a.top + a.height / 2 - (p.top + p.height * .5)) < p.width * .45) {
        s.classList.add('gone'); eat(field, foodId, finish);
      } else s.style.transform = '';
    };
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    bottom.appendChild(s);
  }
  // 입에 들어간 간식을 실제로 먹는 모습: 딱딱한 것은 세 입에 냠냠, 마실 것은 쭈욱~ 꿀꺽
  function eat(field, foodId, finish) {
    const p = $('act-pet').getBoundingClientRect(), f = field.getBoundingClientRect();
    const [mx, my] = Art.mouth(S.kind, S.stage); const x = p.left - f.left + p.width * mx, y = p.top - f.top + p.height * my;
    const sz = Math.max(56, p.width * .3), egg = S.stage <= 2, drink = foodId === 'milk';
    const el = document.createElement('div'); el.className = 'eating' + (drink ? ' drink' : ''); el.innerHTML = Scene.food(foodId);
    Object.assign(el.style, { width: sz + 'px', height: sz + 'px', left: (x - sz / 2 + (drink ? sz * .45 : 0)) + 'px', top: (y - sz * (drink ? .7 : .55)) + 'px' });
    field.appendChild(el);
    const pop = (t, dx = 0) => { const w = document.createElement('div'); w.className = 'eat-word'; w.textContent = t; w.style.left = (x + dx) + 'px'; w.style.top = (y - sz * .9) + 'px'; field.appendChild(w); setTimeout(() => w.remove(), 900); };
    const crumbs = () => { const c = FOODS[foodId].color; for (let i = 0; i < 5; i++) { const k = document.createElement('i'); k.className = 'crumb'; k.style.background = c; k.style.left = (x + R(-sz * .3, sz * .3)) + 'px'; k.style.top = (y + 4) + 'px'; k.style.setProperty('--dx', R(-30, 30) + 'px'); field.appendChild(k); setTimeout(() => k.remove(), 800); } };
    const T = [];
    const at = (ms, fn) => T.push(setTimeout(fn, ms));
    actClean.push(() => { T.forEach(clearTimeout); el.remove(); });
    if (egg) {
      // 알은 간식을 품듯 빨아들인다
      el.classList.add('absorb'); at(150, () => Snd.munch()); at(700, () => { pop('(쏙!)'); actPet('happy'); }); at(1300, finish); return;
    }
    if (drink) {
      actPet('sip'); pop(S.kind === 'bunny' ? '쭈욱~' : '쪼옥~', sz * .3);
      [0, 380, 760, 1140].forEach(t => at(t, () => Snd.sip()));
      at(300, () => el.classList.add('lv1')); at(800, () => el.classList.add('lv2')); at(1300, () => el.classList.add('lv3'));
      at(1700, () => { el.classList.add('done'); actPet('chew'); pop('꿀꺽!'); Snd.munch(); });
      at(2300, () => { actPet('happy'); if (Math.random() < .35 && level() !== 'egg') pop(S.kind === 'bunny' ? '끅! 헤헤' : '꺼억? 히히'); });
      at(2700, finish); return;
    }
    // 냠 · 오물오물 세 번
    [0, 750, 1500].forEach((t, i) => {
      at(t, () => { actPet('chomp'); Snd.munch(); el.className = 'eating bite' + (i + 1); crumbs(); pop(pick(['냠!', '앙!', '냠냠']), R(-20, 20)); });
      at(t + 300, () => actPet('chew'));
    });
    at(2250, () => { el.remove(); actPet('chew'); pop('오물오물…'); });
    at(2800, () => { actPet('happy'); if (Math.random() < .3) pop(S.kind === 'bunny' ? '끅! 헤헤' : '꺼억? 히히'); });
    at(3200, finish);
  }
  function actRub(field, bottom, finish) {
    $('act-hint').textContent = '손가락으로 살살 문질러 줘요';
    const meter = $('act-meter'); meter.style.display = 'block';
    const pet = $('act-pet'); let on = false, lx = 0, ly = 0, dist = 0, nh = 200;
    const down = (e) => { on = true; lx = e.clientX; ly = e.clientY; e.preventDefault(); };
    const move = (e) => {
      if (!on) return; dist += Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
      meter.firstElementChild.style.width = Math.min(100, dist / 14) + '%';
      if (dist > nh) { nh += 200; const fr = field.getBoundingClientRect(); heartUp(field, e.clientX - fr.left - 15, e.clientY - fr.top - 30); Snd.heart(); actPet('happy'); }
      if (dist >= 1400) { on = false; finish(); }
    };
    const up = () => { on = false; };
    pet.addEventListener('pointerdown', down); field.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    actClean.push(() => { pet.removeEventListener('pointerdown', down); field.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); });
  }
  function actBubble(field, bottom, finish, id) {
    let n = 0; const goal = 8, word = id === 'bath' ? '거품' : '방울';
    $('act-hint').textContent = `${word}을 톡톡 터뜨려요 0 / ${goal}`;
    if (id === 'bath') actPet('happy');
    const spawn = () => {
      const b = document.createElement('div'); b.className = 'bub'; b.style.setProperty('--s', R(64, 110) + 'px'); b.style.setProperty('--t', R(5, 8) + 's');
      b.style.left = R(4, 86) + '%'; b.style.top = '100%';
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (b.classList.contains('popped')) return; b.classList.add('popped'); Snd.pop(); n++;
        $('act-hint').textContent = `${word}을 톡톡 터뜨려요 ${n} / ${goal}`; actPet('happy'); setTimeout(() => b.remove(), 260); if (n >= goal) finish();
      });
      field.appendChild(b); setTimeout(() => b.remove(), 8500);
    };
    spawn(); const iv = setInterval(spawn, 650); actClean.push(() => clearInterval(iv));
  }
  // 이불을 끌어다 친구 위에 놓으면 덮이고, 자장가를 들으며 잠든다
  const QUILT = `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M8 18 Q60 4 112 18 Q118 44 116 70 Q60 82 4 70 Q2 44 8 18Z" fill="#C9B8FF" stroke="#8F7BE0" stroke-width="3" stroke-linejoin="round"/><path d="M10 40 Q60 30 110 40 M8 58 Q60 50 112 58" stroke="#fff" stroke-width="2" stroke-dasharray="5 5" opacity=".7" fill="none"/><g fill="#FFE29A"><path d="M30 46 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z"/><path d="M84 52 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z"/><path d="M58 62 l1.4 2.8 2.8 .4 -2 2 .6 2.8 -2.8 -1.4 -2.8 1.4 .6 -2.8 -2 -2 2.8 -.4z"/></g><path d="M8 18 Q60 4 112 18 Q114 26 112 30 Q60 18 8 30 Q6 26 8 18Z" fill="#FFF6FA" stroke="#8F7BE0" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
  function actNap(field, bottom, finish) {
    $('act-hint').textContent = isNight() ? '이불을 끌어다 덮어 주세요. 이제 잘 시간이에요' : '이불을 끌어다 덮어 주세요';
    if (isNight()) $('act-room').classList.add('dark');
    actPet(level() === 'egg' ? 'idle' : 'sad');
    const q = document.createElement('div'); q.className = 'quilt'; q.innerHTML = quiltH();
    let sx = 0, sy = 0, on = false;
    q.addEventListener('pointerdown', (e) => { on = true; sx = e.clientX; sy = e.clientY; q.classList.add('drag'); try { q.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    q.addEventListener('pointermove', (e) => { if (on) q.style.transform = `translate(${e.clientX - sx}px,${e.clientY - sy}px) scale(1.15)`; });
    const up = () => {
      if (!on) return; on = false; q.classList.remove('drag');
      const a = q.getBoundingClientRect(), p = $('act-pet').getBoundingClientRect();
      if (Math.hypot(a.left + a.width / 2 - (p.left + p.width / 2), a.top + a.height / 2 - (p.top + p.height * .6)) < p.width * .55) cover();
      else q.style.transform = '';
    };
    q.addEventListener('pointerup', up); q.addEventListener('pointercancel', up);
    bottom.appendChild(q);
    function cover() {
      q.remove(); Snd.heart();
      const p = $('act-pet').getBoundingClientRect(), fr = field.getBoundingClientRect();
      const on2 = document.createElement('div'); on2.className = 'quilt-on'; on2.innerHTML = quiltH();
      Object.assign(on2.style, { left: (p.left - fr.left + p.width * .08) + 'px', top: (p.top - fr.top + p.height * .7) + 'px', width: (p.width * .84) + 'px' });
      field.appendChild(on2); actClean.push(() => on2.remove());
      $('act-room').classList.add('dark'); actPet('sleep'); Snd.lullaby(); $('act-hint').textContent = '쉿, 새근새근…';
      let k = 0;
      const iv = setInterval(() => { const z = document.createElement('div'); z.className = 'zz'; z.textContent = 'z'; z.style.left = (p.left - fr.left + p.width * .62) + 'px'; z.style.top = (p.top - fr.top + p.height * .2) + 'px'; field.appendChild(z); setTimeout(() => z.remove(), 2500); if (++k > 6) clearInterval(iv); }, 650);
      actClean.push(() => clearInterval(iv)); const t = setTimeout(finish, 5000); actClean.push(() => clearTimeout(t));
    }
  }

  // ---------- 뽀득뽀득 목욕: ① 샤워기로 적시기 → ② 비누로 문질러 거품 → ③ 샤워기로 헹구기 (모두 직접 끌어서) ----------
  const SHOWER = PX ? psvg('shower', 64, 64) : `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M50 60 C50 40 46 30 34 26" fill="none" stroke="#A9B9D3" stroke-width="6" stroke-linecap="round"/><path d="M12 14 a20 20 0 0 1 36 6 l-4 6 h-28 z" fill="#DCE6F5" stroke="#8EA0BF" stroke-width="2.4" stroke-linejoin="round"/><g fill="#7FB0EA"><circle cx="20" cy="22" r="1.8"/><circle cx="27" cy="23" r="1.8"/><circle cx="34" cy="23" r="1.8"/><circle cx="41" cy="22" r="1.8"/></g></svg>`;
  const SOAP = PX ? psvg('soap', 64, 64) : `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="20" width="44" height="30" rx="12" fill="#FFC7D9" stroke="#E5679A" stroke-width="2.6"/><path d="M18 28 q6 -4 12 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#fff" stroke="#C9BDF3" stroke-width="1.4"><circle cx="46" cy="16" r="6"/><circle cx="54" cy="10" r="4"/><circle cx="38" cy="10" r="3.4"/></g></svg>`;
  function actBath(field, bottom, finish) {
    actPet('sad');
    const fr0 = field.getBoundingClientRect(), pr0 = bodyRect($('act-pet'));
    // 연한 얼룩(먼지·흙물 자국)
    const smudges = [];
    for (let i = 0; i < 6; i++) {
      const d = document.createElement('div'); d.className = 'smudge'; const sz = R(40, 64);
      Object.assign(d.style, { width: sz + 'px', height: sz * .75 + 'px', left: (pr0.left - fr0.left + pr0.width * (.32 + Math.random() * .36) - sz / 2) + 'px', top: (pr0.top - fr0.top + pr0.height * (.3 + Math.random() * .36) - sz * .37) + 'px' });
      d.style.setProperty('--c', pick(['rgba(92,70,58,.42)', 'rgba(70,62,70,.36)', 'rgba(120,88,60,.38)']));
      field.appendChild(d); smudges.push(d);
    }
    const STEPS = [
      { tool: 'shower', need: 1150, hint: '① 샤워기를 끌어서 온몸을 구석구석 물로 적셔요' },
      { tool: 'soap', need: 1100, hint: '② 비누를 끌어서 문질러 거품을 내요' },
      { tool: 'shower', need: 1500, hint: '③ 샤워기로 거품이 하나도 안 남게 헹궈요' }
    ];
    let step = 0, prog = 0;
    const meter = $('act-meter'); meter.style.display = 'block';
    const setHint = () => { $('act-hint').textContent = STEPS[step].hint; meter.firstElementChild.style.width = Math.min(100, prog / STEPS[step].need * 100) + '%'; };
    const tray = {};
    [['shower', SHOWER, '샤워기'], ['soap', SOAP, '비누']].forEach(([k, svg, nm]) => {
      const t = document.createElement('div'); t.className = 'tool'; t.dataset.tool = k; t.innerHTML = svg + `<span>${nm}</span>`;
      bottom.appendChild(t); tray[k] = t;
    });
    const syncTray = () => Object.keys(tray).forEach(k => tray[k].classList.toggle('off', k !== STEPS[step].tool));
    setHint(); syncTray();
    let held = null, lx = 0, ly = 0, acc = 0;
    const inPet = (x, y) => { const p = $('act-pet').getBoundingClientRect(); return x > p.left + p.width * .1 && x < p.right - p.width * .1 && y > p.top + p.height * .2 && y < p.bottom; };
    const place = (x, y) => { const f = field.getBoundingClientRect(); held.style.left = (x - f.left) + 'px'; held.style.top = (y - f.top) + 'px'; };
    Object.values(tray).forEach(t => t.addEventListener('pointerdown', (e) => {
      if (t.classList.contains('off')) { Snd.no(); return; }
      e.preventDefault(); held = document.createElement('div'); held.className = 'tool held ' + t.dataset.tool; held.innerHTML = t.dataset.tool === 'soap' ? SOAP : SHOWER;
      field.appendChild(held); t.classList.add('using'); lx = e.clientX; ly = e.clientY; place(lx, ly);
      try { t.setPointerCapture(e.pointerId); } catch (x) {}
      if (t.dataset.tool === 'shower') Snd.shower(inPet(e.clientX, e.clientY + 70) ? 'hit' : 'air');
    }));
    const move = (e) => {
      if (!held) return; place(e.clientX, e.clientY);
      const d = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
      const over = inPet(e.clientX, e.clientY + (STEPS[step].tool === 'shower' ? 70 : 0));
      if (held.classList.contains('shower')) Snd.shower(over ? 'hit' : 'air');
      if (!over) return;
      prog += d; acc += d;
      const f = field.getBoundingClientRect(), x = e.clientX - f.left, y = e.clientY - f.top;
      if (STEPS[step].tool === 'shower' && acc > 14) {
        acc = 0;
        for (let i = 0; i < 3; i++) { const w = document.createElement('i'); w.className = 'water'; w.style.left = (x + R(-22, 22)) + 'px'; w.style.top = (y + 18) + 'px'; field.appendChild(w); setTimeout(() => w.remove(), 700); }
        if (step === 2) { const fs = field.querySelectorAll('.foam.stay'); const n = Math.ceil(fs.length * Math.min(1, d / 120)); [...fs].slice(0, n).forEach(fo => { fo.classList.add('gone'); setTimeout(() => fo.remove(), 400); }); }
        if (step === 0) smudges.forEach(s => (s.style.opacity = Math.max(.75, 1 - prog / 4400)));
      }
      if (STEPS[step].tool === 'soap' && acc > 22) {
        acc = 0; Snd.pop();
        const fo = document.createElement('i'); fo.className = 'foam stay'; fo.style.left = (x + R(-18, 18)) + 'px'; fo.style.top = (y + R(-18, 18)) + 'px'; fo.style.setProperty('--s', R(16, 34) + 'px'); field.appendChild(fo);
        smudges.forEach(s => (s.style.opacity = Math.max(0, .75 * (1 - prog / STEPS[1].need))));
        actPet('happy');
      }
      meter.firstElementChild.style.width = Math.min(100, prog / STEPS[step].need * 100) + '%';
      if (prog >= STEPS[step].need) next();
    };
    const up = () => { Snd.shower('off'); if (!held) return; held.remove(); held = null; Object.values(tray).forEach(t => t.classList.remove('using')); };
    function next() {
      up(); Snd.heart(); sparks(field, 8); prog = 0; step++;
      if (step === 1) { actPet('idle'); if (level() === 'talk') actSay(S.kind === 'bunny' ? '시원하다! 이제 비누칠!' : '촉촉해졌어! 이제 비누 거품!'); }
      if (step === 2) { smudges.forEach(s => s.remove()); if (level() === 'talk') actSay(S.kind === 'bunny' ? '거품이 보글보글! 간지러워!' : '거품 구름이 됐어! 헤헤.'); }
      if (step >= STEPS.length) {
        field.querySelectorAll('.foam').forEach(fo => fo.remove()); meter.style.display = 'none';
        actPet('happy'); sparks(field, 18); setTimeout(finish, 500); return;
      }
      setHint(); syncTray();
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    actClean.push(() => { Snd.shower('off'); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); field.querySelectorAll('.smudge,.foam,.water,.tool.held').forEach(e => e.remove()); });
  }

  // ---------- 수수께끼 방울 놀이: 친구가 낸 규칙에 맞는 방울만 터뜨린다 (수학) ----------
  const frh = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
  const gcd2 = (a, b) => (b ? gcd2(b, a % b) : a);
  const dec2 = (v) => (v / 100).toFixed(2).replace(/0$/, '').replace(/\.$/, '');
  const BUB_RULES = [
    () => { // 크기가 같은 분수 (약분과 통분)
      const [a, b] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5]]);
      return { title: `${Prob.jo(frh(a, b), '과')} 크기가 같은 분수`, gen: (ok) => { const m = R(2, 5); if (ok) return frh(a * m, b * m); let n = a * m + (Math.random() < .5 ? 1 : -1); if (n <= 0) n = a * m + 1; return Math.random() < .5 ? frh(n, b * m) : frh(a * m, b * m + 1); } };
    },
    () => ({ // 기약분수 (약분과 통분)
      title: '기약분수', gen: (ok) => { if (ok) { let d = R(3, 12), n = R(1, d - 1); while (gcd2(n, d) !== 1) n = R(1, d - 1); return frh(n, d); } let d = R(2, 6), n = R(1, d - 1), k = R(2, 3); return frh(n * k, d * k); }
    }),
    () => { // 수의 범위
      const lo = R(15, 60), hi = lo + R(4, 7), k1 = pick(['이상', '초과']), k2 = pick(['이하', '미만']);
      const inR = (v) => (k1 === '이상' ? v >= lo : v > lo) && (k2 === '이하' ? v <= hi : v < hi);
      return { title: `${lo} ${k1} ${hi} ${k2}인 수`, gen: (ok) => { let v; do { v = ok ? R(lo, hi) : pick([lo, hi, lo - R(1, 4), hi + R(1, 4)]); } while (inR(v) !== ok); return String(v); } };
    },
    () => { // 반올림 (어림하기)
      const T = R(2, 9) * 10;
      return { title: `반올림하여 십의 자리까지 나타내면 ${T}인 수`, gen: (ok) => String(ok ? R(T - 5, T + 4) : pick([R(T - 12, T - 6), R(T + 5, T + 11)])) };
    },
    () => { // 소수의 크기
      const x = R(2, 8) * 10;
      return { title: `${dec2(x)}보다 큰 소수`, gen: (ok) => { let v; do { v = ok ? R(x + 1, 99) : R(5, x - 1); } while (v % 10 === 0 && Math.random() < .6); return dec2(v); } };
    },
    () => ({ // 1/2보다 큰 분수 (분수의 크기 비교)
      title: `${frh(1, 2)} 보다 큰 분수`, gen: (ok) => { let d, n; do { d = R(3, 12); n = R(1, d - 1); } while (n * 2 === d || (n * 2 > d) !== ok); return frh(n, d); }
    })
  ];
  function actMathBubble(field, bottom, finish) {
    const rule = pick(BUB_RULES)(); const goal = 6; let got = 0, miss = 0; actGot = 0;
    const card = document.createElement('div'); card.className = 'rule-card';
    card.innerHTML = `<span class="rq">${level() === 'talk' ? `${S.name === NM() ? S.name : NM()}의 수수께끼!` : '규칙'}</span><b>${rule.title}</b>만 톡!`;
    bottom.appendChild(card);
    const hint = () => { $('act-hint').innerHTML = `맞힌 방울 ${got} / ${goal}${miss ? ` · 앗! ${miss}` : ''}`; };
    hint();
    if (level() === 'talk') actSay(S.kind === 'bunny' ? '내가 문제 낼게! 규칙에 맞는 방울만 터뜨려 줘!' : '수수께끼 방울이야. 규칙에 맞는 것만 톡 해 줘!');
    let n = 0;
    const spawn = () => {
      const ok = n % 2 === 0 ? Math.random() < .6 : Math.random() < .45; n++;
      const b = document.createElement('div'); b.className = 'bub mbub';
      b.style.setProperty('--s', R(92, 118) + 'px'); b.style.setProperty('--t', R(7, 10) + 's');
      b.style.left = R(3, 80) + '%'; b.style.top = '100%';
      b.innerHTML = `<span>${rule.gen(ok)}</span>`;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); if (b.classList.contains('popped') || b.classList.contains('wrong')) return;
        if (ok) {
          b.classList.add('popped'); Snd.ok(); got++; actGot = got; hint(); actPet('happy');
          const r = b.getBoundingClientRect(), f = field.getBoundingClientRect(), p = $('act-pet').getBoundingClientRect();
          const st = document.createElement('i'); st.className = 'star-fly'; st.style.left = (r.left - f.left + r.width / 2 - 12) + 'px'; st.style.top = (r.top - f.top + r.height / 2 - 12) + 'px';
          st.style.setProperty('--tx', (p.left - r.left + p.width / 2 - r.width / 2) + 'px'); st.style.setProperty('--ty', (p.top - r.top + p.height * .3 - r.height / 2) + 'px');
          field.appendChild(st); setTimeout(() => { st.remove(); Snd.heart(); }, 700);
          setTimeout(() => b.remove(), 260);
          if (got >= goal) { clearInterval(iv); setTimeout(finish, 700); }
        } else {
          b.classList.add('wrong'); Snd.no(); miss++; hint(); actPet('sad'); setTimeout(() => actPet('idle'), 700);
          if (level() === 'talk') actSay(pick(['앗, 그건 규칙이랑 달라!', '음… 다시 한번 볼까?', '아깝다! 그건 아니야.']));
        }
      });
      field.appendChild(b); setTimeout(() => b.remove(), 11000);
    };
    spawn(); const iv = setInterval(spawn, 1100); actClean.push(() => { clearInterval(iv); field.querySelectorAll('.mbub,.star-fly').forEach(e => e.remove()); });
  }

  // ---------- 고르기 창 (공용) ----------
  function openPick(title, sub, list, cb, place = false) {
    $('choose-title').textContent = title; $('choose-sub').textContent = sub;
    $('pick-grid').innerHTML = list.map(o => `<button class="pick ${place ? 'place' : ''}" data-id="${o.id}">${o.badge || ''}<span class="pa">${o.art}</span><b>${o.name}</b><small>${o.small || ''}</small></button>`).join('');
    $('pick-grid').querySelectorAll('.pick').forEach(b => b.onclick = () => { Snd.tap(); overlay('ov-choose', false); cb(b.dataset.id); });
    overlay('ov-choose', true);
  }

  // =====================================================================
  // 나들이: 간식 만들기 · 산책
  // =====================================================================
  let OUT = null, cur = null, lock = false;
  function openCook() {
    initGarden();
    openPick('무엇을 만들까요?', '단계마다 문제를 풀면 간식이 완성돼요', (partyOn() ? ['bdcake'] : []).concat(FOOD_IDS()).map(k => { const nd = NEED[k]; return { id: k, art: Scene.food(k), name: FOODS[k].name, small: (nd ? `${ING_NAME[nd]} 1개 필요 (${S.pantry[nd] || 0}개 있음)` : '재료 넉넉해요') + (S.foods[k] ? ` · 냉장고 ${S.foods[k]}` : ''), badge: (k === 'bdcake' ? '<span class="badge wishb">생일</span>' : '') || wishBadge('food', k) || tasteBadge('food', k) }; }), startCook);
  }
  function openWalk() {
    openPick('어디로 산책 갈까요?', '한 걸음마다 문제를 풀며 걸어가요', Object.keys(PLACES).map(k => ({ id: k, art: Scene.path(k, 6, false, 2.65), name: PLACES[k].name, small: (S.known.place[k] ? '가 본 곳' : '처음 가 봐요') + (NEIGH[k] && NEIGH[k].gift[0] === 'candy' ? ' ' + SC('+' + NEIGH[k].gift[1] + ' 선물') : ''), badge: wishBadge('place', k) || tasteBadge('place', k) })), startWalk, true);
  }
  $('btn-cook').onclick = () => { Snd.tap(); poked(); if (sleeping) wakeFuss('out'); openCook(); };
  $('btn-walk').onclick = () => { Snd.tap(); poked(); if (sleeping && S.stage >= 3) { wakeFuss('out'); if (S.needs.energy < 25) return; } if (S.sick && S.stage >= 3) { refuse('walk', level() === 'talk' ? '콜록콜록… 감기 때문에 오늘은 집에서 쉬고 싶어.' : '(콜록콜록…)', 'blue'); return; } if (S.needs.energy < 25 && S.stage >= 3) { refuse('walk', level() === 'talk' ? '너무 졸려서 산책 못 가겠어… 먼저 재워 줘.' : '(하암…)', 'sleepy'); toast(`너무 졸려 해요. 먼저 <b>${isNight() ? '재워' : '낮잠을 재워'}</b> 줄까요?`); return; } if (walkPrep()) return; openWalk(); };

  const ADDS = ['drop', 'pour', 'crack', 'top'];
  function startCook(id) {
    const nd = NEED[id];
    if (nd && !(S.pantry[nd] > 0)) { toast(`<b>${ING_NAME[nd]}</b>${Prob.jo(ING_NAME[nd], '이').slice(ING_NAME[nd].length)} 없어요. 텃밭에서 키워 오거나 다른 간식을 만들어요`); return; }
    if (nd) S.pantry[nd]--;
    startCook2(id);
  }
  function startCook2(id) { OUT = { type: 'cook', id, step: 0, n: 5, res: [], finds: [], fill: 0, anim: false, adds: FOODS[id].steps.filter(st => ADDS.includes(st[1])).length }; beginOut(); }
  function setFill() {
    const r = document.getElementById('bowlfill'); if (!r || !OUT || OUT.type !== 'cook') return;
    const h = (Art.pixHas(S.kind) ? 78 : 54) * Math.min(1, OUT.fill / Math.max(1, OUT.adds));
    r.setAttribute('y', 340 - h); r.setAttribute('height', h + 2);
  }
  const WALK_LOST = 2; // 산책에서 틀린 문제(한 번 더 기회까지 틀린 것)가 이만큼 되면 길을 잃는다
  function startWalk(id) { OUT = { type: 'walk', id, step: 0, n: 6, res: [], finds: [] }; $('stage').classList.remove('lost'); beginOut(); setTimeout(() => toast(`한 번 더 기회까지 틀린 문제가 <b>${WALK_LOST}개</b>가 되면 길을 잃어요! 차근차근 풀어요`, 3200), 600); }
  function beginOut() {
    $('nbw').style.display = 'none'; $('stage').classList.remove('meeting'); if (nbs) clearTimeout(nbs.t); nbs = null;
    if (editing) { editing = false; $('room').classList.remove('editing'); document.querySelector('.home').classList.remove('editing'); $('edit-layer').innerHTML = ''; $('edit-bar').innerHTML = ''; }
    stopBall(); clearTimeout(wanderT); clearTimeout(idleT); if (sulking) { sulking = false; clearTimeout(sulkT); $('walker').classList.remove('sulk'); }
    show('scr-out'); S.combo = 0;
    const st = $('stage'); st.classList.toggle('cooking', OUT.type !== 'walk'); st.classList.toggle('sewing', OUT.type === 'sew');
    $('out-title').textContent = OUT.type === 'cook' ? `${FOODS[OUT.id].name} 만들기` : OUT.type === 'sew' ? `${ITEMS[OUT.id].name} 만들기` : `${PLACES[OUT.id].name} 산책`;
    $('stage-bg').dataset.place = '';
    drawOutPet('idle'); renderOut(); speak('out', OUT.type === 'sew' && level() === 'talk' ? pick(['옷 만들기다! 두근두근.', '내 옷을 만들어 준다고? 고마워!']) : line(OUT.type === 'walk' ? 'walkStart' : 'cookStart'));
    st.classList.toggle('walking-scene', OUT.type === 'walk'); $('opet').dataset.kind = S.kind; $('opet').style.left = ''; $('stage-bg').style.background = '';
    $('cook-fx').innerHTML = ''; $('step-label').textContent = '';
    if (OUT.type === 'walk') { renderOut(); placeOutPet(0, true); } else placeCookFx();
    Snd.music(OUT.type === 'walk' ? 'walk' : 'cook');
    nextQ();
  }
  // 산책길에도 집 창밖과 같은 날씨(비·눈)가 내린다. 우산·목도리 없이 나온 친구는 젖고 떨어서 눈에 보인다
  function walkWx() {
    const bg = $('stage-bg'), w = S.weather === 'rain' || S.weather === 'snow' ? S.weather : '';
    let el = bg.querySelector('.walk-wx');
    if (!w) { if (el) el.remove(); } else {
      if (!el || el.dataset.w !== w) { if (el) el.remove(); el = document.createElement('div'); el.className = 'walk-wx ' + w; el.dataset.w = w; bg.appendChild(el); }
    }
    const bare = S.walkBare && OUT && OUT.type === 'walk' && S.stage >= 3;
    $('opet').classList.toggle('bare-' + (S.walkBare === 'umbrella' ? 'rain' : 'cold'), !!bare);
    $('opet').classList.toggle('bare-' + (S.walkBare === 'umbrella' ? 'cold' : 'rain'), false);
  }
  function renderOut() {
    if (OUT.type === 'sew') {
      if ($('stage-bg').dataset.place !== 'sew-' + OUT.id) {
        $('stage-bg').innerHTML = Scene.sewroom() + `<div id="sew-piece"${Art.pixHas(S.kind) ? ' data-px="1"' : ''}><div class="cloth" style="background:${SEW_COLOR[OUT.id]}"></div><div class="garm">${Art.wearIcon(OUT.id, S.kind)}</div></div>`;
        $('stage-bg').dataset.place = 'sew-' + OUT.id;
      }
      placeCookFx(); const fx = $('cook-fx'), pc = $('sew-piece');
      if (pc) { Object.assign(pc.style, { left: fx.style.left, top: (parseFloat(fx.style.top) + parseFloat(fx.style.height) * .28) + 'px', width: fx.style.width, height: (parseFloat(fx.style.height) * .72) + 'px' }); pc.className = 's' + OUT.fill; }
      if (!OUT.anim) $('step-label').textContent = OUT.step < OUT.n ? `${OUT.step + 1}. ${SEW_STEPS[OUT.step][0]}` : '완성!';
    } else if (OUT.type === 'cook') {
      const F = FOODS[OUT.id];
      // 부엌은 한 번만 그리고, 그릇 내용물은 재료가 실제로 들어간 만큼만 채운다
      if ($('stage-bg').dataset.place !== 'cook-' + OUT.id) { $('stage-bg').innerHTML = Scene.kitchen(0, F.color, false); $('stage-bg').dataset.place = 'cook-' + OUT.id; }
      setFill();
      // 애니메이션이 도는 동안에는 지금 단계 이름을 그대로 둔다
      if (!OUT.anim) $('step-label').textContent = OUT.step < OUT.n ? `${OUT.step + 1}. ${F.steps[OUT.step][0]}` : '완성!';
    } else if ($('stage-bg').dataset.place !== OUT.id + (isNight() ? '-n' : '')) {
      // 걸어가는 동안 풍경이 지나가는 산책길 (먼 하늘 · 중간 · 길가 세 겹)
      const r = $('stage').getBoundingClientRect(), W = Scene.walkScene(OUT.id, r.width / Math.max(1, r.height), isNight());
      $('stage-bg').innerHTML = `<div class="wl far">${W.far}</div><div class="wl mid">${W.mid}</div><div class="wl near">${W.near}</div>`;
      $('stage-bg').style.background = W.sky; $('stage-bg').dataset.place = OUT.id + (isNight() ? '-n' : '');
    }
    if (OUT.type === 'walk') walkWx();
    $('steps').innerHTML = Array.from({ length: OUT.n }, (_, i) => `<i class="${OUT.res[i] === true ? 'ok' : OUT.res[i] === false ? 'no' : i === OUT.step ? 'cur' : ''}"></i>`).join('');
    $('hud-combo').textContent = S.combo || 0;
  }
  // 부엌 그림(600×420, 아래 가운데 맞춤)에서 그릇 위치를 찾아 애니메이션 상자를 놓는다
  function placeCookFx() {
    const st = $('stage').getBoundingClientRect(), w = st.width, h = st.height;
    const sc = Math.max(w / 600, h / 420), ox = (w - 600 * sc) / 2, oy = h - 420 * sc;
    const x = ox + 360 * sc, y = oy + 280 * sc, bw = 160 * .66 * sc;
    const fx = $('cook-fx'), W = bw * 1.7, H = bw * 1.9;
    Object.assign(fx.style, { left: (x - W / 2) + 'px', top: (y - H * .82) + 'px', width: W + 'px', height: H + 'px' });
  }
  function drawOutPet(mood) {
    if (mood && mood !== 'idle') emoLock.out = Date.now(); const p = $('opet'); const pram = S.stage <= 2 && OUT && OUT.type === 'walk';
    p.innerHTML = pram ? `<div class="pram-b">${pramB()}</div><div class="pram-egg">${Art.draw(S.kind, S.stage, mood, showAcc())}</div><div class="pram-f">${pramF()}</div>` : Art.draw(S.kind, S.stage, mood, showAcc());
    if (!(OUT && OUT.type === 'walk')) p.classList.remove('bare-rain', 'bare-cold'); p.classList.toggle('egg', S.stage <= 2); p.classList.toggle('pram', pram); p.classList.toggle('pxpram', pram && pxp()); flipOut();
  }
  // 알 산책용 유모차 (바퀴는 걸을 때 굴러간다)
  const PRAM_BACK = '<svg viewBox="0 0 160 156"><path d="M24 86 Q22 28 84 22 L100 26 Q66 44 58 86Z" fill="#9C86D8"/><path d="M128 84 L146 44 L156 44" stroke="#8C99AB" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // 앞 겹: 덮개(알 위쪽을 감싼다) + 바구니
  const PRAM_FRONT = '<svg viewBox="0 0 160 156"><path d="M18 88 Q14 20 82 16 Q94 16 102 22 Q66 40 58 88Z" fill="#C9B8FF" stroke="#8F7BE0" stroke-width="3" stroke-linejoin="round"/><path d="M28 84 Q26 36 76 22 M42 86 Q42 46 90 20" stroke="#B39AF0" stroke-width="2.2" fill="none"/><path d="M102 22 Q66 40 58 88" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7"/><path d="M22 84 H138 Q136 120 100 124 H60 Q24 120 22 84Z" fill="#FFC7D9" stroke="#E5679A" stroke-width="3"/><path d="M28 94 H132" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/><path d="M80 104 c-5 -5 -9 -1 -5 3 l5 5 5 -5 c4 -4 0 -8 -5 -3z" fill="#fff"/><path d="M48 124 L44 132 M112 124 L116 132" stroke="#8C99AB" stroke-width="4" stroke-linecap="round"/>' + [44, 116].map(x => `<g class="wheel" style="transform-origin:${x}px 140px"><circle cx="${x}" cy="140" r="13" fill="#fff" stroke="#6E7A8C" stroke-width="4"/><path d="M${x - 9} 140 H${x + 9} M${x} 131 V149" stroke="#AEB9C8" stroke-width="2.4"/><circle cx="${x}" cy="140" r="3" fill="#6E7A8C"/></g>`).join('') + '</svg>';
  // 도트 소품(알 둥지·유모차·담요·이불): 용 + 도트가 켜져 있을 때만 그림 파일로 바꾼다
  const pxp = () => Art.pixHas(S.kind);
  const pxImg = (n, vb, x, y, w, h, clip) => `<svg viewBox="${vb}" aria-hidden="true">${clip ? `<clipPath id="pc-${n}"><path d="${clip}"/></clipPath>` : ''}<image href="img/room/nest/${n}.webp?v=${VERSION.slice(1)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"${clip ? ` clip-path="url(#pc-${n})"` : ''}/></svg>`;
  const fanH = () => pxp() ? '<svg viewBox="0 0 160 156" aria-hidden="true"><g class="fanw" style="transform-origin:30% 80%"><image href="img/room/nest/fan.webp?v=' + VERSION.slice(1) + '" x="78" y="6" width="72" height="72"/></g><g fill="#9CC8FF"><rect x="58" y="48" width="12" height="4"/><rect x="50" y="58" width="14" height="4"/><rect x="56" y="68" width="10" height="4"/></g></svg>' : EGG_FAN;
  const nestB = (lv) => pxp() ? pxImg('n' + lv, '0 -35 200 125', 25, -35, 150, 125) : (NEST_BACK[lv] || '');
  const nestF = (lv) => pxp() ? pxImg('n' + lv, '0 -35 200 125', 25, -35, 150, 125, 'M0 27H200V90H0Z') : (NEST_FRONT[lv] || '');
  const canopyH = () => pxp() ? pxImg('canopy', '0 0 200 150', 0, 0, 200, 150) : NEST_CANOPY;
  const blanketH = () => pxp() ? pxImg('blanket', '0 0 160 156', 24, 100.6, 112, 47.4) : EGG_BLANKET;
  const quiltH = () => pxp() ? pxImg('quilt', '0 0 120 52.3', 0, 0, 120, 52.3) : QUILT;
  const pramB = () => pxp() ? pxImg('pram', '0 0 160 156', 10, 12, 140, 138) : PRAM_BACK;
  const pramF = () => pxp() ? pxImg('pram', '0 0 160 156', 10, 12, 140, 138, 'M0 66H160V156H0Z') : PRAM_FRONT;
  function placeOutPet(i, instant) {
    // 친구는 제자리에서 걷고, 풍경 세 겹이 서로 다른 속도로 뒤로 지나간다
    const p = Math.max(0, Math.min(1, i / (OUT.n - 1)));
    $('stage-bg').querySelectorAll('.wl').forEach(L => {
      const f = Scene.WALK_F[L.classList[1]];
      if (instant) L.style.transition = 'none';
      L.style.transform = `translateX(${(-p * (f - 1) / f * 100).toFixed(3)}%)`;
      if (instant) { void L.offsetWidth; L.style.transition = ''; }
    });
  }
  function outReact(mood, anim) {
    drawOutPet(mood); const p = $('opet'); p.classList.remove('hop', 'shake', 'walking', 'wobble', ...ACT_CLS); emoLock.out = Date.now(); if (anim && S.stage <= 2) anim = 'wobble'; if (anim) { void p.offsetWidth; p.classList.add(anim); }
    clearTimeout(outReact.t); outReact.t = setTimeout(() => drawOutPet('idle'), 1500);
  }
  function nextQ(q0) {
    cur = q0 || (OUT.type === 'sew' ? Prob.themed(SEW_STEPS[OUT.step][2]) : nextQ0());
    const U = Prob.UNITS[cur.unit];
    const tag = $('qtag'); tag.textContent = `${U.sem}학기 · ${U.name}`; tag.classList.toggle('s1', U.sem === 1);
    $('qfig').innerHTML = cur.fig; $('qtext').innerHTML = cur.q;
    $('qtext').classList.toggle('long', cur.q.replace(/<[^>]+>/g, '').length > 34 || !!cur.fig);
    const box = $('choices'); box.innerHTML = ''; box.className = 'choices' + (cur.choices.length === 3 ? ' three' : '');
    cur.choices.forEach(c => { const b = document.createElement('button'); b.className = 'ch' + (cur.txt ? ' txt' : ''); b.innerHTML = c; b.onclick = () => answer(b, c); box.appendChild(b); });
    const qc = $('qcard'); qc.classList.remove('in'); void qc.offsetWidth; qc.classList.add('in');
    cur.teach = null; if (OUT.type === 'walk' || OUT.type === 'cook' || OUT.type === 'sew') { maybeTeach(cur, OUT.type === 'sew'); if (cur.teach) setTimeout(() => { if (OUT && (OUT.type === 'walk' || OUT.type === 'cook' || OUT.type === 'sew') && cur && !lock) speak('out', TEACH_SAY[S.kind](cur.teach)); }, 500); }
    qc.classList.toggle('retry', !!cur.retry); qc.classList.toggle('review', (!!cur.review || !!cur.teach) && !cur.retry);
    let qb = qc.querySelector('.qbadge'); if (!qb) { qb = document.createElement('span'); qb.className = 'qbadge'; qc.appendChild(qb); } qb.textContent = cur.retry ? '한 번 더! 비슷한 문제' : cur.teach ? '친구를 도와줘요' : cur.sp ? '기억나요? 며칠 전 문제' : '다시 만난 문제';
    if (S.walkBare && OUT.type === 'walk' && S.stage >= 3 && !cur.retry && !cur.review && OUT.step % 2 === 0) setTimeout(() => {
      if (!OUT || OUT.type !== 'walk') return; const rain = S.walkBare === 'umbrella', talk = level() === 'talk';
      speak('out', talk ? pick(rain ? ['으으… 비 맞아서 다 젖었어. 우산 쓸걸…', '옷이 축축해서 추워… 부들부들.', '비가 자꾸 와… 우산 없어서 싫어.'] : ['으으 추워… 목도리 할걸 그랬어.', '덜덜덜… 바람이 너무 차가워.', '코가 시려워… 빨리 가자.']) : (rain ? '(비에 젖어 부들부들…)' : '(덜덜… 추워요)'));
      drawOutPet('sad'); setTimeout(() => { if (OUT && OUT.type === 'walk') drawOutPet(); }, 2200);
    }, 900);
    if (cur.retry) setTimeout(() => speak('out', RETRY_SAY()), 150); else if (cur.review) setTimeout(() => speak('out', REVIEW_SAY(cur)), 400);
    lock = false; renderOut(); save();
    if (!cur.retry && !cur.review && !cur.teach && level() === 'talk' && Math.random() < .2) setTimeout(() => { if (!lock) speak('out', lineFrom(LINES[S.kind].talk.unit[cur.unit], 'u' + cur.unit), { silent: true }); }, 700);
  }
  // 요리·재봉은 동작 애니메이션이 끝난 뒤에 말한다 (넣기도 전에 '넣었다'고 하지 않게)
  // 반짝 조각이 떠오르는 효과
  function shardFx(host) {
    if (!host) return; const s = document.createElement('div'); s.className = 'shardfx';
    s.innerHTML = PX ? psvg('star', 40, 40) : '<svg viewBox="0 0 40 40"><path d="M20 2 L27 15 L38 18 L29 27 L31 38 L20 32 L9 38 L11 27 L2 18 L13 15Z" fill="#FFF3B0" stroke="#F2C75C" stroke-width="2" stroke-linejoin="round"/><path d="M14 16 L20 8 L22 18Z" fill="#fff" opacity=".8"/></svg>';
    host.appendChild(s); setTimeout(() => s.remove(), 1600);
  }
  function oSay(t) { if (OUT.type === 'walk') { speak('out', t); return; } OUT.say = t; $('obubble').classList.add('hide'); }
  function sayLater() { if (OUT.say && OUT.step < OUT.n) speak('out', OUT.say); OUT.say = null; }
  function answer(btn, c) {
    if (lock) return; lock = true;
    const ok = c === cur.ans; const st = S.stats[cur.unit] || (S.stats[cur.unit] = { c: 0, w: 0 });
    S.total++; rec(cur.unit, ok, cur); const all = [...$('choices').children];
    if (ok) {
      btn.classList.add('ok'); all.forEach(b => b !== btn && b.classList.add('dim'));
      st.c++; S.correct++; S.today++; S.combo++; S.best = Math.max(S.best, S.combo);
      const bonus = S.combo % 5 === 0 ? 1 : 0; S.candy += 1 + bonus; S.xp += 1 + bonus;
      const big = S.combo === 3 || S.combo === 5 || S.combo === 10 || (S.combo > 10 && S.combo % 5 === 0);
      if (big) { Snd.combo(); oSay(line(S.combo === 3 ? 'c3' : S.combo === 5 ? 'c5' : 'c10')); const cw = $('hud-combo-wrap'); cw.classList.remove('hot'); void cw.offsetWidth; cw.classList.add('hot'); }
      else { Snd.ok(); oSay(line(OUT.type === 'walk' ? 'walkOk' : OUT.type === 'sew' ? 'sewOk' : 'cookOk')); }
      if (cur.retry || cur.review) { gainShard(cur, cur.retry ? 'retry' : 'review'); OUT.win = (OUT.win || 0) + 1; oSay(WIN_SAY()); shardFx($('ofx')); }
      if (cur.teach) { S.candy += 1; S.teach = (S.teach || 0) + 1; S.log.push({ e: 'teach', u: cur.unit }); if (dayCap('teach', 3)) addFriend(2); oSay(TEACH_OK[S.kind]); }
      outReact('happy', 'hop'); sparks($('ofx'), S.combo >= 5 ? 16 : 10);
    } else {
      btn.classList.add('no'); all.forEach(b => { if (b.innerHTML === cur.ans) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); });
      st.w++; S.combo = 0;
      if (!S.review.some(r => r.unit === cur.unit && r.type === cur.type)) S.review.push({ unit: cur.unit, type: cur.type, due: S.total + R(3, 6) });
      if (S.review.length > 12) S.review.shift();
      Snd.no(); outReact('sad', 'shake');
      // 처음 틀렸으면: 정답을 보여 주고, 같은 유형 다른 숫자로 바로 한 번 더 (단계는 그대로)
      const again = !cur.retry ? Prob.again(cur, OUT.type === 'sew' ? SEW_STEPS[OUT.step][2] : null) : null;
      if (again) { speak('out', level() === 'talk' ? `정답은 ${cur.ans}였어. 괜찮아!` : line('no', { a: cur.ans })); save(); setTimeout(() => { if ($('scr-out').classList.contains('on')) nextQ(again); }, 2300); return; }
      oSay(cur.retry ? (level() === 'talk' ? `정답은 ${cur.ans}! 괜찮아, 다음에 또 만나면 꼭 이기자.` : line('no', { a: cur.ans })) : line(OUT.type === 'walk' ? 'walkNo' : OUT.type === 'sew' ? 'sewNo' : 'cookNo', { a: cur.ans }));
    }
    OUT.res[OUT.step] = ok; OUT.step++; if (OUT.type !== 'walk') OUT.anim = true; // 답을 고른 순간부터 애니메이션이 끝날 때까지 단계 이름을 바꾸지 않는다
    save(); renderOut();
    if (OUT.type === 'sew' && !ok) {
      const miss = OUT.res.filter(r => r === false).length;
      if (miss >= SEW_FAIL) { OUT.lost = true; setTimeout(sewFail, 2000); return; }
      setTimeout(() => { if (OUT && !OUT.lost) toast('한 문제만 더 틀리면 <b>옷이 엉망이 돼요!</b>', 2600); }, 1400);
    }
    if (OUT.type === 'walk' && !ok) {
      const miss = OUT.res.filter(r => r === false).length;
      if (miss >= WALK_LOST) { OUT.lost = true; setTimeout(walkLost, 2400); return; }
      if (miss === WALK_LOST - 1) setTimeout(() => { if (OUT && !OUT.lost) speak('out', level() === 'talk' ? '어? 길이 헷갈려… 한 번 더 틀리면 길을 잃을 것 같아!' : '(두리번두리번… 길이 헷갈리나 봐요)'); toast('한 문제만 더 틀리면 <b>길을 잃어요!</b>', 2600); }, 1400);
    }
    setTimeout(advance, ok ? 1300 : 2400);
  }
  function advance() {
    if (!$('scr-out').classList.contains('on')) return;
    if (OUT.type === 'sew') {
      const st = SEW_STEPS[OUT.step - 1]; placeCookFx(); OUT.anim = true;
      $('step-label').textContent = `${OUT.step}. ${st[0]}`;
      const T = CookFX.sew($('cook-fx'), st[1], OUT.res[OUT.step - 1]);
      setTimeout(() => { OUT.fill++; const pc = $('sew-piece'); if (pc) pc.className = 's' + OUT.fill; Snd.pop(); }, T * .6);
      setTimeout(() => {
        OUT.anim = false; renderOut(); sayLater();
        if (OUT.step >= OUT.n) { Snd.level(); outReact('happy', 'hop'); const pc = $('sew-piece'); if (pc) pc.classList.add('done'); setTimeout(finishOut, 2600); }
        else nextQ();
      }, T);
      return;
    }
    if (OUT.type === 'cook') {
      // 방금 푼 단계의 동작을 보여 준 뒤 그릇을 채우고 다음 단계로
      const F = FOODS[OUT.id], st = F.steps[OUT.step - 1]; placeCookFx();
      OUT.anim = true; $('step-label').textContent = `${OUT.step}. ${st[0]}`;
      const T = CookFX.play($('cook-fx'), $('stage-bg'), st[1], st[2], F.color, OUT.res[OUT.step - 1]);
      // 재료가 그릇에 닿는 순간에 내용물이 늘어난다
      if (ADDS.includes(st[1])) setTimeout(() => { OUT.fill++; setFill(); Snd.pop(); }, T * CookFX.land(st[1]));
      setTimeout(() => {
        OUT.anim = false; renderOut(); sayLater();
        if (OUT.step >= OUT.n) { Snd.level(); outReact('happy', 'hop'); OUT.anim = true; $('step-label').textContent = '완성!'; setTimeout(() => speak('out', level() === 'talk' ? fillJo(pick(['우와, {x} 완성! 냄새 좋다~', '{x} 다 됐다! 진짜 맛있겠다.', '짠! {x} 완성이야!']), '{x}', FOODS[OUT.id].name) : line('happy')), 500); setTimeout(finishOut, CookFX.done($('cook-fx'), Scene.food(OUT.id))); }
        else nextQ();
      }, T);
    } else {
      placeOutPet(Math.min(OUT.step, OUT.n - 1)); const p = $('opet'); p.classList.remove('walking'); void p.offsetWidth; if (S.stage >= 3) p.classList.add('walking');
      const P = PLACES[OUT.id];
      if (OUT.step === 3 || OUT.step === OUT.n) {
        const cand = P.finds.filter(k => !S.items.includes(k) && !OUT.finds.includes(k));
        const pw = perkLv('walk'), f = OUT.step === 3 ? cand[0] : cand[0] && Math.random() < .5 + pw * .15 ? cand[0] : null;
        if (f) { OUT.finds.push(f); S.items.push(f); setTimeout(() => { speak('out', line('find', { x: ITEMS[f].name })); Snd.combo(); sparks($('ofx'), 12); }, 1200); }
        else if (OUT.step === 3) { S.candy += 3; setTimeout(() => speak('out', level() === 'talk' ? '반짝반짝! 별사탕 세 개를 주웠어!' : line('find')), 1200); }
      } else if (Math.random() < .5) setTimeout(() => speak('out', `<span style="color:#7A6283">(${pick(P.sights)})</span>`, { silent: true }), 1200);
      setTimeout(() => { if (OUT.step >= OUT.n) neighborScene(finishOut); else nextQ(); }, OUT.step === 3 ? 2400 : 1300);
    }
  }
  function finishOut() {
    const good = OUT.res.filter(Boolean).length; let gets = [];
    const o = OUT;
    if (o.type === 'sew') {
      const I = ITEMS[o.id], first = !S.items.includes(o.id); if (first) S.items.push(o.id);
      addFriend(3); S.log.push({ e: 'sew', id: o.id, good }); const pks = perkLv('sew') * 2; if (pks) S.candy += pks;
      $('res-art').innerHTML = Art.wearIcon(o.id, S.kind);
      $('res-title').innerHTML = `${I.name} 완성!`;
      $('res-line').innerHTML = level() === 'talk' ? pick(['우와, 내 옷이야? 빨리 입어 보고 싶어!', '한 땀 한 땀 정성이 느껴져. 고마워!']) : L3('care');
      $('res-gets').innerHTML = [`맞힌 문제 ${good} / ${o.n}`, first ? `${I.name} +1` : '한 벌 더 만들었어요', ...(pks ? [`대칭 재봉사 별사탕 +${pks}`] : [])].map(g => `<span>${g}</span>`).join('');
      $('res-btns').innerHTML = `<button class="btn big primary" id="rb-wear">바로 입혀 주기</button><button class="btn" id="rb-home">옷장에 넣기</button>`;
      overlay('ov-result', true);
      $('rb-wear').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(() => { initWear(); if (S.stage >= 3) S.wear[I.slot] = o.id; save(); renderHome(); react('happy', 'hop'); speak('home', level() === 'talk' ? fillJo(lineFrom(TASTE_LINE[S.kind].acc[(TASTE[S.kind].acc || {})[o.id] || 'like'], 'ta'), '{x}', I.name) : L3('care')); }); };
      $('rb-home').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(); };
      save(); return;
    }
    if (o.type === 'cook') {
      const stars = good >= 5 ? 3 : good >= 3 ? 2 : 1;
      { const a = fq(o.id); S.foods[o.id] = (S.foods[o.id] || 0) + 1; a.push({ s: stars, t: gnow() }); } const pk = perkLv('cook'); if (pk) S.candy += pk; S.asleep = false; addNeed('full', -5); addNeed('mood', 5); if (dayCap('cook', 2)) addFriend(3);
      S.log.push({ e: 'cook', id: o.id, stars, good }); if (o.id === 'bdcake') partyProgress('cake');
      $('res-art').innerHTML = Scene.food(o.id);
      $('res-title').innerHTML = `${FOODS[o.id].name} 완성! <span class="stars">${'★'.repeat(stars)}<span class="off">${'★'.repeat(3 - stars)}</span></span>`;
      $('res-line').innerHTML = line('cookDone');
      gets = [`맞힌 문제 ${good} / ${o.n}`, `${FOODS[o.id].name} +1`, ...(pk ? [`분수 요리사 별사탕 +${pk}`] : []), stars === 3 ? '✦ 특별히 맛있는 간식! 2일 반 동안 별 세 개가 유지돼요' : stars === 1 ? '별 하나: 배가 조금만 불러요 · 12시간 뒤 상해요' : '보통 맛 · 하루가 지나면 별이 하나 줄어요'].concat(o.win ? [`다시 해서 이긴 문제 ${o.win}개 ✦`] : []);
      $('res-btns').innerHTML = S.stage <= 2 ? `<button class="btn big primary" id="rb-home">냉장고에 넣기</button><span id="rb-feed" hidden></span>` : `<button class="btn big primary" id="rb-feed">지금 먹여 주기</button><button class="btn" id="rb-home">냉장고에 넣기</button>`;
      if (S.stage <= 2) $('res-line').innerHTML = '간식은 냉장고에 넣어 두었어요. 알을 깨고 나오면 같이 먹어요!';
      $('res-gets').innerHTML = gets.map(g => `<span>${g}</span>`).join('');
      overlay('ov-result', true);
      $('rb-feed').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(() => runAct('feed', o.id)); };
      $('rb-home').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(); };
    } else {
      const P = PLACES[o.id]; const first = !S.known.place[o.id]; const ts = TASTE[S.kind].place[o.id]; S.known.place[o.id] = ts;
      if (S.walkBare && !S.sick && Math.random() < .6) { S.sick = { lv: 3, felt: false, med: false }; S.needs.energy = Math.min(S.needs.energy, 20); setTimeout(() => toast(S.walkBare === 'umbrella' ? '비를 맞아서 <b>감기</b>에 걸린 것 같아요… 돌봐 주세요' : '추운 데 오래 있어서 <b>감기</b>에 걸린 것 같아요… 돌봐 주세요'), 1500); }
      const bareWalk = !!S.walkBare; S.walkBare = null;
      S.asleep = false; if (bareWalk) addNeed('mood', -10); addNeed('energy', -20); addNeed('clean', -15); addNeed('full', -12); addNeed('mood', ts === 'love' ? 25 : 12); if (dayCap('walk', 2)) addFriend(ts === 'love' ? 8 : 5);
      S.log.push({ e: 'walk', id: o.id, good, finds: o.finds.slice() }); const pkw = perkLv('walk'); if (pkw) S.candy += pkw;
      $('res-art').innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc());
      $('res-title').textContent = `${P.name} 도착!`;
      $('res-line').innerHTML = level() === 'talk' ? fillJo(lineFrom(TASTE_LINE[S.kind].place[ts], 'tp'), '{x}', P.name) : line('arrive');
      gets = [`맞힌 문제 ${good} / ${o.n}`, ...o.finds.map(f => `${ITEMS[f].name} 얻음`), ...(pkw ? [`눈썰미 탐험가 별사탕 +${pkw}`] : [])].concat(o.win ? [`다시 해서 이긴 문제 ${o.win}개 ✦`] : []);
      if (first) gets.push('처음 와 본 곳!');
      $('res-gets').innerHTML = gets.map(g => `<span>${g}</span>`).join('');
      $('res-btns').innerHTML = `<button class="btn big primary" id="rb-home">집으로 가기</button>`;
      overlay('ov-result', true);
      $('rb-home').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(); };
      fulfill('place', o.id, 'out');
    }
    save();
  }
  // 길을 잃음: 목적지에 가지 못하고, 이웃도 못 만나고, 가 보고 싶다던 바람도 이루지 못한다
  // 옷 만들기 실패: 천이 엉켜서 옷이 엉망이 된다 (옷은 생기지 않음)
  function sewFail() {
    if (!$('scr-out').classList.contains('on') || !OUT) return;
    const o = OUT, I = ITEMS[o.id], good = o.res.filter(Boolean).length, talk = level() === 'talk';
    const pc = $('sew-piece'); if (pc) pc.classList.add('torn'); outReact('sad', 'shake'); Snd.no();
    speak('out', talk ? pick(['앗, 천이 엉켜 버렸어… 옷이 엉망이 됐어.', '실이 꼬여서 옷이 이상해졌어… 다음엔 꼭 만들자!']) : '(으앙… 천이 엉켜 버렸어요)');
    S.log.push({ e: 'sewfail', id: o.id }); save();
    setTimeout(() => {
      if (!$('scr-out').classList.contains('on')) return;
      $('res-art').innerHTML = `<span class="sew-ruined">${Art.wearIcon(o.id, S.kind)}</span>`;
      $('res-title').textContent = '옷 만들기 실패…';
      $('res-line').innerHTML = talk ? pick([`${I.name}, 다음엔 꼭 예쁘게 만들자!`, '괜찮아, 다시 하면 잘 만들 수 있어!']) : '(시무룩… 다음에 다시 만들어요)';
      $('res-gets').innerHTML = [`맞힌 문제 ${good} / ${o.n}`, `틀린 문제 ${SEW_FAIL}개: ${I.name}${Prob.jo(I.name, '이').slice(I.name.length)} 엉망이 됐어요`, '옷장에서 다시 도전할 수 있어요'].map(g => `<span>${g}</span>`).join('');
      $('res-btns').innerHTML = '<button class="btn big primary" id="rb-home">집으로 가기</button>';
      overlay('ov-result', true);
      $('rb-home').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(); };
    }, 2200);
  }
  function walkLost() {
    if (!$('scr-out').classList.contains('on') || !OUT) return;
    const o = OUT, P = PLACES[o.id], good = o.res.filter(Boolean).length, talk = level() === 'talk';
    $('stage').classList.add('lost'); outReact('sad', 'shake'); Snd.no();
    speak('out', talk ? pick(['어? 여기가 어디지…? 길을 잃었나 봐.', '이 길이 아닌가 봐… 길을 잃었어.']) : '(두리번두리번… 길을 잃었어요)');
    S.walkBare = null; S.asleep = false; addNeed('energy', -10); S.log.push({ e: 'lost', id: o.id }); save();
    setTimeout(() => {
      if (!$('scr-out').classList.contains('on')) return;
      $('res-art').innerHTML = Art.draw(S.kind, S.stage, 'sad', showAcc());
      $('res-title').textContent = '길을 잃었어요…';
      $('res-line').innerHTML = talk ? pick([`${P.name}에는 못 갔어. 다음엔 길을 잘 찾아 보자!`, `${P.name} 가는 길, 다음엔 꼭 찾을 거야!`]) : '(시무룩… 집으로 돌아가요)';
      const gets = [`맞힌 문제 ${good} / ${o.n}`, `틀린 문제 ${WALK_LOST}개: ${P.name}에 도착하지 못했어요`, '이웃 친구도 만나지 못했어요'].concat(o.finds.length ? [`가는 길에 주운 것: ${o.finds.map(f => ITEMS[f].name).join(', ')}`] : []);
      $('res-gets').innerHTML = gets.map(g => `<span>${g}</span>`).join('');
      $('res-btns').innerHTML = '<button class="btn big primary" id="rb-home">집으로 가기</button>';
      overlay('ov-result', true);
      $('rb-home').onclick = () => { Snd.tap(); overlay('ov-result', false); backHome(); };
    }, 2400);
  }
  function backHome(then) { $('stage').classList.remove('lost'); if (nbs) { clearTimeout(nbs.t); nbs = null; $('nbw').style.display = 'none'; $('nbw').className = 'nbw'; } $('stage').classList.remove('meeting');
    enterHome('out');
    setTimeout(() => {
      if (canGrow()) levelUp(then);
      else if (then) then();
    }, 500);
  }
  $('btn-home').onclick = () => {
    Snd.tap(); const b = $('btn-home');
    if (!b.dataset.arm) { b.dataset.arm = '1'; b.textContent = '정말 갈까요?'; setTimeout(() => { delete b.dataset.arm; b.textContent = '← 집으로'; }, 2500); return; }
    delete b.dataset.arm; b.textContent = '← 집으로'; backHome();
  };

  // ---------- 자랐어요 ----------
  let afterLevel = null;
  function levelUp(then) {
    S.stage++; afterLevel = then || null; fixWishes(); if (S.stage >= 6 && !S.trait) S.trait = pickTrait(); save(); Snd.level();
    $('level-art').innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc());
    const la = $('level-art'); la.classList.remove('grow-in'); void la.offsetWidth; la.classList.add('grow-in');
    $('level-title').textContent = `${S.stage}단계 ${STAGE_NAME[S.kind][S.stage]}`;
    let msg = LV_MSG[S.kind][S.stage]; if (S.stage === 5) msg += '<br><small>이제 친구가 이야기를 들려줄 수 있어요.</small>';
    if (S.stage === 6 && S.trait) msg += `<br><small>${AREA_NAME[S.trait]} 문제를 많이 맞혀서 <b>${TRAIT_NAME[S.trait]}</b>가 생겼어요!</small>`; if (S.stage >= MAX_STAGE) msg += '<br><small>가장 높은 단계까지 다 자랐어요! 정말 잘했어요.</small>';
    $('level-line').innerHTML = msg; overlay('ov-level', true); S.log.push({ e: 'grow', stage: S.stage });
  }
  // ---------- 성장 기록: 1~10단계, 아직 못 간 단계는 실루엣 ----------
  function openGrow() {
    const cur = S.stage, nx = cur + 1, max = cur >= MAX_STAGE;
    $('gr-title').textContent = `${NM()}의 성장 기록`;
    $('gr-sub').innerHTML = max ? '가장 높은 10단계까지 다 자랐어요!' : `지금은 <b>${cur}단계 ${STAGE_NAME[S.kind][cur]}</b>예요. 문제를 맞힐수록 자라요!`;
    const cd = $('gr-conds'); cd.style.display = max ? 'none' : '';
    if (!max) cd.innerHTML = `<h4>${nx}단계가 되려면</h4>` + growChecks(nx).map(c => `<div class="grcond ${c.ok ? 'ok' : ''}"><span class="ck">${c.ok ? '✓' : ''}</span><span>${c.t}</span>${c.now && !c.ok ? `<small>${c.now}</small>` : ''}</div>`).join('');
    $('gr-fill').style.width = max ? '100%' : Math.max(4, (S.xp - STAGE_XP[cur]) / (STAGE_XP[nx] - STAGE_XP[cur]) * 100) + '%';
    let h = '';
    for (let st = 1; st <= MAX_STAGE; st++) {
      const got = st <= cur, now = st === cur, next = st === nx;
      const look = st >= 3 ? { wear: {}, tint: 'base', trait: S.trait || null } : null;
      h += `<div class="grc ${got ? 'got' : 'lock'} ${now ? 'now' : ''} ${next ? 'next' : ''}">${now ? '<span class="grnow">지금</span>' : ''}
        <span class="grart">${got ? Art.draw(S.kind, st, 'happy', look) : '<span class="grq">?</span>'}</span>
        <b>${st}단계</b><small>${got || next ? STAGE_NAME[S.kind][st] : '???'}</small></div>`;
    }
    $('gr-grid').innerHTML = h; overlay('ov-grow', true);
    $('ov-grow').querySelector('.sheet').scrollTop = 0;
  }
  $('btn-grow').onclick = () => { Snd.tap(); poked(); openGrow(); };
  $('btn-level').onclick = () => {
    Snd.tap(); overlay('ov-level', false); renderHome(); react('happy', 'hop');
    if (canGrow()) { setTimeout(() => levelUp(afterLevel), 400); return; }
    if (afterLevel) { const f = afterLevel; afterLevel = null; setTimeout(f, 300); }
    const ps = pendingStory(); if (ps != null && ps >= 0) setTimeout(() => toast('친구 수첩에 <b>새 이야기</b>가 열렸어요!'), 800);
  };

  // ---------- 이야기 ----------
  // 수첩에 보이는 순서(우정 단계 순). i는 STORY 배열 번호(저장용)
  const storyOrder = () => STORY[S.kind].map((s, i) => i).sort((a, b) => STORY[S.kind][a].lv - STORY[S.kind][b].lv || a - b);
  function playStory(i) {
    const st = STORY[S.kind][i]; let k = 0;
    $('story-title').textContent = `이야기 ${storyOrder().indexOf(i) + 1} · ${st.title}`;
    $('story-art').innerHTML = Art.draw(S.kind, S.stage, 'idle', showAcc());
    const showLine = () => { $('story-text').textContent = st.lines[k]; Snd.babble(1, S.kind); };
    showLine(); overlay('ov-story', true);
    $('ov-story').onclick = () => {
      k++; if (k < st.lines.length) { showLine(); if (k === st.lines.length - 1) $('story-art').innerHTML = Art.draw(S.kind, S.stage, 'happy', showAcc()); return; }
      overlay('ov-story', false);
      if (!S.seen.includes(i)) { S.seen.push(i); addFriend(5); S.log.push({ e: 'story', i }); save(); }
      hud(); if ($('ov-book').classList.contains('on')) openBook(); else react('happy', 'hop');
    };
  }

  // ---------- 친구 수첩 ----------
  function bondBook() {
    const F = (S.firsts || []).slice().reverse(), n = togetherDays(), nx = ANNIV.find(m => m > n);
    const mem = `<div class="book-sec mem-sec"><h4>추억 앨범 <small>만난 지 ${n}일째</small></h4>${F.length ? `<div class="mem-list">${F.map(f => `<div class="mem ${/^d\d+$/.test(f.k) ? 'anniv' : ''}"><span class="mem-ic">${/^d\d+$/.test(f.k) ? '♥' : FIRST_IC[f.k] || '♥'}</span><b>${firstTitle(f.k)}</b><small>${f.d || '예전에'}</small></div>`).join('')}</div>` : '<p class="sub">처음 함께한 순간들이 여기에 모여요</p>'}${nx ? `<p class="sub mem-next">다음 기념일: 만난 지 <b>${nx}일</b> (${nx - n}일 남았어요)</p>` : ''}</div>`;
    const c = pcNow(), mx = Math.max(1, ...Object.keys(PERS).map(k => (c[k] || 0) * PERS[k].w));
    const pers = `<div class="book-sec pers-sec"><h4>성격</h4>${S.pers ? `<p class="pers-line"><b>${PERS[S.pers].n}</b> · ${PERS[S.pers].d} 생긴 성격이에요</p>` : `<p class="sub">${S.stage < 5 ? '말을 하게 되면' : '조금 더 함께 지내면'} 어떻게 키웠는지에 따라 성격이 생겨요</p>`}
      <div class="pers-bars">${Object.keys(PERS).map(k => `<div class="pb ${S.pers === k ? 'on' : ''}"><span>${PERS[k].n}</span><i><b style="width:${Math.round((c[k] || 0) * PERS[k].w / mx * 100)}%"></b></i><small>${PERS[k].act}</small></div>`).join('')}</div></div>`;
    const learned = Object.keys(TRICK).filter(trickKnown).length;
    const trick = `<div class="book-sec trick-sec"><h4>재주 <small>${learned} / ${Object.keys(TRICK).length}</small></h4><p class="sub">${S.stage < 4 ? '4단계가 되면 재주를 배울 수 있어요. ' : ''}손가락 동작을 여러 번 하면 조금씩 배워요. 다 배운 재주는 놀러 온 이웃에게 자랑해요</p>
      <div class="trick-grid">${Object.keys(TRICK).map(k => { const m = Math.min(TRICK_NEED, (S.tricks || {})[k] || 0); return `<div class="trk ${m >= TRICK_NEED ? 'got' : ''}"><b>${TRICK[k].n}</b><small>${TRICK[k].how}</small><span class="dots">${'●'.repeat(m)}${'○'.repeat(TRICK_NEED - m)}</span></div>`; }).join('')}</div></div>`;
    return mem + pers + trick;
  }
  function openBook() {
    const tn = { love: '좋아해', like: '괜찮아', hate: '별로래' };
    const sec = (title, type, ids, nameOf, artOf) => `<div class="book-sec"><h4>${title}</h4><div class="book-items">${ids.map(id => { const k = S.known[type][id]; return `<span class="bi ${k ? '' : 'unk'}"><span class="bic">${artOf(id)}</span>${k ? nameOf(id) : '???'}${k ? `<em class="${k}">${tn[k]}</em>` : ''}</span>`; }).join('')}</div></div>`;
    const stories = storyOrder().map((i, n) => {
      const s = STORY[S.kind][i];
      const open = S.flv >= s.lv && S.stage >= 5;
      return `<button class="story-btn ${open ? '' : 'lock'}" data-i="${i}" ${open ? '' : 'disabled'}><span>이야기 ${n + 1} · ${open ? s.title : '???'}</span><small>${open ? (S.seen.includes(i) ? '다시 듣기' : '새 이야기!') : S.stage < 5 ? '말을 하게 되면' : `우정 ${s.lv}단계`}</small></button>`;
    }).join('');
    $('book-title').textContent = `${NM()}의 수첩`;
    $('book-body').innerHTML =
      sec('좋아하는 간식', 'food', FOOD_IDS(), id => FOODS[id].name, id => Scene.food(id)) +
      sec('좋아하는 장소', 'place', Object.keys(PLACES), id => PLACES[id].name, () => ICON.walk.replace(/#fff/g, '#55C3A3')) +
      sec('좋아하는 옷과 장식', 'acc', Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'acc'), id => ITEMS[id].name, id => Art.wearIcon(id, S.kind)) +
      `<div class="book-sec"><h4>산책길 이웃</h4><div class="book-items">${Object.keys(NEIGH).map(k => { const N = NEIGH[k], n = (S.nb || {})[N.id] || 0; return `<span class="bi ${n ? '' : 'unk'}"><span class="bic">${NB_ART[N.id]}</span>${n ? N.name : '???'}${n ? `<em class="love">${nbHearts(n)}</em>` : `<em>${PLACES[k].name}</em>`}</span>`; }).join('')}</div></div>` +
      `<div class="book-sec"><h4>그림책</h4><div class="book-items">${Object.keys(BOOKS).map(id => { const has = ownBooks().includes(id), n = (S.read || {})[id] || 0; return `<span class="bi ${has ? '' : 'unk'}">${has ? BOOKS[id].title : '???'}${n ? `<em class="like">${n}번 읽음</em>` : ''}</span>`; }).join('')}</div></div>` +
      `<div class="book-sec"><h4>이야기</h4>${stories}</div>` +
      `<div class="book-sec badge-sec"><h4>단원 배지 <small>${Object.values(S.badges || {}).filter(t => t > 0).length} / 11 · 금 ${Object.values(S.badges || {}).filter(t => t === 3).length}</small></h4>
        <p class="sub badge-help">동: 5문제 맞히기 · 은: 15문제 + 최근 5문제 중 4개 · 금: 30문제 + 최근 5문제 모두 정답</p>
        <div class="badge-grid">${Object.keys(Prob.UNITS).map(u => { const t = (S.badges || {})[u] || 0, U = Prob.UNITS[u]; return `<div class="ubadge t${t}"><span class="medal"><b>${BADGE_SYM[u] || '?'}</b></span><span class="bn">${U.name}</span><small>${U.sem}학기 · ${t ? TIER[t] : '아직'}</small></div>`; }).join('')}</div>
        ${perkHTML()}
        ${S.trait ? `<p class="trait-line">${NM()}의 특성: <b>${TRAIT_NAME[S.trait]}</b> (${AREA_NAME[S.trait]})</p>` : S.stage < 6 ? '<p class="trait-line">6단계가 되면 많이 맞힌 문제에 따라 특별한 무늬가 생겨요</p>' : ''}</div>` +
      growthHTML() +
      `<div class="book-sec"><h4>같이 이겨 낸 문제 <small>반짝 조각 ${S.shards || 0}개</small></h4>${(S.win || []).length ? `<div class="win-list">${S.win.slice(0, 8).map(w => `<div class="win"><span class="win-u">${(Prob.UNITS[w.u] || { name: '' }).name}</span><span class="win-q">${w.q}</span><small>${w.how === 'review' ? '다시 만나 이김' : '다시 해서 맞힘'} · ${w.d}</small></div>`).join('')}</div>` : '<p class="sub">틀린 문제를 다시 풀어 맞히면 여기에 모여요</p>'}</div>` +
      bondBook() +
      `<div class="book-sec"><h4>함께한 기록</h4><div class="book-items"><span class="bi">만난 지 ${togetherDays()}일째</span><span class="bi">함께한 날 ${S.days}일</span><span class="bi">맞힌 문제 ${S.correct}개</span><span class="bi">최고 연속 ${S.best}번</span><span class="bi">우정 ${S.flv}단계</span></div></div>`;
    $('book-body').querySelectorAll('.story-btn:not(.lock)').forEach(b => b.onclick = () => { Snd.tap(); playStory(+b.dataset.i); });
    { const bb = $('book-body'), w = [...bb.querySelectorAll('.book-sec')].find(e => e.querySelector('h4') && e.querySelector('h4').textContent.startsWith('같이 이겨 낸')); if (w) bb.prepend(w); const bg = bb.querySelector('.badge-sec'), gs = bb.querySelector('.grow-sec'); if (gs) bb.prepend(gs); if (bg) bb.prepend(bg); ['.trick-sec', '.pers-sec', '.mem-sec'].forEach(s => { const x = bb.querySelector(s); if (x) bb.prepend(x); }); bb.scrollTop = 0; }
    overlay('ov-book', true);
  }
  $('btn-book').onclick = () => { Snd.tap(); poked(); openBook(); };

  // ---------- 꾸미기 ----------
  let tab = 'acc';
  function openCloset(t) {
    tab = t || tab;
    document.querySelectorAll('#closet-tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    const ids = Object.keys(ITEMS).filter(k => tab === 'shop' ? !S.items.includes(k) && !ITEMS[k].gift : ITEMS[k].kind === tab);
    if (tab === 'decor') setTimeout(() => { const g = $('item-grid'); if (g && !g.querySelector('.go-edit')) { const b = document.createElement('button'); b.className = 'btn big primary go-edit'; b.textContent = '방에서 직접 옮기며 꾸미기'; b.onclick = () => { Snd.tap(); overlay('ov-closet', false); enterEdit(); }; g.parentNode.insertBefore(b, g); } }, 0);
    else { const old = document.querySelector('.go-edit'); old && old.remove(); }
    $('closet-sub').innerHTML = tab === 'shop' ? `별사탕으로 주문할 수 있어요 · 가진 별사탕 <b>${S.candy}</b>개` : tab === 'acc' ? (S.stage < 3 ? '알에서 나오면 장식을 할 수 있어요' : '눌러서 친구에게 해 주세요') : '눌러서 방에 놓거나 치워요';
    $('item-grid').innerHTML = ids.length ? ids.map(k => {
      const I = ITEMS[k], own = S.items.includes(k), on = I.kind === 'acc' ? S.acc === k : (initRooms(), !!placedIn(k));
      let btn;
      if (tab === 'shop') btn = `<button class="btn ${S.candy >= I.price ? 'primary' : ''}" data-buy="${k}">별사탕 ${I.price}</button>`;
      else if (!own) btn = `<small style="color:#A893AE;text-align:center">${I.gift ? '생일 선물로<br>받아요' : '산책에서 찾거나<br>주문해요'}</small>`;
      else btn = `<button class="btn ${on ? '' : 'primary'}" data-use="${k}" ${I.kind === 'acc' && S.stage < 3 ? 'disabled' : ''}>${on ? (I.kind === 'acc' ? '벗기' : '치우기') : (I.kind === 'acc' ? '해 주기' : '놓기')}</button>`;
      return `<div class="item ${own || tab === 'shop' ? '' : 'lock'} ${on && tab !== 'shop' ? 'on' : ''}"><span class="ia">${Scene.item(k)}</span><b>${I.name}</b>${btn}</div>`;
    }).join('') : '<p class="sub">모두 모았어요!</p>';
    $('item-grid').querySelectorAll('[data-use]').forEach(b => b.onclick = () => useItem(b.dataset.use));
    $('item-grid').querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buyItem(b.dataset.buy));
    overlay('ov-closet', true);
  }
  document.querySelectorAll('#closet-tabs .tab').forEach(b => b.onclick = () => { Snd.tap(); openCloset(b.dataset.tab); });
  function useItem(k) {
    const I = ITEMS[k]; Snd.tap();
    if (I.kind === 'acc') {
      if (S.acc === k) S.acc = null;
      else {
        S.acc = k; const ts = TASTE[S.kind].acc[k]; const first = !S.known.acc[k]; S.known.acc[k] = ts;
        if (first) addFriend(ts === 'love' ? 6 : 2);
        overlay('ov-closet', false); renderHome(); react(ts === 'hate' ? 'sad' : 'happy', ts === 'hate' ? 'shake' : 'hop');
        speak('home', level() === 'talk' ? fillJo(lineFrom(TASTE_LINE[S.kind].acc[ts], 'ta'), '{x}', I.name) : (ts === 'hate' ? line('no') : line('ok')));
        S.log.push({ e: 'wear', id: k }); save(); return;
      }
    } else {
      initRooms(); const where = placedIn(k);
      if (where) delete S.place[where][k]; else { S.place.main[k] = Scene.clampPos(k, ...(Scene.DEF_POS[k] || (Scene.layerOf(k) === 'wall' ? [500, 250] : [500, 600]))); S.log.push({ e: 'decor', id: k }); }
      syncDecor();
    }
    save(); renderHome(); openCloset();
  }
  function buyItem(k) {
    const I = ITEMS[k];
    if (S.candy < I.price) { toast(`별사탕이 ${I.price - S.candy}개 더 필요해요. 나들이에서 문제를 풀어 모아요!`); return; }
    S.candy -= I.price; S.items.push(k); Snd.combo(); toast(`<b>${I.name}</b>${bat(I.name) ? '이' : '가'} 도착했어요!`); save(); hud(); openCloset(I.kind === 'acc' ? 'acc' : 'decor');
  }
  $('btn-closet').onclick = () => { Snd.tap(); poked(); openWardrobe(); };
  $('btn-shop').onclick = () => { Snd.tap(); poked(); openWardrobe('shop'); };

  // ---------- 일기 ----------
  // 일기: 5단계부터는 캐릭터마다 다른 말투로, 하루를 이야기처럼 풀어 쓴다 (같은 날은 항상 같은 글이 나오게 날짜로 문장을 고른다)
  const DIARY_SEED = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
  const euro = (w) => { const c = w.charCodeAt(w.length - 1), j = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); };
const cq = (c) => c.replace(/[.!?…]+$/, '');
  const eun = (w) => w + (bat(w) ? '은' : '는'), iga = (w) => w + (bat(w) ? '이' : '가'), gwa = (w) => w + (bat(w) ? '과' : '와');
  const DV = {
    // 구름: 느긋하고 몽글몽글, 말줄임표가 많다
    cloud: {
      open: ['오늘도 하늘이 포근했어…', '아침부터 폭신한 바람이 불었어.', '둥실둥실, 오늘 하루를 적어 볼게.'],
      conn: ['그리고… ', '또 ', '음, 그다음엔 ', ''],
      walk: (P) => [`너랑 ${P}에 산책을 갔어… 걷는 내내 몸이 둥실 떴어.`, `${P}까지 같이 걸었어. 구름 한 조각이 우리를 따라왔어.`],
      lost: (P) => `${P}에 가다가 길을 잃었어… 하늘에서 내려다보면 보였을 텐데. 다음엔 꼭 도착하자.`,
      find: (I) => [`길에서 ${obj(I)} 주웠어. 반짝이는 게 별 부스러기 같았어.`, `${iga(I)} 길에 놓여 있었어. 살며시 주워 왔어.`],
      cook: (F) => [`${obj(F)} 같이 만들었어. 달콤한 냄새가 방 안에 둥실 퍼졌어…`, `너랑 ${obj(F)} 만들었어. 폭신폭신 잘 됐어.`],
      love: (F) => `${eun(F)} 정말정말 맛있었어… 입안에서 구름처럼 녹았어.`, hate: (F) => `${eun(F)} 솔직히… 내 입맛엔 조금 아니었어. 비밀이야.`, eat: (F) => `${obj(F)} 먹었어. 배가 따뜻해졌어.`,
      allwish: '내 바람이 전부 이루어졌어. 오늘은 하늘 끝까지 맑았어…', wish: '내 바람을 하나 들어줬어. 고마워, 마음이 몽글몽글해졌어.',
      party: '오늘은 내 생일이었어! 케이크도 풍선도… 오래오래 간직할래.',
      help: (N) => `${N}의 부탁을 들어줬어. 이제 우리한테 이웃이 생겼어, 기뻐…`,
      read: (T, c) => `같이 「${T}」${Prob.hasBatchim(T) ? '을' : '를'} 읽었어… 읽고 나서도 ‘${cq(c)}’ 하는 생각이 둥실 떠다녔어.`,
      sew: (I) => `너랑 ${obj(I)} 만들었어. 내 옷이 생겼어… 포근해.`,
      tint: '물감 공방에서 새 색을 만들어 몸 색을 바꿨어. 하늘빛이 살짝 번진 것 같아.', plant: '텃밭에 씨앗을 심었어. 천천히, 천천히 자라겠지…', water: '물도 줬어. 비가 되어 내려 주는 기분이었어.',
      harvest: (I) => `${obj(I)} 거뒀어. 우리가 같이 키운 거야, 신기해…`, grow: '오늘은 내가 쑥 자랐어. 하늘이 조금 가까워졌어.',
      cry: (m) => m ? '누가 나를 세게 두드려서 비가 쏟아졌어… 그래도 살살 쓰다듬어 줘서 금방 갰어.' : '누가 나를 세게 두드려서 비가 쏟아졌어… 다음엔 살살 해 줘.',
      quiz: (n) => `오늘은 문제를 ${n}개나 맞혔어. 머릿속에 별이 ${n}개 뜬 것 같아.`,
      quiet: ['오늘은 조용히 떠다닌 하루였어. 이런 날도 좋아.', '바람이 잔잔해서 하루 종일 가만히 떠 있었어… 구름은 원래 그런 거야.'], close: ['내일도 같이 둥실 떠 있자…', '자, 이제 눈을 감을게. 내일 또 만나.']
    },
    // 토끼: 통통 튀고 느낌표가 많다
    bunny: {
      open: ['오늘은 일어나자마자 깡총깡총!', '앗, 오늘 있었던 일 다 쓸 거야!', '오늘 하루, 귀가 쫑긋 섰던 일들을 적어 보자!'],
      conn: ['그리고 또! ', '아, 맞다! ', '그다음엔 ', ''],
      walk: (P) => [`너랑 ${P}에 산책 갔다 왔어! 깡총깡총 뛰어서 갔더니 금방이었어!`, `${P}에 놀러 갔어! 구경할 게 많아서 귀가 쫑긋쫑긋했어!`],
      lost: (P) => `${P}에 가다가 길을 잃었어! 귀를 쫑긋 세워도 모르겠더라… 다음엔 꼭 도착할 거야!`,
      find: (I) => [`가다가 ${obj(I)} 주웠어! 보물 발견이야!`, `짠! 길에서 ${obj(I)} 찾았어! 나 눈이 좋지?`],
      cook: (F) => [`너랑 ${obj(F)} 만들었어! 반죽이 튀어서 코에 묻었지만 괜찮아!`, `${obj(F)} 만들었어! 냄새만 맡아도 발이 동동 굴러졌어!`],
      love: (F) => `${eun(F)} 진짜진짜 맛있었어! 한 입 먹고 그 자리에서 뛰어올랐다니까!`, hate: (F) => `${eun(F)} 으… 조금 별로였어. 쉿, 비밀이야!`, eat: (F) => `${obj(F)} 먹었어! 냠냠, 배불러!`,
      allwish: '내 바람을 전부 들어줬어! 오늘은 세상에서 제일 행복한 토끼야!!', wish: '내 바람을 들어줬어! 고마워, 하이파이브!',
      party: '오늘은 내 생일이었어! 케이크도, 풍선도, 고깔모자도! 평생 못 잊을 거야!',
      help: (N) => `${N}의 부탁을 들어줬어! 이제 이웃이 생겼어, 야호!`,
      read: (T, c) => `같이 「${T}」${Prob.hasBatchim(T) ? '을' : '를'} 읽었어! 다 읽고도 ‘${cq(c)}’ 하는 생각에 귀가 쫑긋쫑긋!`,
      sew: (I) => `너랑 ${obj(I)} 만들었어! 내 새 옷이야, 어때 어때?`,
      tint: '새 색 물감을 만들어서 몸 색을 바꿨어! 거울 보고 한참 빙글빙글 돌았어!', plant: '텃밭에 씨앗을 심었어! 얼른 자라라, 얼른!', water: '물도 줬어! 내일 쑥 자라 있을까?',
      harvest: (I) => `${obj(I)} 거뒀어! 우리가 키운 거야, 대단하지!`, grow: '나 오늘 쑥 자랐어! 키가 커졌다!',
      cry: (m) => m ? '누가 나를 막 두드려서 엉엉 울었어… 그래도 살살 쓰다듬어 줘서 금방 괜찮아졌어!' : '누가 나를 막 두드려서 엉엉 울었어… 다음엔 살살 해 줘!',
      quiz: (n) => `오늘 문제를 ${n}개나 맞혔어! 귀에서 반짝 소리가 났다니까!`,
      quiet: ['오늘은 조용한 하루였어. 심심하기도 했지만, 같이 있어서 좋았어!', '오늘은 별일이 없었어. 창밖만 보다가 하루가 갔어! 내일은 뭐 하고 놀까?'], close: ['내일도 깡총깡총 놀자!', '내일은 더 신나게 놀자! 내일 또 보자!']
    },
    // 강아지: 신나고 충직하고 꼬리 이야기가 많다
    puppy: {
      open: ['멍! 오늘도 너랑 함께라서 좋았어!', '꼬리를 붕붕 흔들면서 오늘을 적어 볼게!', '오늘 일기 쓸 거리가 엄청 많아, 멍!'],
      conn: ['그리고 또 ', '있잖아, ', '아 참, ', ''],
      walk: (P) => [`너랑 ${P}에 산책 갔어! 킁킁, 신나는 냄새가 가득했어. 꼬리가 멈추질 않았어!`, `${P}까지 같이 걸었어! 네 옆에서 걸으면 발걸음이 저절로 빨라져.`],
      lost: (P) => `${P}에 가다가 길을 잃었어… 코로 냄새를 따라가 봤는데 모르겠더라. 그래도 너랑 함께라서 무섭진 않았어!`,
      find: (I) => [`킁킁, 길에서 ${obj(I)} 찾았어! 내 코는 대단해!`, `땅에서 ${obj(I)} 주웠어! 너한테 제일 먼저 보여 줬어, 멍!`],
      cook: (F) => [`너랑 ${obj(F)} 만들었어! 맛있는 냄새에 침이 줄줄 났어.`, `${obj(F)} 같이 만들었어! 완성될 때까지 옆에서 얌전히 기다렸어. 칭찬해 줘!`],
      love: (F) => `${eun(F)} 너무너무 맛있었어! 꼬리가 헬리콥터처럼 돌았어!`, hate: (F) => `${eun(F)} 음… 별로였어. 그래도 네가 만들어 줬으니까 비밀로 할게!`, eat: (F) => `${obj(F)} 먹었어! 냠냠, 잘 먹었습니다 멍!`,
      allwish: '내 바람을 전부 들어줬어! 오늘은 세상에서 제일 행복한 강아지야, 멍멍!', wish: '내 바람을 들어줬어. 고마워! 오늘 꼬리가 두 배로 흔들렸어.',
      party: '오늘은 내 생일이었어! 케이크, 풍선, 고깔모자까지! 평생 잊지 않을 거야, 멍!',
      help: (N) => `${N}의 부탁을 들어줬어! 이제 이웃 친구가 생겼어, 멍멍!`,
      read: (T, c) => `같이 「${T}」${Prob.hasBatchim(T) ? '을' : '를'} 읽었어. 끝나고도 ‘${cq(c)}’ 하는 생각이 졸졸 따라다녔어, 멍!`,
      sew: (I) => `너랑 ${obj(I)} 만들었어! 내 새 옷이야, 냄새도 좋아!`,
      tint: '새 색 물감으로 몸 색을 바꿨어! 어때, 멋지지?', plant: '텃밭에 씨앗을 심었어! 잘 자라라고 옆에서 지켜봤어.', water: '텃밭에 물도 줬어! 내일 얼마나 자랐을까, 벌써 궁금해!',
      harvest: (I) => `${obj(I)} 거뒀어! 우리가 키운 거라 더 특별해!`, grow: '나 오늘 쑥 자랐어! 너한테 제일 먼저 말해 주고 싶었어!',
      cry: (m) => m ? '누가 나를 막 두드려서 엉엉 울었어… 그래도 살살 쓰다듬어 주니까 금방 꼬리가 올라갔어.' : '누가 나를 막 두드려서 엉엉 울었어… 다음엔 살살 해 줘, 멍.',
      quiz: (n) => `오늘 문제를 ${n}개나 맞혔어! 칭찬해 줘, 칭찬해 줘!`,
      quiet: ['오늘은 조용한 하루였어. 너랑 같이 있어서 그것만으로 좋았어, 멍!', '오늘은 특별한 일이 없었어. 그래도 네 옆에 누워 있으니까 마음이 따뜻했어, 멍.'], close: ['내일도 같이 놀자! 멍멍!', '자기 전에 한 번만 더 쓰다듬어 줘. 내일 또 보자!']
    },
    // 고양이: 도도하고 시큰둥한 척하지만 속마음이 새어 나온다
    kitty: {
      open: ['흠, 일기라니. 딱히 쓰고 싶었던 건 아니지만 적어 두지.', '오늘 있었던 일을 적어 둔다. 어디까지나 내가 기억하려고.', '별일 없었다고 쓰려다가, 생각해 보니 꽤 있었네.'],
      conn: ['그리고 ', '참, ', '그다음엔 ', ''],
      walk: (P) => [`${P}에 산책을 갔다. 네가 가자고 해서 따라간 거지, 내가 가고 싶었던 건 아니야. …근데 꽤 좋았어.`, `너랑 ${P}에 다녀왔다. 길가 햇볕이 따뜻해서 잠깐 졸 뻔했다.`],
      lost: (P) => `${P}에 가다가 길을 잃었다. 잃은 게 아니라 잠시 돌아간 거야. …다음엔 꼭 도착할 거다.`,
      find: (I) => [`길에서 ${obj(I)} 주웠다. 눈에 띄길래 한 번 챙겨 봤을 뿐이야.`, `${iga(I)} 떨어져 있었다. 내가 먼저 발견했으니까 내 거야.`],
      cook: (F) => [`${obj(F)} 만들었다. 네가 서툴러서 내가 지켜봐 준 거야. 결과는… 나쁘지 않았어.`, `너랑 ${obj(F)} 만들었다. 냄새가 좋아서 나도 모르게 골골거렸다. 못 들은 걸로 해.`],
      love: (F) => `${eun(F)} 맛있었다. …아니, 사실 아주 많이. 한 번 더 만들어 줘도 괜찮아.`, hate: (F) => `${eun(F)} 내 취향이 아니었다. 그래도 남기진 않았어, 네가 만들었으니까.`, eat: (F) => `${obj(F)} 먹었다. 나쁘지 않았어.`,
      allwish: '내 바람을 전부 들어줬다. …오늘만큼은 인정할게. 아주 행복한 하루였어.', wish: '내 바람을 들어줬다. 고맙다는 말은 한 번만 할 거야. 고마워.',
      party: '오늘은 내 생일이었다. 케이크도 풍선도 고깔모자도… 흠, 나쁘지 않았어. 아니, 아주 좋았어.',
      help: (N) => `${N}의 부탁을 들어줬다. 귀찮았지만… 이웃이 생겨서 나쁘지 않아.`,
      read: (T, c) => `같이 「${T}」${Prob.hasBatchim(T) ? '을' : '를'} 읽었다. 읽고 나서도 ‘${cq(c)}’ 하는 생각이 맴돌았다. …딱히 궁금한 건 아니고.`,
      sew: (I) => `너랑 ${obj(I)} 만들었다. 내 옷이 생겼다. 어울리는 건 당연하고.`,
      tint: '새 색 물감으로 몸 색을 바꿨다. 거울 앞에서 한참 봤다. …꽤 잘 어울렸어.', plant: '텃밭에 씨앗을 심었다. 잘 자랄지는 두고 볼 일이지.', water: '물도 줬다. 내일 얼마나 자랐는지, 궁금해서가 아니라 확인하는 거야.',
      harvest: (I) => `${obj(I)} 거뒀다. 우리가 키운 거라고 생각하면 조금 뿌듯하다.`, grow: '오늘 내가 자랐다. 당연한 일이지만 기분은 나쁘지 않아.',
      cry: (m) => m ? '누가 나를 막 두드려서 울고 말았다… 그래도 살살 쓰다듬어 줘서 용서해 줬다.' : '누가 나를 막 두드려서 울고 말았다. 다음엔 살살 해 줘.',
      quiz: (n) => `오늘 문제를 ${n}개나 맞혔다. 이 정도는 당연하지만… 칭찬해 줘도 돼.`,
      quiet: ['오늘은 조용한 하루였다. 창가에서 햇볕 쬐는 것도 나쁘지 않았어.', '별일 없는 하루였다. 그게 제일 좋은 하루라는 건… 나도 안다.'], close: ['…내일도 곁에 있어 줘. 아니, 있어도 된다는 뜻이야.', '이만 자야겠다. 내일 또 봐, 냥.']
    },
    // 용: 의젓하고 당당하며 모험담처럼 쓴다
    dragon: {
      open: ['크앙! 오늘의 모험을 기록하겠다!', '용의 일기장을 연다. 오늘도 꽤 굉장한 하루였다.', '날개를 접고 앉아서 오늘을 되돌아본다.'],
      conn: ['그리고 ', '곧이어 ', '또한 ', ''],
      walk: (P) => [`너와 함께 ${euro(P)} 원정을 떠났다! 하늘에서 내려다보면 더 빨랐겠지만, 같이 걷는 것도 나쁘지 않았다.`, `${P}에 다녀왔다. 용의 눈으로 보니 풍경이 한층 선명했다.`],
      lost: (P) => `${euro(P)} 가던 중 길을 잃었다. 용도 길을 잃을 때가 있는 법이다. 다음엔 반드시 도착하겠다!`,
      find: (I) => [`길에서 ${obj(I)} 발견했다! 용은 반짝이는 보물을 놓치지 않는다.`, `${obj(I)} 주웠다. 내 보물 창고에 넣어야겠다.`],
      cook: (F) => [`너와 ${obj(F)} 만들었다. 불을 조금 쓸 뻔했지만 꾹 참았다. 훌륭한 결과였다!`, `${obj(F)} 완성했다! 요리도 모험과 같아서, 끝나면 뿌듯하다.`],
      love: (F) => `${eun(F)} 최고였다! 불꽃이 퐁 하고 나올 만큼 맛있었다.`, hate: (F) => `${eun(F)} 솔직히 내 입맛엔 맞지 않았다. 하지만 용은 정직한 법이지.`, eat: (F) => `${obj(F)} 먹었다. 든든하다!`,
      allwish: '내 바람을 전부 들어줬다! 오늘은 하늘 끝까지 날아오를 만큼 행복했다!', wish: '내 바람을 들어줬다. 용은 은혜를 잊지 않는다. 고맙다!',
      party: '오늘은 내 생일이었다! 케이크와 풍선과 고깔모자… 이날은 영원히 기억하겠다!',
      help: (N) => `${N}의 부탁을 들어주었다. 용은 약속을 지킨다! 이웃이 생겼다.`,
      read: (T, c) => `함께 「${T}」${Prob.hasBatchim(T) ? '을' : '를'} 읽었다. 다 읽고도 ‘${cq(c)}’ 하는 생각이 머리를 떠나지 않았다.`,
      sew: (I) => `너와 ${obj(I)} 만들었다. 내 새 갑옷… 아니, 새 옷이다! 멋지다.`,
      tint: '새 색 물감으로 비늘 색을 바꿨다. 한결 위풍당당해졌다!', plant: '텃밭에 씨앗을 심었다. 용의 정성으로 키워 보겠다.', water: '물도 주었다. 내일 얼마나 자랐을지 기대된다!',
      harvest: (I) => `${obj(I)} 거뒀다. 우리가 키운 보물이다!`, grow: '오늘은 내가 한 뼘 더 자랐다! 날개도 조금 커졌다.',
      cry: (m) => m ? '누군가 나를 마구 두드려서 눈물이 났다… 하지만 살살 쓰다듬어 주어서 금세 기운을 되찾았다.' : '누군가 나를 마구 두드려서 눈물이 났다. 다음엔 살살 해 주길 바란다.',
      quiz: (n) => `오늘은 문제를 ${n}개나 맞혔다! 뿔이 반짝반짝 빛났다.`,
      quiet: ['오늘은 조용한 하루였다. 용에게도 쉬는 날이 필요하다.', '오늘은 모험 없이 보냈다. 보물 창고를 정리하며 하루가 갔다.'], close: ['내일도 함께 모험을 떠나자! 크앙!', '이만 날개를 접고 잔다. 내일 또 보자!']
    }
  };

  // 성격(먹보·장난꾸러기·애교쟁이·잠꾸러기·모험가·책벌레)에 따라 같은 캐릭터 말투 위에 덧붙는 한두 줄: act = 그 성격에 맞는 활동을 한 날, tail = 하루를 맺는 말
  const DP = {
    eat: {
      act: { cloud: '오늘도 맛있는 걸 먹었어… 구름이 솜사탕이면 좋겠다는 생각을 또 했어.', bunny: '오늘도 냠냠 많이 먹었어! 배가 통통해졌을걸?', puppy: '밥그릇 소리만 들려도 꼬리가 붕붕이야! 오늘도 맛있게 먹었어, 멍!', kitty: '솔직히 말하면, 먹는 건 좀 좋아한다. 아주 조금… 아니, 많이.', dragon: '용은 든든히 먹어야 힘이 난다! 오늘도 배불리 먹었다.' },
      tail: { cloud: '내일은 뭘 먹을까… 벌써 배가 몽글몽글해.', bunny: '내일 간식은 뭘까? 벌써부터 입에 침이 고여!', puppy: '자기 전에도 간식 생각이 나… 쩝쩝. 내일 또 먹자, 멍!', kitty: '내일 메뉴가 궁금하다. 궁금해서 잠이 안 올 지경이야.', dragon: '내일의 만찬을 기대하며 잠든다. 크앙!' }
    },
    play: {
      act: { cloud: '오늘은 신나게 놀았어… 둥실둥실 뛰어다니다 살짝 숨이 찼어.', bunny: '오늘은 정말정말 신나게 놀았어! 깡총깡총 뛰다가 발이 아플 지경이야!', puppy: '오늘은 놀고 또 놀았어! 아무리 놀아도 하나도 안 지쳐! 진짜야, 멍!', kitty: '놀아 준 게 아니라, 내가 놀아 준 거다. …그래도 재밌었어.', dragon: '오늘은 신나게 놀았다! 놀이도 훌륭한 수련이다!' },
      tail: { cloud: '내일은 어떤 장난을 칠까… 생각만 해도 몸이 간질간질해.', bunny: '내일은 뭘 하고 놀까? 잠이 안 올 만큼 두근거려!', puppy: '내일도 놀자! 자는 척하지만 사실 지금도 놀고 싶어, 멍!', kitty: '내일은 뭘 하고 놀지 슬슬 생각해 두는 중이다. 딱히 기대하는 건 아니고.', dragon: '내일은 어떤 장난으로 모두를 놀라게 해 줄까? 크앙!' }
    },
    cuddle: {
      act: { cloud: '오늘도 쓰다듬어 줘서 몸이 사르르 녹을 것 같았어…', bunny: '오늘도 쓰다듬어 줘서 귀가 사르르 눕혀졌어! 더, 더!', puppy: '쓰다듬어 줄 때마다 꼬리가 바닥을 두드렸어! 한 번만 더, 멍!', kitty: '만지는 건 허락한 적 없는데… 오늘은 특별히 봐줬다. 골골거린 건 못 들은 걸로 해.', dragon: '내 비늘을 쓰다듬어도 좋다고 허락했다. …기분이 좋았다.' },
      tail: { cloud: '자기 전에 한 번만 더 쓰다듬어 줘… 꿈에서도 포근할 것 같아.', bunny: '내일도 쓰다듬어 줘! 아침에 제일 먼저!', puppy: '내일도 아침부터 쓰다듬어 줘, 약속! 멍!', kitty: '…내일도 쓰다듬는 건 허락해 주지. 딱 한 번만.', dragon: '내일도 쓰다듬는 것을 허락하겠다. 크앙, 부드럽게 하도록!' }
    },
    sleep: {
      act: { cloud: '오늘도 푹 잤어… 구름 이불 속은 세상에서 제일 포근해.', bunny: '오늘도 낮잠을 쿨쿨 잤어! 꿈에서 당근밭을 달렸어!', puppy: '오늘도 쿨쿨 잘 잤어! 자면서도 꼬리가 씰룩거렸다고 하더라, 멍.', kitty: '낮잠은 고양이의 권리다. 오늘도 충분히 행사했다.', dragon: '용도 쉴 때는 푹 쉰다! 오늘도 달콤하게 잤다.' },
      tail: { cloud: '하암… 쓰다 보니 벌써 졸려. 오늘 밤도 푹 잘 거야…', bunny: '하암… 이 일기 쓰다가 눈이 스르르 감겨… 쿨쿨…', puppy: '하암… 눈이 자꾸 감겨… 꿈에서도 너랑 놀… 멍…', kitty: '하암. 일기 쓰는 것도 졸리다. 이만 자겠다. 부르지 마.', dragon: '하암… 용도 졸릴 때가 있다. 오늘은 일찍 자야겠다.' }
    },
    walk: {
      act: { cloud: '밖에 나가면 하늘이 더 넓어 보여서 좋아… 오늘도 멀리까지 갔어.', bunny: '오늘도 씽씽 돌아다녔어! 새로운 길을 발견하는 건 정말 재밌어!', puppy: '산책이라는 말만 들어도 심장이 두근거려! 오늘도 신나게 걸었어, 멍!', kitty: '새로운 곳을 구경하는 건 나쁘지 않다. 사실 꽤 좋아한다.', dragon: '새로운 땅을 탐험하는 건 용의 본능이다! 오늘도 멋진 모험이었다!' },
      tail: { cloud: '내일은 어디로 흘러가 볼까… 바람이 알려 주겠지.', bunny: '내일은 어디로 갈까? 아직 안 가 본 데가 엄청 많아!', puppy: '내일도 산책 가자! 새 냄새를 맡으러 가자, 멍멍!', kitty: '다음엔 어디를 가 볼지 슬쩍 생각해 두었다. …네가 가자고 하면 따라가 주지.', dragon: '내일은 더 먼 곳을 탐험해 보겠다! 크앙!' }
    },
    book: {
      act: { cloud: '책을 읽으면 구름 속에 이야기가 하나씩 쌓이는 것 같아…', bunny: '책 읽는 시간이 제일 좋아! 귀를 쫑긋 세우고 이야기에 쏙 빠졌어!', puppy: '책 읽어 줄 때 가만히 듣는 게 좋아! 이야기 속에서 같이 뛰어다녔어, 멍!', kitty: '책은 읽을 만하다. 조용하고, 방해하는 이가 없으니까.', dragon: '책은 용의 보물만큼 값지다! 오늘도 또 하나 배웠다.' },
      tail: { cloud: '자기 전에 이야기를 하나만 더 들려줘… 꿈에서도 이어서 읽을래.', bunny: '내일은 무슨 이야기를 읽을까? 두근두근 기다려져!', puppy: '내일도 책 읽자! 옆에 딱 붙어서 들을게, 멍!', kitty: '내일 읽을 책을 벌써 골라 뒀다. …네가 읽어 주는 거면 더 좋겠고.', dragon: '내일은 어떤 책에서 새로운 지혜를 얻게 될까! 크앙!' }
    }
  };
  // 그날 한 일이 성격과 맞는지(맞으면 act 문장을 덧붙인다)
  const PERS_DID = { eat: (L) => L.some(e => e.e === 'feed' || e.e === 'cook'), play: (L) => L.some(e => e.e === 'trick' || e.e === 'hide' || (e.e === 'care' && e.id === 'play')), cuddle: (L) => L.some(e => e.e === 'touch' || (e.e === 'care' && e.id === 'pet')), sleep: (L) => L.some(e => e.e === 'sleep' || (e.e === 'care' && e.id === 'nap')), walk: (L) => L.some(e => e.e === 'walk'), book: (L) => L.some(e => e.e === 'read') };

  // 3~4단계(옹알이·한두 마디)의 일기: 어른이 대신 써 주는 짧은 글에 캐릭터의 소리·말버릇을 살짝 얹는다
  const DV34 = {
    cloud: { open: (n) => `(몽실몽실 ${n}의 그림일기를 대신 써 줬어요)`, s3: ['몽!', '몽몽~', '뭉실!'], s4: ['폭신!', '좋아~', '둥실!'], eat: ['냠, 몽!', '달콤~'], quiet: '(몽… 조용한 하루였어요)', close: '(몽~ 내일도 또 와 주세요)' },
    bunny: { open: (n) => `(깡총깡총 ${n}의 그림일기를 대신 써 줬어요)`, s3: ['깡총!', '쫑긋!', '깡총깡총~'], s4: ['신나!', '좋아, 깡총!', '쫑긋!'], eat: ['냠냠!', '당근, 냠!'], quiet: '(쫑긋… 조용한 하루였어요)', close: '(깡총! 내일도 또 와 주세요)' },
    puppy: { open: (n) => `(꼬리 붕붕 ${n}의 그림일기를 대신 써 줬어요)`, s3: ['멍!', '멍멍!', '왈!'], s4: ['좋아, 멍!', '신난다!', '멍멍!'], eat: ['냠냠, 멍!', '맛있다, 멍!'], quiet: '(멍… 조용한 하루였어요)', close: '(멍멍! 내일도 또 와 주세요)' },
    kitty: { open: (n) => `(냥냥 ${n}의 그림일기를 대신 써 줬어요)`, s3: ['냥!', '냐앙~', '야옹…'], s4: ['흠, 좋아.', '냥!', '나쁘지 않아.'], eat: ['냥냠.', '골골~'], quiet: '(냐앙… 조용한 하루였어요)', close: '(냥! 내일도 또 와 주세요)' },
    dragon: { open: (n) => `(꾸아꾸아 ${n}의 그림일기를 대신 써 줬어요)`, s3: ['크앙!', '꾸아!', '크르릉~'], s4: ['크앙, 멋져!', '좋아!', '굉장해!'], eat: ['냠, 크앙!', '든든!'], quiet: '(크르릉… 조용한 하루였어요)', close: '(크앙! 내일도 또 와 주세요)' }
  };
  function diaryText(log) {
    const talk = level() === 'talk', you = talk ? '너랑 ' : '';
    const cook = log.filter(e => e.e === 'cook'), walk = log.filter(e => e.e === 'walk'), feed = log.filter(e => e.e === 'feed'), finds = walk.flatMap(w => w.finds || []);
    const n = log.filter(e => e.e === 'cook' || e.e === 'walk').reduce((s, e) => s + (e.good || 0), 0);
    if (talk && DV[S.kind]) {
      const V = DV[S.kind], seed = DIARY_SEED((S.day || '') + S.kind); let k = 0;
      const pk = (a) => (Array.isArray(a) ? a[(seed + (k++) * 7) % a.length] : a);
      const out = [];
      walk.forEach(w => out.push(pk(V.walk(PLACES[w.id].name))));
      log.filter(e => e.e === 'lost' && PLACES[e.id]).forEach(e => out.push(V.lost(PLACES[e.id].name)));
      finds.forEach(f => out.push(pk(V.find(ITEMS[f].name))));
      let iWalk = out.length, iEat = 0, iBook = 0;
      cook.forEach(c => out.push(pk(V.cook(FOODS[c.id].name))));
      feed.forEach(f => out.push('\u0001' + (f.ts === 'love' ? V.love(FOODS[f.id].name) : f.ts === 'hate' ? V.hate(FOODS[f.id].name) : V.eat(FOODS[f.id].name))));
      iEat = out.length;
      if (log.some(e => e.e === 'allwish')) out.push(V.allwish); else if (log.some(e => e.e === 'wish')) out.push(V.wish);
      if (log.some(e => e.e === 'party')) out.push('\u0001' + V.party);
      [...new Set(log.filter(e => e.e === 'help').map(e => e.id))].forEach(id => { const N = Object.values(NEIGH).find(x => x.id === id); if (N) out.push(V.help(N.name)); });
      [...new Set(log.filter(e => e.e === 'read').map(e => e.id))].forEach((id, i) => out.push(i ? `「${BOOKS[id].title}」도 읽었${S.kind === 'kitty' || S.kind === 'dragon' ? '다.' : '어.'}` : V.read(BOOKS[id].title, BOOKS[id].chat[1]))); // 같은 날 책을 여러 권 읽으면 첫 권만 길게
      iBook = out.length;
      [...new Set(log.filter(e => e.e === 'sew').map(e => e.id))].forEach(id => out.push(V.sew(ITEMS[id].name)));
      if (log.some(e => e.e === 'tint')) out.push(V.tint);
      if (log.some(e => e.e === 'plant')) out.push(V.plant);
      if (log.some(e => e.e === 'water')) out.push(V.water);
      log.filter(e => e.e === 'harvest').forEach(e => out.push(V.harvest(ING_NAME[e.id])));
      if (log.some(e => e.e === 'grow')) out.push('\u0001' + V.grow);
      if (log.some(e => e.e === 'cry')) out.push('\u0001' + V.cry(log.some(e => e.e === 'makeup')));
      if (n) out.push(V.quiz(n));
      const dp = S.pers && DP[S.pers], did = dp && PERS_DID[S.pers](log);
      if (did) out.splice(S.pers === 'eat' ? iEat : S.pers === 'walk' ? iWalk : S.pers === 'book' ? iBook : iBook, 0, '\u0001' + dp.act[S.kind]); // 그 성격이 드러나는 활동을 한 날
      const endL = dp ? (seed % 2 ? [dp.tail[S.kind], pk(V.close)] : [dp.tail[S.kind]]) : [pk(V.close)]; // 성격 맺음말이 있으면 날에 따라 캐릭터 맺음말은 생략
      if (!out.length) return [pk(V.quiet), ...endL].join(' ');
      // 첫 문장은 그대로, 뒤 문장은 말투에 맞는 이음말로 이어서 하루가 이야기처럼 흐르게
      const body = out.map((t, i) => (t[0] === '\u0001' ? t.slice(1) : i % 2 === 0 || t.startsWith('오늘') ? t : V.conn[(seed + i * 3) % V.conn.length] + t));
      return [pk(V.open), ...body, ...endL].join(' ');
    }
    const out = [];
    if (!talk) out.push(`(${NM()}의 그림일기를 대신 써 줬어요)`);
    walk.forEach(w => out.push(`${you}${PLACES[w.id].name}에 산책을 갔${talk ? '어.' : '어요.'}`));
    log.filter(e => e.e === 'lost' && PLACES[e.id]).forEach(e => out.push(talk ? `${PLACES[e.id].name}에 가다가 길을 잃었어… 다음엔 꼭 도착하자!` : `${PLACES[e.id].name}에 가다가 길을 잃었어요.`));
    finds.forEach(f => out.push(`${obj(ITEMS[f].name)} 주웠${talk ? '어! 보물이야.' : '어요.'}`));
    cook.forEach(c => out.push(`${you}${obj(FOODS[c.id].name)} 만들었${talk ? '어.' : '어요.'}`));
    feed.forEach(f => out.push(talk ? (f.ts === 'love' ? `${FOODS[f.id].name}… 정말 정말 맛있었어!` : f.ts === 'hate' ? `${FOODS[f.id].name}${bat(FOODS[f.id].name) ? '은' : '는'} 사실 좀 별로였어. 헤헤.` : `${obj(FOODS[f.id].name)} 먹었어. 맛있었어.`) : `${obj(FOODS[f.id].name)} 먹었어요.`));
    if (log.some(e => e.e === 'allwish')) out.push(talk ? '내 바람을 전부 들어줬어. 세상에서 제일 행복한 하루!' : '바람을 모두 들어줬어요!');
    else if (log.some(e => e.e === 'wish')) out.push(talk ? '내 바람을 들어줘서 고마웠어.' : '바람을 들어줬어요.');
    if (log.some(e => e.e === 'party')) out.push(talk ? '오늘은 내 생일이었어! 케이크도, 풍선도, 고깔모자도… 평생 잊지 못할 거야.' : '생일 파티를 했어요!');
    [...new Set(log.filter(e => e.e === 'help').map(e => e.id))].forEach(id => { const N = Object.values(NEIGH).find(x => x.id === id); out.push(talk ? `${N.name}의 부탁을 들어줬어. 우리 이웃이 생겼어!` : `${N.name}${Prob.jo(N.name, '을').slice(N.name.length)} 도와줬어요.`); });
    [...new Set(log.filter(e => e.e === 'read').map(e => e.id))].forEach(id => out.push(talk ? `같이 「${BOOKS[id].title}」${Prob.hasBatchim(BOOKS[id].title) ? '을' : '를'} 읽었어. ${BOOKS[id].chat[1]}` : `「${BOOKS[id].title}」${Prob.hasBatchim(BOOKS[id].title) ? '을' : '를'} 읽었어요.`));
    [...new Set(log.filter(e => e.e === 'sew').map(e => e.id))].forEach(id => out.push(talk ? `너랑 ${Prob.jo(ITEMS[id].name, '을')} 만들었어. 내 옷이 생겼어!` : `${Prob.jo(ITEMS[id].name, '을')} 만들었어요.`));
    if (log.some(e => e.e === 'tint')) out.push(talk ? '물감 공방에서 새 색 물감을 만들어서 몸 색을 바꿨어!' : '몸 색을 바꿨어요.');
    if (log.some(e => e.e === 'plant')) out.push(talk ? '텃밭에 씨앗을 심었어. 빨리 자랐으면 좋겠다.' : '텃밭에 씨앗을 심었어요.');
    if (log.some(e => e.e === 'water')) out.push(talk ? '텃밭에 물도 줬어. 내일 쑥 자라 있겠지?' : '텃밭에 물을 줬어요.');
    log.filter(e => e.e === 'harvest').forEach(e => out.push(talk ? `${ING_NAME[e.id]}${Prob.jo(ING_NAME[e.id], '을').slice(ING_NAME[e.id].length)} 거뒀어! 우리가 키운 거야.` : `${ING_NAME[e.id]}${Prob.jo(ING_NAME[e.id], '을').slice(ING_NAME[e.id].length)} 거뒀어요.`));
    if (log.some(e => e.e === 'grow')) out.push(talk ? '그리고… 나 오늘 자랐어!' : '오늘 쑥 자랐어요!');
    if (log.some(e => e.e === 'cry')) out.push(talk ? (log.some(e => e.e === 'makeup') ? '누가 나를 막 두드려서 엉엉 울었어… 그래도 살살 쓰다듬어 줘서 금방 나았어.' : '누가 나를 막 두드려서 엉엉 울었어. 다음엔 살살 해 줘.') : '세게 두드려서 울었어요.');
    if (n) out.push(talk ? `오늘 우리 문제를 ${n}개나 맞혔어.` : `문제를 ${n}개 맞혔어요.`);
    const T34 = !talk && S.stage >= 3 && DV34[S.kind];
    if (out.length <= (talk ? 0 : 1)) return talk ? '오늘은 조용한 하루였어. 내일은 같이 나들이 가자!' : T34 ? T34.quiet : '(조용한 하루였어요)';
    if (T34) { // 문장마다 캐릭터 소리를 하나씩 붙인다 (같은 날은 같은 글)
      const tg = S.stage === 3 ? T34.s3 : T34.s4, sd = DIARY_SEED((S.day || '') + S.kind);
      out[0] = T34.open(NM());
      for (let i = 1; i < out.length; i++) out[i] += ' ' + (/먹었어요\.$/.test(out[i]) ? T34.eat[(sd + i) % T34.eat.length] : tg[(sd + i) % tg.length]);
    }
    out.push(talk ? '내일도 같이 놀자!' : T34 ? T34.close : '(내일도 또 와 주세요)');
    return out.join(' ');
  }
  function openDiary() {
    const today = { day: S.day, text: diaryText(S.log) };
    const fmt = (d) => { const p = d.split('-'); return `${p[1]}월 ${p[2]}일`; };
    $('diary-title').textContent = `${NM()}의 일기`;
    $('diary-body').innerHTML = [today, ...S.diary].map((d, i) => `<div class="diary-page"><h4>${fmt(d.day)}${i === 0 ? ' · 오늘' : ''}</h4>${d.text}</div>`).join('');
    overlay('ov-diary', true);
  }
  $('btn-diary').onclick = () => { Snd.tap(); poked(); openDiary(); };

  // ---------- 설정 ----------
  function syncSet() { { const l = $('sch-line'); if (l) l.textContent = schedOK() ? schedText(S.sched) : '아직 안 정했어요'; } $('t-music').setAttribute('aria-pressed', S.music !== false); $('t-sound').setAttribute('aria-pressed', !!S.sound); $('t-lowfx').setAttribute('aria-pressed', !!S.lowfx); }

  // ---------- 돌봄 시간표 화면 ----------
  let schD = null, schFirst = false, schDone = null, schBusy = false;
  const sameSched = (a, b) => JSON.stringify([a.days.slice().sort(), a.iv.slice().sort((x, y) => x[0] - y[0])]) === JSON.stringify([b.days.slice().sort(), b.iv.slice().sort((x, y) => x[0] - y[0])]);
  function schErr() {
    const D = schD, iv = D.iv.slice().sort((a, b) => a[0] - b[0]);
    if (!D.days.length && !iv.length) return '';
    if (!D.days.length) return '요일을 하나 이상 골라 주세요';
    if (!iv.length) return '시간을 하나 정해 주세요';
    for (let i = 0; i < iv.length; i++) { if (iv[i][1] <= iv[i][0]) return '끝나는 시각이 시작보다 늦어야 해요'; if (i && iv[i][0] < iv[i - 1][1]) return '두 시간이 겹쳐요'; }
    return '';
  }
  function renderSched() {
    const D = schD, opt = (v, cur, lo, hi) => { let o = ''; for (let m = lo; m <= hi; m += 10) o += '<option value="' + m + '"' + (m === cur ? ' selected' : '') + '>' + hm(m) + '</option>'; return o; };
    $('sch-presets').innerHTML = SCHED_PRE.map(p => '<button type="button" class="sch-pre" data-p="' + p.id + '" aria-pressed="' + sameSched(D, p) + '"><b>' + p.name + '</b><small>' + p.sub + '</small></button>').join('');
    $('sch-days').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => '<button type="button" class="sch-day" data-d="' + d + '" aria-pressed="' + D.days.includes(d) + '">' + DAYN[d] + '</button>').join('');
    $('sch-ivs').innerHTML = D.iv.map((x, i) => '<div class="sch-iv"><span>' + (i + 1) + '</span><select data-i="' + i + '" data-k="0" aria-label="시작">' + opt(0, x[0], 0, 1430) + '</select><em>~</em><select data-i="' + i + '" data-k="1" aria-label="끝">' + opt(0, x[1], 10, 1440) + '</select>' + (i > 0 || D.iv.length > 1 ? '<button type="button" class="sch-del" data-i="' + i + '" aria-label="이 시간 지우기">✕</button>' : '') + '</div>').join('')
      + (D.iv.length < 2 ? '<button type="button" class="btn small" id="sch-add">+ 시간 더하기</button>' : '');
    renderSchInfo();
  }
  // 시간 칸을 바꿀 때는 칸을 새로 그리지 않고(키보드·마우스 휠로 고르던 중 칸이 사라지지 않게) 요약만 고친다
  function renderSchInfo() {
    const D = schD;
    document.querySelectorAll('#sch-presets .sch-pre').forEach(b => b.setAttribute('aria-pressed', sameSched(D, SCHED_PRE.find(x => x.id === b.dataset.p))));
    const e = schErr(), act = !e && D.days.length && D.iv.length;
    let sum = '<b>' + schedText(D) + '</b>';
    if (act) { const hrs = D.iv.reduce((a, [x, y]) => a + (y - x), 0) / 60; sum += '<br>돌봄 시간은 하루 ' + (Math.floor(hrs) ? Math.floor(hrs) + '시간 ' : '') + (Math.round((hrs % 1) * 60) ? Math.round((hrs % 1) * 60) + '분' : '') + ' · 하루에 배부름 약 −' + Math.round(6 * hrs) + ', 깨끗함 −' + Math.round(4 * hrs) + ', 기분 −' + Math.round(3 * hrs) + ', 기운 −' + Math.round(4 * hrs) + ' 줄어요'; }
    else if (!D.days.length && !D.iv.length) sum += '<br>게이지가 줄지 않고, 간식도 상하지 않아요';
    $('sch-sum').innerHTML = sum; $('sch-err').textContent = e; $('sch-save').disabled = !!e;
  }
  function openSched(opt = {}) {
    schFirst = !!opt.first; schDone = opt.done || null;
    const cur = schedOK() ? S.sched : SCHED_PRE[0];
    schD = { days: cur.days.slice(), iv: cur.iv.map(x => x.slice()) };
    $('sch-title').textContent = schFirst ? '돌봄 시간표를 정해 주세요' : '돌봄 시간표';
    $('sch-note').textContent = schFirst ? '친구는 정해 둔 시간에만 배고프고 졸려요. 돌볼 요일과 시간을 골라 주세요. 나중에 설정에서 바꿀 수 있어요.' : '정한 시간에만 배부름·깨끗함·기분·기운이 줄어요. 그 밖의 시간에도 놀 수 있지만 게이지는 그대로예요.';
    $('sch-close').style.display = schFirst ? 'none' : '';
    renderSched(); overlay('ov-sched', true);
  }
  function setSched(D) {
    const first = !schedOK(), now = Date.now();
    if (!first) tickNeeds();                       // 지금까지는 옛 시간표로 정산
    const iv = D.iv.map(x => x.slice()).sort((a, b) => a[0] - b[0]);
    if (first) { S.gBase = 0; S.gAnchor = now; S.needT = now; S.sched = { days: D.days.slice().sort((a, b) => a - b), iv };
      Object.keys(S.fq || {}).forEach(id => { S.fq[id] = (S.fq[id] || []).map(u => ({ s: typeof u === 'number' ? u : u.s, t: 0 })); }); } // 옛 간식은 새 게임 시계로 다시 센다
    else { S.sched = { days: D.days.slice().sort((a, b) => a - b), iv }; gRebase(); }
    save();
  }
  $('ov-sched').addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !schD) return;
    if (t.classList.contains('sch-pre')) { const p = SCHED_PRE.find(x => x.id === t.dataset.p); schD = { days: p.days.slice(), iv: p.iv.map(x => x.slice()) }; }
    else if (t.classList.contains('sch-day')) { const d = +t.dataset.d, i = schD.days.indexOf(d); if (i >= 0) schD.days.splice(i, 1); else schD.days.push(d); if (!schD.iv.length) schD.iv = [[510, 860]]; }
    else if (t.classList.contains('sch-del')) { schD.iv.splice(+t.dataset.i, 1); }
    else if (t.id === 'sch-add') { const last = schD.iv.length ? Math.max(...schD.iv.map(x => x[1])) : 480; const a = Math.min(1380, last + 60); schD.iv.push([a, Math.min(1440, a + 120)]); }
    else return; Snd.tap(); renderSched();
  });
  $('ov-sched').addEventListener('change', (e) => { const t = e.target; if (!schD || t.tagName !== 'SELECT') return; schD.iv[+t.dataset.i][+t.dataset.k] = +t.value; renderSchInfo(); });
  $('sch-save').onclick = () => {
    if (schBusy || !schD || schErr()) return; schBusy = true; Snd.tap(); setSched(schD); overlay('ov-set', false); syncSet(); renderCarePill();
    // 빠르게 여러 번 눌러도 뒤에 있는 화면이 눌리지 않게, 창을 잠깐 투명하게 남겨 둔다
    const ov = $('ov-sched'); ov.classList.add('shield'); setTimeout(() => { overlay('ov-sched', false); ov.classList.remove('shield'); schBusy = false; }, 450);
    const cb = schDone; schDone = null; toast('돌봄 시간표를 정했어요: <b>' + schedText(S.sched) + '</b>'); if (cb) cb();
  };
  $('sch-close').onclick = () => { if (schFirst) return; Snd.tap(); overlay('ov-sched', false); };
  $('btn-sched').onclick = () => { Snd.tap(); openSched(); };
  let resetArm = false;
  $('btn-set').onclick = () => { Snd.tap(); syncSet(); renameOpen(); resetArm = false; $('btn-reset').textContent = '다시 하기'; overlay('ov-set', true); };
  $('btn-set-close').onclick = () => { Snd.tap(); overlay('ov-set', false); };
  $('t-music').onclick = () => { S.music = S.music === false; applyFx(); syncSet(); save(); Snd.tap(); };
  $('t-sound').onclick = () => { S.sound = !S.sound; applyFx(); syncSet(); save(); Snd.tap(); };
  $('t-lowfx').onclick = () => { S.lowfx = !S.lowfx; applyFx(); syncSet(); save(); Snd.tap(); };
  $('btn-reset').onclick = () => {
    if (!resetArm) { resetArm = true; $('btn-reset').textContent = '정말요? 한 번 더'; return; }
    const keep = { sound: S.sound, lowfx: S.lowfx, sched: S.sched }; S = Object.assign(fresh(), keep); save();
    overlay('ov-set', false); clearTimeout(wanderT); clearTimeout(idleT); toast('처음부터 다시 시작해요'); openChoose();
  };
  window.addEventListener('pagehide', () => { if (S.kind) { S.last = Date.now(); save(); } });
  window.addEventListener('resize', () => { if (OUT && OUT.type === 'walk' && $('scr-out').classList.contains('on')) { $('stage-bg').dataset.place = ''; renderOut(); placeOutPet(Math.min(OUT.step, OUT.n - 1), true); } });
})();
