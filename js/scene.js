// 배경과 물건 그림: 친구의 방, 부엌, 산책길, 음식, 아이템 (모두 SVG 코드로 직접 그림)
const Scene = (() => {
  const svg = (vb, inner, par = 'xMidYMid meet') => `<svg viewBox="${vb}" preserveAspectRatio="${par}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  // ---------- 도트 용 방 (PixelLab AI로 만든 소품·침대 + 코드로 그린 벽·바닥·창문, 실험) ----------
  // 용일 때만 그림 파일을 쓴다. 끄기: 주소에 ?nopix=1 (Art.pixelOn 이 꺼짐). 다락방은 아직 예전 SVG.
  let CUR_KIND = null;
  const PXI = ['shell', 'plant', 'lamp', 'cushion', 'frame', 'chair', 'table', 'teddy', 'books', 'cactus', 'heart', 'mobile', 'partyballoon', 'lights', 'piano', 'vase', 'toybox', 'mirror', 'feather', 'bubbles', 'blocks', 'plane', 'yarn'];
  const pixK = (kind) => kind === 'dragon' && !!Art.pixelOn;
  const pimg = (path, x, y, w, h) => `<image href="img/room/${path}.webp?v=${VERSION.slice(1)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;

  // ---------- 음식 ----------
  const FOOD = {
    milk: `<path d="M20 14 h24 l-3 40 a4 4 0 0 1 -4 4 h-10 a4 4 0 0 1 -4 -4z" fill="#fff" stroke="#E79AB6" stroke-width="2.4"/><path d="M21.6 26 h20.8 l-2.2 27 a3 3 0 0 1 -3 3 h-10.4 a3 3 0 0 1 -3 -3z" fill="#F7B3CC"/><path d="M38 6 l-4 24" stroke="#8FD8C8" stroke-width="3" stroke-linecap="round"/><path d="M46 12 c6 -2 9 4 5 8 c-3 4 -9 3 -10 -2 c-1 -3 2 -5 5 -6z" fill="#F2678F" stroke="#C9466F" stroke-width="1.4"/>`,
    cake: `<path d="M10 40 L54 30 L54 50 L10 58 Z" fill="#FFC79A" stroke="#D98A52" stroke-width="2"/><path d="M10 40 L54 30 L36 22 Z" fill="#FFF4E8" stroke="#E8B48C" stroke-width="2" stroke-linejoin="round"/><path d="M10 48 L54 39" stroke="#fff" stroke-width="3"/><path d="M32 24 l6 -12" stroke="#FF9A4D" stroke-width="5" stroke-linecap="round"/><path d="M38 12 l3 -5 M38 12 l5 -2" stroke="#6CC08F" stroke-width="2.2" stroke-linecap="round"/>`,
    cotton: `<path d="M32 58 V34" stroke="#E8C79A" stroke-width="3.4" stroke-linecap="round"/><g fill="#D9CCFF" stroke="#A996F0" stroke-width="2"><circle cx="22" cy="24" r="11"/><circle cx="36" cy="18" r="13"/><circle cx="44" cy="30" r="10"/><circle cx="28" cy="34" r="10"/></g><circle cx="30" cy="16" r="3" fill="#fff" opacity=".8"/>`,
    cookie: `<polygon points="32,6 39,22 56,23 43,34 47,51 32,42 17,51 21,34 8,23 25,22" fill="#FFD884" stroke="#D9962E" stroke-width="2.4" stroke-linejoin="round"/><g fill="#B5651D"><circle cx="28" cy="28" r="2"/><circle cx="37" cy="31" r="2"/><circle cx="31" cy="37" r="1.8"/></g><circle cx="24" cy="22" r="1.4" fill="#F28DB2"/><circle cx="40" cy="24" r="1.4" fill="#8FD8C8"/>`,
    pudding: `<path d="M14 54 h36 l-5 -26 h-26z" fill="#FFE7A3" stroke="#D9AE52" stroke-width="2.2" stroke-linejoin="round"/><path d="M19 28 h26 l-1 -5 h-24z" fill="#C98A3D"/><g fill="#fff" stroke="#E6DDF7" stroke-width="1.6"><circle cx="24" cy="20" r="7"/><circle cx="33" cy="15" r="9"/><circle cx="42" cy="20" r="7"/></g><path d="M8 56 h48" stroke="#E79AB6" stroke-width="3" stroke-linecap="round"/>`,
    pancake: `<ellipse cx="32" cy="48" rx="24" ry="7" fill="#F2C27B" stroke="#C98A3D" stroke-width="2"/><ellipse cx="32" cy="40" rx="23" ry="7" fill="#F7CF8C" stroke="#C98A3D" stroke-width="2"/><ellipse cx="32" cy="32" rx="22" ry="7" fill="#F9D99B" stroke="#C98A3D" stroke-width="2"/><path d="M18 30 q14 -8 28 0 q-2 6 -6 4 q-2 8 -4 0 q-8 4 -12 0 q-4 4 -6 -4z" fill="#FFB938" opacity=".9"/><rect x="28" y="22" width="8" height="5" rx="1.5" fill="#FFF6D6"/>`
  };
  FOOD.bdcake = `<ellipse cx="32" cy="56" rx="26" ry="5" fill="#000" opacity=".08"/><path d="M10 38 h44 v14 q-22 7 -44 0z" fill="#FFF4E8" stroke="#E8A6BF" stroke-width="2.2"/><ellipse cx="32" cy="38" rx="22" ry="6" fill="#FFC7D9" stroke="#E8A6BF" stroke-width="2.2"/><path d="M15 28 h34 v10 q-17 6 -34 0z" fill="#FFF4E8" stroke="#E8A6BF" stroke-width="2.2"/><ellipse cx="32" cy="28" rx="17" ry="5" fill="#FFD9E6" stroke="#E8A6BF" stroke-width="2"/><path d="M10 44 q5 4 11 0 q5 4 11 0 q5 4 11 0 q5 4 11 0" fill="none" stroke="#FFC7D9" stroke-width="3" stroke-linecap="round"/>${[[22, 27], [32, 25], [42, 27]].map(([x, y]) => `<rect x="${x - 1.6}" y="${y - 12}" width="3.2" height="12" rx="1.4" fill="${x === 32 ? '#9EC2F2' : '#FFD36E'}"/><path d="M${x} ${y - 19} q3 4 0 6 q-3 -2 0 -6z" fill="#FF9F43"/>`).join('')}<circle cx="18" cy="37" r="2.6" fill="#E5486F"/><circle cx="46" cy="37" r="2.6" fill="#E5486F"/><circle cx="32" cy="40" r="2.6" fill="#E5486F"/>`;
  // 도트 음식(그림 7가지): 용일 때만
  const PXF = ['milk', 'cake', 'cotton', 'cookie', 'pudding', 'pancake', 'bdcake'];
  const food = (id) => (pixK(CUR_KIND) && PXF.indexOf(id) >= 0) ? svg('0 0 64 64', `<image href="img/food/${id}.webp?v=${VERSION.slice(1)}" x="2" y="2" width="60" height="60" preserveAspectRatio="xMidYMid meet"/>`) : svg('0 0 64 64', FOOD[id] || '');

  // ---------- 아이템 ----------
  const DECOR = {
    shell: `<path d="M32 12 C48 12 58 30 52 46 L12 46 C6 30 16 12 32 12Z" fill="#FFD3C4" stroke="#E7957C" stroke-width="2.4"/><path d="M32 46 L32 14 M32 46 L20 16 M32 46 L44 16 M32 46 L13 28 M32 46 L51 28" stroke="#E7957C" stroke-width="1.8"/><rect x="24" y="46" width="16" height="7" rx="3" fill="#FFD3C4" stroke="#E7957C" stroke-width="2"/>`,
    plant: `<path d="M18 38 h28 l-4 20 h-20z" fill="#FFB9A6" stroke="#D9776A" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 38 C30 26 22 22 16 22 C18 30 24 36 32 38 C34 26 42 22 48 22 C46 30 40 36 32 38" fill="#9FDDB4" stroke="#5DB07D" stroke-width="2"/><g><circle cx="32" cy="14" r="5" fill="#F7A0C1"/><circle cx="26" cy="18" r="4" fill="#F7A0C1"/><circle cx="38" cy="18" r="4" fill="#F7A0C1"/><circle cx="32" cy="18" r="3" fill="#FFE08A"/></g>`,
    lamp: `<path d="M32 4 l6 13 l14 1 l-11 9 l4 14 l-13 -8 l-13 8 l4 -14 l-11 -9 l14 -1z" fill="#FFE59A" stroke="#E8A93C" stroke-width="2.2" stroke-linejoin="round"/><circle cx="32" cy="24" r="17" fill="#FFE59A" opacity=".25"/><rect x="26" y="44" width="12" height="12" rx="3" fill="#C9B8FF" stroke="#8F7BE0" stroke-width="2"/>`,
    cushion: `<g fill="#fff" stroke="#C9BDF3" stroke-width="2.4"><circle cx="20" cy="38" r="12"/><circle cx="32" cy="30" r="15"/><circle cx="45" cy="38" r="12"/></g><rect x="10" y="38" width="44" height="14" rx="7" fill="#fff"/><path d="M8 44 q24 14 48 0" fill="none" stroke="#C9BDF3" stroke-width="2.4"/>`,
    rug: `<ellipse cx="32" cy="36" rx="28" ry="16" fill="#FFC7D9" stroke="#E5679A" stroke-width="2.2"/><ellipse cx="32" cy="36" rx="20" ry="10" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="4 4"/><path d="M28 32 c6 -2 9 4 5 8 c-3 3 -8 2 -8 -2 c0 -3 1 -5 3 -6z" fill="#F2678F"/>`,
    frame: `<rect x="10" y="10" width="44" height="40" rx="5" fill="#FFF4E0" stroke="#D9AE52" stroke-width="3"/><rect x="16" y="16" width="32" height="28" rx="3" fill="#DDEBFF"/><circle cx="26" cy="32" r="6" fill="#fff" stroke="#C9BDF3" stroke-width="1.6"/><circle cx="38" cy="32" r="6" fill="#fff" stroke="#EFA2C0" stroke-width="1.6"/><path d="M32 22 l1.6 3.4 3.6 .4 -2.7 2.4 .8 3.6 -3.3 -1.9 -3.3 1.9 .8 -3.6 -2.7 -2.4 3.6 -.4z" fill="#FFD36E"/>`
  };
  function item(id) {
    if (pixK(CUR_KIND) && PXI.indexOf(id) >= 0) return svg('0 0 64 64', pimg('items/' + id, 0, 0, 64, 64));
    if (DECOR[id]) return svg('0 0 64 64', DECOR[id]);
    if (Art.WEAR && Art.WEAR[id]) return Art.wearIcon(id, pixK(CUR_KIND) ? 'dragon' : undefined);
    if (Art.ACC[id]) { Art.installDefs(); return svg('-22 -22 44 44', `<g transform="scale(1.3)">${Art.ACC[id]()}</g>`); }
    return '';
  }

  // ---------- 상태 아이콘 ----------
  const NEED = {
    full: `<path d="M8 12 h16 a8 9 0 0 1 -16 0z" fill="#FFD7A8" stroke="#E79A55" stroke-width="2"/><path d="M12 9 q2 -4 0 -6 M16 9 q2 -4 0 -6 M20 9 q2 -4 0 -6" stroke="#E79A55" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    mood: `<path d="M16 27 s-10 -6 -12 -12 c-1.6 -5 4 -10 8 -6 l4 3 l4 -3 c4 -4 9.6 1 8 6 c-2 6 -12 12 -12 12z" fill="#F7A0C1" stroke="#D9628E" stroke-width="2"/>`,
    clean: `<circle cx="13" cy="17" r="8" fill="#DCEBFF" stroke="#7FB0EA" stroke-width="2"/><circle cx="22" cy="10" r="5" fill="#DCEBFF" stroke="#7FB0EA" stroke-width="2"/><circle cx="10" cy="14" r="2" fill="#fff"/>`,
    energy: `<path d="M20 4 A12 12 0 1 0 28 22 A9.6 9.6 0 1 1 20 4Z" fill="#FFE08A" stroke="#E8A93C" stroke-width="2" stroke-linejoin="round"/>`
  };
  const need = (k) => (Art.uiHas && Art.uiHas(k)) ? Art.uiIcon(k) : svg('0 0 32 32', NEED[k]);

  // ---------- 새 가구 그림 (64×64, 아래 가운데가 바닥에 닿는 점) ----------
  const PLANE_ART = `<path d="M98 30 L4 6 L30 30 Z" fill="#fff" stroke="#7FB0EA" stroke-width="2.6" stroke-linejoin="round"/><path d="M98 30 L30 30 L18 54 Z" fill="#E3EEFF" stroke="#7FB0EA" stroke-width="2.6" stroke-linejoin="round"/><path d="M60 22 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z" fill="#FFD36E"/>`;
  Object.assign(DECOR, {
    feather: `<ellipse cx="32" cy="61" rx="14" ry="3" fill="#000" opacity=".08"/><path d="M22 44 h20 l-3 17 h-14z" fill="#B9A7F5" stroke="#8F7BE0" stroke-width="2" stroke-linejoin="round"/><path d="M33 46 L46 6" stroke="#C99A6E" stroke-width="3" stroke-linecap="round"/><path d="M46 6 Q36 10 30 22" stroke="#A8A3B8" stroke-width="1.2" fill="none"/><path d="M30 22 c-9 2 -12 12 -9 20 c7 -3 11 -10 9 -20z" fill="#F7A0C1" stroke="#E5679A" stroke-width="1.6"/><path d="M30 23 l-7 17" stroke="#E5679A" stroke-width="1"/>`,
    bubbles: `<ellipse cx="30" cy="61" rx="14" ry="3" fill="#000" opacity=".08"/><rect x="18" y="26" width="24" height="35" rx="7" fill="#D6ECFF" stroke="#7FB0EA" stroke-width="2"/><rect x="22" y="19" width="16" height="8" rx="2.5" fill="#F7A0C1" stroke="#E5679A" stroke-width="1.6"/><path d="M23 44 q7 -4 14 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 21 L43 11" stroke="#F7A0C1" stroke-width="2.6" stroke-linecap="round"/><circle cx="46" cy="7" r="5" fill="rgba(220,240,255,.5)" stroke="#F7A0C1" stroke-width="2.2"/><circle cx="56" cy="22" r="5" fill="rgba(210,235,255,.6)" stroke="#9EC2F2" stroke-width="1.4"/><circle cx="10" cy="16" r="4.5" fill="rgba(210,235,255,.6)" stroke="#C9B8FF" stroke-width="1.4"/><circle cx="57" cy="38" r="3.5" fill="rgba(210,235,255,.6)" stroke="#F7A0C1" stroke-width="1.2"/>`,
    blocks: `<ellipse cx="32" cy="61" rx="25" ry="3" fill="#000" opacity=".08"/><rect x="7" y="40" width="22" height="21" rx="3" fill="#F7A0C1" stroke="#E5679A" stroke-width="2"/><rect x="30" y="40" width="27" height="21" rx="3" fill="#9EC2F2" stroke="#5D8FD0" stroke-width="2"/><rect x="15" y="20" width="33" height="20" rx="3" fill="#FFD36E" stroke="#D9AE52" stroke-width="2"/><rect x="24" y="4" width="16" height="16" rx="3" fill="#8FE0C9" stroke="#4FAA8C" stroke-width="2"/><path d="M10 44 h8 M33 44 h10 M18 24 h10 M27 8 h6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`,
    plane: `<ellipse cx="32" cy="61" rx="22" ry="3" fill="#000" opacity=".08"/><g transform="translate(4 30) scale(.56)">${PLANE_ART}</g>`,
    yarn: `<ellipse cx="32" cy="61" rx="16" ry="3" fill="#000" opacity=".08"/><circle cx="31" cy="43" r="17" fill="#F7A0C1" stroke="#E5679A" stroke-width="2"/><path d="M16 37 q15 6 30 -2 M15 46 q16 8 32 -2 M21 57 q12 2 20 -6 M26 27 q-6 16 2 32" stroke="#E5679A" stroke-width="1.6" fill="none"/><path d="M47 50 q8 4 11 12" stroke="#E5679A" stroke-width="1.6" fill="none"/>`,
    chair: `<path d="M18 8 h28 a6 6 0 0 1 6 6 v20 h-40 v-20 a6 6 0 0 1 6 -6z" fill="#FFC7D9" stroke="#E5679A" stroke-width="2.4"/><path d="M32 14 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z" fill="#fff"/><rect x="8" y="34" width="48" height="10" rx="5" fill="#FFE0EA" stroke="#E5679A" stroke-width="2.4"/><path d="M14 44 v18 M50 44 v18" stroke="#E5679A" stroke-width="4" stroke-linecap="round"/>`,
    table: `<ellipse cx="32" cy="22" rx="28" ry="9" fill="#FFF4E0" stroke="#D9AE52" stroke-width="2.4"/><path d="M6 22 v4 a26 9 0 0 0 52 0 v-4" fill="#F2D3B6" stroke="#D9AE52" stroke-width="2.4"/><path d="M32 34 v26 M22 62 h20" stroke="#D9AE52" stroke-width="4" stroke-linecap="round"/><path d="M26 18 q6 -8 12 0" fill="#F7A0C1"/><circle cx="32" cy="12" r="4" fill="#F2678F"/>`,
    teddy: `<circle cx="18" cy="14" r="7" fill="#D9A276" stroke="#A8724C" stroke-width="2"/><circle cx="46" cy="14" r="7" fill="#D9A276" stroke="#A8724C" stroke-width="2"/><ellipse cx="32" cy="48" rx="18" ry="15" fill="#D9A276" stroke="#A8724C" stroke-width="2.4"/><circle cx="32" cy="24" r="15" fill="#E3B48A" stroke="#A8724C" stroke-width="2.4"/><ellipse cx="32" cy="29" rx="6" ry="4.5" fill="#FFF1DE"/><circle cx="26" cy="22" r="2" fill="#4A3552"/><circle cx="38" cy="22" r="2" fill="#4A3552"/><ellipse cx="32" cy="27" rx="2" ry="1.4" fill="#4A3552"/><path d="M24 38 l8 4 l8 -4 l-2 6 h-12z" fill="#F7A0C1"/><ellipse cx="20" cy="60" rx="7" ry="4" fill="#E3B48A" stroke="#A8724C" stroke-width="2"/><ellipse cx="44" cy="60" rx="7" ry="4" fill="#E3B48A" stroke="#A8724C" stroke-width="2"/>`,
    books: `<rect x="8" y="48" width="48" height="12" rx="2" fill="#9EC2F2" stroke="#5D8FD0" stroke-width="2"/><rect x="12" y="36" width="42" height="12" rx="2" fill="#FFC7D9" stroke="#E5679A" stroke-width="2"/><rect x="6" y="24" width="44" height="12" rx="2" fill="#FFE29A" stroke="#D9AE52" stroke-width="2"/><path d="M14 30 h24 M18 42 h22 M14 54 h28" stroke="#fff" stroke-width="2"/><rect x="40" y="10" width="8" height="14" rx="2" fill="#9FDDB4" stroke="#4FAA6C" stroke-width="1.8"/>`,
    cactus: `<path d="M18 46 h28 l-4 16 h-20z" fill="#FFB9A6" stroke="#D9776A" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 46 v-28 a6 6 0 0 1 12 0 v28" fill="#8FD8A8" stroke="#4FAA6C" stroke-width="2.2"/><path d="M26 34 h-6 a4 4 0 0 1 -4 -4 v-6 a3 3 0 0 1 6 0 v4 h4 M38 30 h6 a4 4 0 0 0 4 -4 v-4 a3 3 0 0 0 -6 0 v2 h-4" fill="#8FD8A8" stroke="#4FAA6C" stroke-width="2.2"/><circle cx="32" cy="12" r="4" fill="#F7A0C1"/>`,
    heart: `<path d="M32 60 s-26 -14 -26 -32 c0 -10 8 -16 15 -16 c5 0 9 3 11 7 c2 -4 6 -7 11 -7 c7 0 15 6 15 16 c0 18 -26 32 -26 32z" fill="#FFB3CF" stroke="#E5679A" stroke-width="2.6"/><path d="M18 26 q4 -8 10 -6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    mobile: `<path d="M32 2 v10 M10 14 h44" stroke="#C99A6E" stroke-width="2.4" stroke-linecap="round"/><path d="M14 14 v16 M32 14 v26 M50 14 v14" stroke="#B9A7C4" stroke-width="1.6"/><path d="M14 30 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1z" fill="#FFD36E"/><path d="M32 40 a8 8 0 1 0 8 10 a6 6 0 1 1 -8 -10z" fill="#C9B8FF"/><g fill="#fff" stroke="#9EC2F2" stroke-width="1.4"><circle cx="46" cy="32" r="5"/><circle cx="53" cy="31" r="6"/><circle cx="58" cy="34" r="4"/></g>`,
    partyballoon: `<path d="M2 8 q30 16 60 0" fill="none" stroke="#F7A0C1" stroke-width="1.6"/>${[6, 15, 24, 33, 42, 51].map((x, k) => `<path d="M${x} ${9 + Math.sin(k * .55 + .4) * 4} l4 8 l4 -8z" fill="${['#FFD36E', '#8FE0C9', '#B9A7F5'][k % 3]}"/>`).join('')}${[['#F7A0C1', 21, 30], ['#FFD36E', 32, 24], ['#9EC2F2', 43, 31]].map(([c, x, y]) => `<path d="M${x} ${y + 11} q-2 6 1 12 q-2 4 0 9" fill="none" stroke="#B9A7C4" stroke-width="1"/><ellipse cx="${x}" cy="${y}" rx="8" ry="10" fill="${c}"/><path d="M${x - 1.5} ${y + 9.6} h3 l-1.5 2z" fill="${c}"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="2" ry="3" fill="#fff" opacity=".55"/>`).join('')}`,
    lights: `<path d="M2 14 q30 22 60 0" fill="none" stroke="#8C6248" stroke-width="1.6"/>${[[8, 18, '#F7A0C1'], [18, 24, '#FFD36E'], [30, 26, '#8FE0C9'], [42, 24, '#B9A7F5'], [54, 18, '#9EC2F2']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y + 6}" rx="3.6" ry="5" fill="${c}"/><circle cx="${x}" cy="${y + 6}" r="7" fill="${c}" opacity=".3"/>`).join('')}`,
    piano: `<rect x="6" y="14" width="52" height="34" rx="6" fill="#FFF4F8" stroke="#E5679A" stroke-width="2.4"/><rect x="10" y="30" width="44" height="12" fill="#fff" stroke="#C9A9B8" stroke-width="1.4"/>${[16, 22, 34, 40, 46].map(x => `<rect x="${x}" y="30" width="3.4" height="7" fill="#4A3552"/>`).join('')}<path d="M12 48 v14 M52 48 v14" stroke="#E5679A" stroke-width="4" stroke-linecap="round"/><path d="M18 22 q4 -6 8 0 M36 20 l6 -4 v8" stroke="#B9A7F5" stroke-width="2" fill="none"/>`,
    vase: `<path d="M24 30 q-10 14 0 30 h16 q10 -16 0 -30z" fill="#9EC2F2" stroke="#5D8FD0" stroke-width="2.2"/><path d="M26 30 h12" stroke="#5D8FD0" stroke-width="2.2"/><path d="M32 30 v-14 M28 30 l-6 -12 M36 30 l6 -10" stroke="#4FAA6C" stroke-width="2"/>${[[32, 14, '#FFD36E'], [22, 16, '#F7A0C1'], [42, 18, '#C9B8FF']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}`,
    toybox: `<rect x="6" y="26" width="52" height="34" rx="6" fill="#FFE29A" stroke="#D9AE52" stroke-width="2.4"/><rect x="4" y="20" width="56" height="10" rx="4" fill="#FFB9A6" stroke="#D9776A" stroke-width="2.2"/><path d="M26 40 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z" fill="#fff"/><circle cx="44" cy="44" r="6" fill="#9EC2F2"/><circle cx="16" cy="14" r="7" fill="#F7A0C1" stroke="#E5679A" stroke-width="1.6"/><rect x="40" y="8" width="10" height="12" rx="2" fill="#8FE0C9"/>`,
    mirror: `<ellipse cx="32" cy="30" rx="20" ry="26" fill="#FFF4E0" stroke="#D9AE52" stroke-width="3"/><ellipse cx="32" cy="30" rx="15" ry="21" fill="#DDEBFF"/><path d="M24 20 l8 -6 M24 30 l14 -12" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M32 4 l2 -3 2 3" fill="#F7A0C1"/>`
  });
  // 벽지·바닥
  const WALLS = {
    dots: { name: '물방울 벽지' }, stripe: { name: '줄무늬 벽지' }, star: { name: '별 벽지' }, heart: { name: '하트 벽지' }, sky: { name: '하늘 벽지' }
  };
  const FLOORS = { wood: { name: '나무 바닥' }, check: { name: '체크 타일' }, mint: { name: '민트 카펫' }, night: { name: '별밤 바닥' } };
  // 친구마다 방 색: 벽(3), 침대·커튼(바탕, 테두리, 밝은 색), 러그
  const KCOL = {
    cloud: { wall: ['#F4F0FF', '#E9E2FF', '#DCD3FB'], bed: ['#D9CCFF', '#8F7BE0', '#EFE9FF'], rug: '#E9E2FF' },
    bunny: { wall: ['#FFF1F5', '#FFE4EE', '#FBD3E1'], bed: ['#FFC7D9', '#E5679A', '#FFE9D6'], rug: '#FFE0EA' },
    puppy: { wall: ['#FFF8EC', '#FFF0D9', '#F5DDB8'], bed: ['#FFD9A8', '#D9984F', '#FFF3E2'], rug: '#FFE9C8' },
    kitty: { wall: ['#F1FAF6', '#E2F4EC', '#C9EADA'], bed: ['#B8E6D2', '#4FAE88', '#EEFAF4'], rug: '#DDF3E8' },
    dragon: { wall: ['#FFF6EE', '#FFE9D9', '#FAD3BC'], bed: ['#FFD3BA', '#E5875D', '#FFF2E7'], rug: '#FFE3D2' }
  };
  const kcol = (kind) => KCOL[kind] || KCOL.cloud;
  function wallDefs(style, kind) {
    const w = kcol(kind).wall;
    const pat = {
      dots: `<circle cx="11" cy="11" r="3.4" fill="${w[2]}"/><circle cx="34" cy="34" r="3.4" fill="${w[2]}"/>`,
      stripe: `<rect width="23" height="46" fill="${w[2]}" opacity=".55"/>`,
      star: `<path d="M12 4 l2 5 5 .5 -4 3 1.4 5 -4.4 -2.6 -4.4 2.6 1.4 -5 -4 -3 5 -.5z" fill="#FFE29A"/><circle cx="34" cy="32" r="2" fill="${w[2]}"/>`,
      heart: `<path d="M12 18 s-7 -4 -7 -9 c0 -3 2 -4 4 -4 c1.4 0 2.4 1 3 2 c.6 -1 1.6 -2 3 -2 c2 0 4 1 4 4 c0 5 -7 9 -7 9z" fill="#F7A0C1" opacity=".7"/><circle cx="34" cy="34" r="2" fill="${w[2]}"/>`,
      sky: `<g fill="#fff" opacity=".9"><circle cx="10" cy="14" r="6"/><circle cx="17" cy="11" r="7"/><circle cx="24" cy="14" r="5"/></g>`
    }[style] || '';
    const bg = style === 'sky' ? ['#D6EBFF', '#EAF4FF'] : [w[0], w[1]];
    return `<linearGradient id="rw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient><pattern id="rp" width="46" height="46" patternUnits="userSpaceOnUse">${pat}</pattern>`;
  }
  function floorSVG(style, y0) {
    const h = 640 - y0;
    if (style === 'check') return `<rect y="${y0}" width="1000" height="${h}" fill="#FFF6F0"/>${Array.from({ length: 13 }, (_, i) => Array.from({ length: 4 }, (_, j) => (i + j) % 2 ? `<rect x="${i * 80}" y="${y0 + j * 55}" width="80" height="55" fill="#FFD9E4" opacity=".7"/>` : '').join('')).join('')}`;
    if (style === 'mint') return `<rect y="${y0}" width="1000" height="${h}" fill="#CFF0E4"/>${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 1000}" cy="${y0 + 20 + (i * 53) % (h - 30)}" r="3" fill="#fff" opacity=".6"/>`).join('')}`;
    if (style === 'night') return `<rect y="${y0}" width="1000" height="${h}" fill="#5F5A9E"/>${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 131) % 1000}" cy="${y0 + 14 + (i * 71) % (h - 20)}" r="${i % 3 ? 2 : 3.4}" fill="#FFF3B0"/>`).join('')}`;
    return `<rect y="${y0}" width="1000" height="${h}" fill="url(#rf)"/>${[0, 1, 2, 3, 4].map(i => `<path d="M0 ${y0 + 40 + i * 38} H1000" stroke="#E9CDB8" stroke-width="2" opacity=".6"/>`).join('')}`;
  }
  // 놓는 자리 규칙: 벽에 거는 것, 바닥에 놓는 것, 러그
  const LAYER = { shell: 'wall', lamp: 'wall', frame: 'wall', mobile: 'wall', lights: 'wall', mirror: 'wall', partyballoon: 'wall', rug: 'rug' };
  const SCALE = { feather: 1.6, bubbles: 1.25, blocks: 1.4, plane: 1.3, yarn: 1.05, shell: .9, plant: 1.45, lamp: .9, cushion: 1.5, frame: 1.4, chair: 1.7, table: 1.9, teddy: 1.5, books: 1.3, cactus: 1.4, heart: 1.3, mobile: 1.7, lights: 2.6, piano: 2.2, vase: 1.2, toybox: 1.7, mirror: 1.7, partyballoon: 2.6 };
  const layerOf = (id) => LAYER[id] || 'floor';
  const scaleOf = (id) => SCALE[id] || 1.4;
  // 처음 놓는 자리 (예전 정해진 자리와 같게)
  const DEF_POS = { shell: [657, 274], plant: [758, 429], lamp: [379, 208], cushion: [668, 572], frame: [485, 156], rug: [520, 590] };
  function clampPos(id, x, y) {
    const L = layerOf(id);
    x = Math.max(60, Math.min(940, x));
    if (L === 'wall') y = Math.max(70, Math.min(405, y)); else if (L === 'rug') y = Math.max(520, Math.min(625, y)); else y = Math.max(455, Math.min(632, y));
    return [Math.round(x), Math.round(y)];
  }
  // 그림 상자(방 좌표): 놓인 점은 아래 가운데
  function itemBox(id, x, y) {
    if (id === 'rug') return [x - 250, y - 70, x + 250, y];
    const s = scaleOf(id) * 64; return [x - s / 2, y - s, x + s / 2, y];
  }
  function itemSVG(id, x, y) {
    if (pixK(CUR_KIND)) {
      if (id === 'rug') return `<g data-it="rug">${pimg('kit/rug_item', x - 250, y - 94.5, 500, 120.5)}</g>`;
      if (PXI.indexOf(id) >= 0) {
        const s = scaleOf(id), W = 64 * s;
        // 바닥 소품은 발밑에 그림자, 벽 소품은 오른쪽 아래로 옅은 그림자
        const sh = layerOf(id) === 'wall' ? pimg('items/' + id + '_sh', x - W / 2 + 4, y - W + 5, W, W)
          : `<g shape-rendering="crispEdges"><ellipse cx="${x}" cy="${y - 2}" rx="${W * .34}" ry="${W * .09}" fill="#7A4A3A" opacity=".13"/><ellipse cx="${x}" cy="${y - 2}" rx="${W * .22}" ry="${W * .06}" fill="#7A4A3A" opacity=".16"/></g>`;
        return `<g data-it="${id}">${sh}${pimg('items/' + id, x - W / 2, y - W, W, W)}</g>`;
      }
    }
    if (id === 'rug') return `<g data-it="rug"><g transform="translate(${x} ${y - 32})"><ellipse rx="250" ry="58" fill="#FFC7D9" stroke="#E5679A" stroke-width="5"/><ellipse rx="190" ry="40" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 12"/></g></g>`;
    const s = scaleOf(id); return `<g data-it="${id}"><g transform="translate(${x - 32 * s} ${y - 64 * s}) scale(${s})">${DECOR[id]}</g></g>`;
  }

  // ---------- 친구의 방 (내 방 / 다락방) ----------
  // o = { kind, place:{id:[x,y]}, night, weather, wall, floor, roomId, balloons, hide }
  function room(o) {
    const kind = o.kind, night = o.night, weather = o.weather || 'sun', attic = o.roomId === 'attic';
    CUR_KIND = kind; const pix = pixK(kind);
    const sky = night ? ['#4E4A8C', '#8E7CC4'] : ['#BFE3FF', '#EAF6FF'];
    const [bedC, bedS, bedW] = kcol(kind).bed;
    const place = o.place || {};
    const ids = Object.keys(place).filter(k => k !== o.hide && DECOR[k] !== undefined);
    const rugs = ids.filter(k => layerOf(k) === 'rug'), walls = ids.filter(k => layerOf(k) === 'wall'), floors = ids.filter(k => layerOf(k) === 'floor').sort((a, b) => place[a][1] - place[b][1]);
    const draw = (k) => itemSVG(k, place[k][0], place[k][1]);
    const weatherIn = (x0, y0, w, h) => `
        ${weather === 'rain' ? `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#8E9BBD" opacity=".55"/><g class="wrain" stroke="#DCEBFF" stroke-width="3" stroke-linecap="round">${Array.from({ length: 9 }, (_, i) => `<path d="M${x0 + 14 + i * (w / 9)} ${y0 + 30 + (i % 3) * 30} l-6 16"/>`).join('')}</g>` : ''}
        ${weather === 'snow' ? `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#C9D6F0" opacity=".45"/><g class="wsnow" fill="#fff">${Array.from({ length: 10 }, (_, i) => `<circle cx="${x0 + 12 + (i * 37) % (w - 20)}" cy="${y0 + 20 + (i * 53) % (h - 30)}" r="4"/>`).join('')}</g>` : ''}
        ${weather === 'rainbow' ? `<g fill="none" stroke-width="9" opacity=".9" transform="translate(${x0 + w / 2} ${y0 + h})">${['#F7A0C1', '#FFD36E', '#8FE0C9', '#9EC2F2'].map((c, i) => `<path d="M${-w * .42 + i * 12} 0 a${w * .42 - i * 12} ${w * .42 - i * 12} 0 0 1 ${2 * (w * .42 - i * 12)} 0" stroke="${c}"/>`).join('')}</g>` : ''}`;
    const sun = (cx, cy) => night ? `<circle cx="${cx}" cy="${cy}" r="18" fill="#FFF3B0"/><circle cx="${cx - 8}" cy="${cy - 6}" r="16" fill="url(#rs)"/>` : `<circle cx="${cx}" cy="${cy}" r="20" fill="#FFE59A"/>`;
    // 도트 방: 벽·바닥 무늬(조각 그림을 이어 붙임), 창문, 선반, 러그, 침대
    const pxBase = () => {
      const fl = o.floor || 'wood', wl = o.wall || 'dots', V = VERSION.slice(1);
      if (attic) return `
      <defs><pattern id="pw-${wl}" width="24" height="24" patternUnits="userSpaceOnUse"><image href="img/room/kit/wall_${wl}.webp?v=${V}" width="24" height="24"/></pattern>
      <pattern id="pf-${fl}" width="48" height="36" patternUnits="userSpaceOnUse"><image href="img/room/kit/floor_${fl}.webp?v=${V}" width="48" height="36"/></pattern>
      <clipPath id="wclip"><circle cx="500" cy="170" r="64"/></clipPath></defs>
      <rect width="1000" height="430" fill="url(#pw-${wl})"/>
      <g shape-rendering="crispEdges"><rect y="360" width="1000" height="16" fill="#B07A68" opacity=".05"/><rect y="376" width="1000" height="16" fill="#B07A68" opacity=".07"/><rect y="392" width="1000" height="16" fill="#B07A68" opacity=".10"/></g>
      <rect y="406" width="1000" height="4" fill="#FFFFFF"/><rect y="410" width="1000" height="14" fill="#FFF4EA"/><rect y="424" width="1000" height="5" fill="#EBCDB8"/><rect y="429" width="1000" height="3" fill="#B07A68" opacity=".55"/>
      <rect y="432" width="1000" height="208" fill="url(#pf-${fl})"/>
      <g shape-rendering="crispEdges"><rect y="432" width="1000" height="22" fill="#7A4A3A" opacity=".16"/><rect y="454" width="1000" height="26" fill="#7A4A3A" opacity=".10"/><rect y="480" width="1000" height="30" fill="#7A4A3A" opacity=".05"/></g>
      <image href="img/room/attic/window_${night ? 'night' : 'day'}.webp?v=${V}" x="407" y="76" width="186" height="188"/>
      <g clip-path="url(#wclip)">${weatherIn(430, 100, 140, 140)}</g>
      ${rugs.length ? '' : pimg('kit/rug_default', 290, 505, 460, 111)}
      ${rugs.map(draw).join('')}
      <image href="img/room/attic/roof_l.webp?v=${V}" x="0" y="0" width="300" height="330"/><image href="img/room/attic/roof_r.webp?v=${V}" x="700" y="0" width="300" height="330"/>
      <image href="img/room/attic/post.webp?v=${V}" x="40" y="250" width="16" height="190"/><image href="img/room/attic/post.webp?v=${V}" x="944" y="250" width="16" height="190"/>`;
      return `
      <defs><pattern id="pw-${wl}" width="24" height="24" patternUnits="userSpaceOnUse"><image href="img/room/kit/wall_${wl}.webp?v=${V}" width="24" height="24"/></pattern>
      <pattern id="pf-${fl}" width="48" height="36" patternUnits="userSpaceOnUse"><image href="img/room/kit/floor_${fl}.webp?v=${V}" width="48" height="36"/></pattern>
      <clipPath id="wclip"><rect x="609" y="131" width="134" height="111"/></clipPath></defs>
      <rect width="1000" height="430" fill="url(#pw-${wl})"/>
      <rect y="406" width="1000" height="4" fill="#FFFFFF"/><rect y="410" width="1000" height="14" fill="#FFF4EA"/><rect y="424" width="1000" height="5" fill="#EBCDB8"/><rect y="429" width="1000" height="3" fill="#B07A68" opacity=".55"/>
      <rect y="432" width="1000" height="208" fill="url(#pf-${fl})"/>
      <g shape-rendering="crispEdges">
        <rect y="360" width="1000" height="16" fill="#B07A68" opacity=".05"/><rect y="376" width="1000" height="16" fill="#B07A68" opacity=".07"/><rect y="392" width="1000" height="16" fill="#B07A68" opacity=".10"/>
        <rect width="18" height="408" fill="#B07A68" opacity=".08"/><rect x="18" width="18" height="408" fill="#B07A68" opacity=".04"/>
        <rect x="982" width="18" height="408" fill="#B07A68" opacity=".08"/><rect x="964" width="18" height="408" fill="#B07A68" opacity=".04"/>
        <rect y="432" width="1000" height="22" fill="#7A4A3A" opacity=".16"/><rect y="454" width="1000" height="26" fill="#7A4A3A" opacity=".10"/><rect y="480" width="1000" height="30" fill="#7A4A3A" opacity=".05"/>
        <rect y="592" width="1000" height="48" fill="#FFFFFF" opacity=".06"/>
        <polygon points="575,440 790,440 935,600 690,600" fill="${night ? '#B4C4FF' : '#FFF6D0'}" opacity="${night ? .14 : .30}"/>
        <polygon points="612,452 770,452 882,586 724,586" fill="${night ? '#B4C4FF' : '#FFF6D0'}" opacity="${night ? .12 : .24}"/>
        <polygon points="676,440 688,440 822,600 810,600" fill="#B07A68" opacity=".16"/>
      </g>
      ${pimg('kit/window_' + (night ? 'night' : 'day'), 550, 78.9, 252, 209.1)}
      <g shape-rendering="crispEdges"><rect x="548" y="289" width="256" height="6" fill="#7A4A3A" opacity=".10"/><rect x="552" y="295" width="248" height="6" fill="#7A4A3A" opacity=".05"/></g>
      <g clip-path="url(#wclip)">${weatherIn(605, 127, 142, 119)}</g>
      ${pimg('kit/shelf', 245.8, 176.1, 178.5, 98.6)}
      ${rugs.length ? '' : pimg('kit/rug_default', 270, 497.5, 500, 120.5)}
      ${rugs.map(draw).join('')}
      <g shape-rendering="crispEdges"><ellipse cx="282" cy="497" rx="124" ry="14" fill="#7A4A3A" opacity=".14"/><ellipse cx="282" cy="497" rx="94" ry="9" fill="#7A4A3A" opacity=".14"/></g>
      ${pimg('bed', 177, 340, 210, 157)}`;
    };
    let base;
    if (pix) {
      base = pxBase();
    } else if (!attic) {
      base = `
      <rect width="1000" height="430" fill="url(#rw)"/><rect width="1000" height="430" fill="url(#rp)"/>
      <rect y="410" width="1000" height="24" fill="#fff" opacity=".9"/>
      ${floorSVG(o.floor, 430)}
      <g transform="translate(-40 0)"><rect x="590" y="70" width="250" height="200" rx="26" fill="#fff"/>
      <rect x="606" y="86" width="218" height="168" rx="18" fill="url(#rs)"/>
      ${sun(780, 128)}${night ? [[650, 120], [700, 170], [740, 110], [800, 200], [668, 210]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join('') : '<g fill="#fff"><circle cx="660" cy="190" r="16"/><circle cx="682" cy="180" r="20"/><circle cx="704" cy="192" r="15"/></g>'}
      <clipPath id="wclip"><rect x="606" y="86" width="218" height="168" rx="18"/></clipPath>
      <g clip-path="url(#wclip)">${weatherIn(600, 80, 230, 180)}</g>
      <path d="M715 86 V254 M606 170 H824" stroke="#fff" stroke-width="8"/>
      <path d="M580 64 h270" stroke="${bedS}" stroke-width="8" stroke-linecap="round" opacity=".5"/>
      <path d="M584 68 q20 80 -2 200 q40 -60 30 -200z" fill="${bedC}" opacity=".9"/>
      <path d="M846 68 q-20 80 2 200 q-40 -60 -30 -200z" fill="${bedC}" opacity=".9"/>
      <rect x="575" y="270" width="280" height="16" rx="8" fill="#fff"/></g>
      <rect x="210" y="205" width="230" height="14" rx="7" fill="#F2D3B6"/>
      <g transform="translate(230 150)"><rect width="22" height="55" rx="4" fill="#C9B8FF"/><rect x="26" y="8" width="18" height="47" rx="4" fill="#FFC7D9"/><rect x="48" y="2" width="20" height="53" rx="4" fill="#9FDDB4"/></g>
      ${place.lamp ? '' : `<circle cx="380" cy="190" r="14" fill="#FFE59A" opacity=".8"/>`}
      ${rugs.length ? '' : `<ellipse cx="520" cy="560" rx="250" ry="58" fill="${kcol(kind).rug}"/><ellipse cx="520" cy="560" rx="200" ry="40" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="12 12" opacity=".8"/>`}
      ${rugs.map(draw).join('')}
      <g transform="translate(170 352) scale(.86)">
        <!-- 친구용 폭신 침대: 앞에서 본 둥근 쿠션 침대. 친구가 가운데 앉아 이불을 덮고 잔다 -->
        <ellipse cx="130" cy="172" rx="126" ry="9" fill="#000" opacity=".07"/>
        <path d="M34 132 V64 Q34 18 130 12 Q226 18 226 64 V132 Z" fill="${bedW}" stroke="${bedS}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M48 128 V68 Q48 32 130 26 Q212 32 212 68 V128 Z" fill="#fff" opacity=".45"/>
        <path d="M130 44 c-7 -9 -18 -2 -13 7 l13 12 l13 -12 c5 -9 -6 -16 -13 -7z" fill="${bedC}" stroke="${bedS}" stroke-width="2.4"/>
        ${[[70, 44], [190, 44], [96, 30], [164, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="${bedC}" opacity=".9"/>`).join('')}
        <rect x="34" y="156" width="14" height="16" rx="5" fill="${bedS}" opacity=".75"/><rect x="212" y="156" width="14" height="16" rx="5" fill="${bedS}" opacity=".75"/>
        <ellipse cx="130" cy="138" rx="124" ry="30" fill="${bedC}" stroke="${bedS}" stroke-width="4"/>
        <path d="M14 138 Q130 178 246 138" stroke="#fff" stroke-width="3" fill="none" opacity=".55" stroke-dasharray="9 8"/>
        <ellipse cx="130" cy="128" rx="98" ry="18" fill="#fff" stroke="${bedS}" stroke-width="3" stroke-opacity=".5"/>
        <ellipse cx="130" cy="122" rx="84" ry="11" fill="${bedW}" opacity=".8"/>
        <path d="M88 112 C84 98 98 92 112 96 Q130 90 148 96 C162 92 176 98 172 112 Q130 120 88 112Z" fill="#fff" stroke="${bedS}" stroke-width="3" stroke-opacity=".7"/>
        <path d="M104 102 q26 -6 52 0" stroke="${bedS}" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>
        <path d="M196 124 C214 120 232 124 238 134 L236 152 Q226 160 214 154 Q204 160 196 152 Z" fill="${bedC}" stroke="${bedS}" stroke-width="3" stroke-linejoin="round" opacity=".95"/>
        <path d="M198 132 Q216 128 234 136" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7" stroke-dasharray="5 5"/>
      </g>`;
    } else {
      // 다락방: 비스듬한 지붕, 동그란 창, 나무 기둥
      base = `
      <rect width="1000" height="430" fill="url(#rw)"/><rect width="1000" height="430" fill="url(#rp)"/>
      <rect y="410" width="1000" height="24" fill="#fff" opacity=".9"/>
      ${floorSVG(o.floor, 430)}
      <circle cx="500" cy="170" r="92" fill="#fff"/><circle cx="500" cy="170" r="78" fill="url(#rs)"/>
      ${sun(530, 140)}
      <clipPath id="wclip"><circle cx="500" cy="170" r="78"/></clipPath>
      <g clip-path="url(#wclip)">${weatherIn(420, 90, 160, 160)}</g>
      <path d="M500 92 V248 M422 170 H578" stroke="#fff" stroke-width="7"/>
      ${rugs.length ? '' : `<ellipse cx="520" cy="570" rx="230" ry="52" fill="#F7E7C9"/>`}
      ${rugs.map(draw).join('')}
      <path d="M0 0 L300 0 L0 330 Z" fill="#C99A6E"/><path d="M1000 0 L700 0 L1000 330 Z" fill="#C99A6E"/>
      <path d="M0 330 L300 0 M1000 330 L700 0" stroke="#A8724C" stroke-width="12"/>
      <path d="M0 140 L140 0 M1000 140 L860 0" stroke="#A8724C" stroke-width="6" opacity=".7"/>
      <rect x="40" y="250" width="16" height="190" fill="#A8724C"/><rect x="944" y="250" width="16" height="190" fill="#A8724C"/>`;
    }
    return svg('0 0 1000 640', `
      <defs>${wallDefs(o.wall || 'dots', kind)}
        <linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8E6D6"/><stop offset="1" stop-color="#F1D6C2"/></linearGradient>
        <linearGradient id="rs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
      </defs>
      ${base}
      ${walls.map(draw).join('')}
      ${o.balloons ? [['#F7A0C1', 470, 80], ['#FFD36E', 500, 60], ['#9EC2F2', 530, 86]].map(([c, x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 60 q-6 18 4 40" fill="none" stroke="#B9A7C4" stroke-width="2"/><ellipse cx="0" cy="30" rx="22" ry="28" fill="${c}"/><ellipse cx="-8" cy="20" rx="5" ry="8" fill="#fff" opacity=".5"/></g>`).join('') + '<path d="M420 60 q90 40 180 0" fill="none" stroke="#F7A0C1" stroke-width="4"/>' + [440, 470, 500, 530, 560, 590].map((x, i) => `<path d="M${x} ${70 + Math.sin(i) * 6} l10 22 l10 -22z" fill="${['#FFD36E', '#8FE0C9', '#B9A7F5'][i % 3]}"/>`).join('') : ''}
      ${floors.map(draw).join('')}
      ${night ? '<rect width="1000" height="640" fill="#3E3570" opacity=".22"/>' : ''}
    `, 'xMidYMax slice');
  }
  // 벽지·바닥 견본 그림
  function swatch(type, style, kind) {
    if (pixK(kind)) {
      if (type === 'wall') return svg('0 0 92 92', `<defs><pattern id="swp${style}" width="24" height="24" patternUnits="userSpaceOnUse"><image href="img/room/kit/wall_${style}.webp?v=${VERSION.slice(1)}" width="24" height="24"/></pattern></defs><rect width="92" height="92" fill="url(#swp${style})"/>`);
      return svg('0 380 1000 260', `<defs><pattern id="sfp${style}" width="48" height="36" patternUnits="userSpaceOnUse"><image href="img/room/kit/floor_${style}.webp?v=${VERSION.slice(1)}" width="48" height="36"/></pattern></defs><rect y="430" width="1000" height="210" fill="url(#sfp${style})"/>`, 'xMidYMid slice');
    }
    if (type === 'wall') return svg('0 0 92 92', `<defs>${wallDefs(style, kind)}</defs><rect width="92" height="92" fill="url(#rw)"/><rect width="92" height="92" fill="url(#rp)"/>`).replace(/id="r([wp])"/g, `id="sw$1${style}"`).replace(/url\(#r([wp])\)/g, `url(#sw$1${style})`);
    return svg('0 380 1000 260', `<defs><linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8E6D6"/><stop offset="1" stop-color="#F1D6C2"/></linearGradient></defs>${floorSVG(style, 430)}`, 'xMidYMid slice');
  }

  // ---------- 부엌 ----------
  function kitchen(fill, color, done) {
    const lvl = Math.min(1, fill);
    const h = 54 * lvl;
    if (pixK(CUR_KIND)) {
      // 도트 부엌: 벽 타일, 레시피 메모, 시계, 조리대, 그릇. 그릇 내용물(bowlfill)은 재료가 들어간 만큼 차오른다(그릇 모양 안에서 색을 곱해 입힘)
      const hp = 78 * lvl, V = VERSION.slice(1);
      return svg('0 0 600 420', `
      <defs><pattern id="kpt" width="30" height="30" patternUnits="userSpaceOnUse"><image href="img/room/kitchen/tile.webp?v=${V}" width="30" height="30"/></pattern>
      <mask id="kbm" maskUnits="userSpaceOnUse" x="200" y="200" width="200" height="160"><image href="img/room/kitchen/bowl_mask.webp?v=${V}" x="225" y="228" width="150" height="114"/></mask></defs>
      <rect width="600" height="300" fill="url(#kpt)"/>
      <g shape-rendering="crispEdges"><rect y="230" width="600" height="20" fill="#B07A68" opacity=".04"/><rect y="250" width="600" height="20" fill="#B07A68" opacity=".06"/><rect y="270" width="600" height="20" fill="#B07A68" opacity=".09"/>
      <rect width="14" height="290" fill="#B07A68" opacity=".07"/><rect x="586" width="14" height="290" fill="#B07A68" opacity=".07"/></g>
      ${pimg('kitchen/recipe', 150, 22, 94, 101)}${pimg('kitchen/clock', 345, 18, 103, 101)}
      ${pimg('kitchen/counter', 0, 288, 600, 132)}
      <g class="bowlg"><g transform="translate(360 300) scale(.66) translate(-300 -300)">
        <g shape-rendering="crispEdges"><ellipse cx="300" cy="346" rx="96" ry="12" fill="#7A4A3A" opacity=".16"/><ellipse cx="300" cy="346" rx="70" ry="8" fill="#7A4A3A" opacity=".14"/></g>
        ${pimg('kitchen/bowl', 225, 228, 150, 114)}
        <g mask="url(#kbm)"><rect id="bowlfill" x="215" y="${340 - hp}" width="170" height="${hp + 4}" fill="${color}" style="mix-blend-mode:multiply" opacity=".85"/></g>
        ${done ? '<g fill="#FFD36E"><circle cx="250" cy="215" r="5"/><circle cx="350" cy="210" r="6"/><circle cx="300" cy="196" r="4"/></g>' : ''}</g></g>
      `, 'xMidYMax slice');
    }
    return svg('0 0 600 420', `
      <defs><linearGradient id="kw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E8"/><stop offset="1" stop-color="#FFEBD9"/></linearGradient>
      <pattern id="kt" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="none" stroke="#F8DCC3" stroke-width="2"/></pattern>
      <clipPath id="kb"><path d="M220 270 h160 a80 70 0 0 1 -160 0z"/></clipPath></defs>
      <rect width="600" height="420" fill="url(#kw)"/><rect width="600" height="300" fill="url(#kt)"/>
      <rect x="40" y="60" width="150" height="90" rx="14" fill="#fff" opacity=".9"/><path d="M60 80 h110 M60 105 h80 M60 130 h95" stroke="#F3D3E2" stroke-width="8" stroke-linecap="round"/>
      <g transform="translate(440 60)"><rect width="110" height="110" rx="55" fill="#fff" opacity=".9"/><path d="M55 25 v30 l20 12" stroke="#E5679A" stroke-width="6" stroke-linecap="round" fill="none"/></g>
      <rect x="0" y="300" width="600" height="120" fill="#F7D9C4"/><rect x="0" y="292" width="600" height="18" rx="6" fill="#fff"/>
      <g class="bowlg"><g transform="translate(360 300) scale(.66) translate(-300 -300)"><ellipse cx="300" cy="352" rx="100" ry="14" fill="#E9C2A9" opacity=".7"/>
      <path d="M220 270 h160 a80 70 0 0 1 -160 0z" fill="#EAF4FF" stroke="#9EC2F2" stroke-width="5"/>
      <rect id="bowlfill" x="220" y="${340 - h}" width="160" height="${h + 2}" fill="${color}" clip-path="url(#kb)" opacity=".9"/>
      <path d="M210 270 h180" stroke="#9EC2F2" stroke-width="10" stroke-linecap="round"/>
      ${done ? '<g fill="#FFD36E"><circle cx="250" cy="240" r="5"/><circle cx="350" cy="236" r="6"/><circle cx="300" cy="222" r="4"/></g>' : ''}</g></g>
    `, 'xMidYMax slice');
  }

  // 도트 바느질방(부엌과 같은 600×420 배치): 벽 무늬, 실패 선반, 안내 카드, 바닥, 재단 매트, 핀쿠션
  function sewroomPix() {
    const V = VERSION.slice(1), im = (n, x, y, w, h) => `<image href="img/room/sew/${n}.webp?v=${V}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    return svg('0 0 600 420', `
      <defs><pattern id="swp" width="30" height="30" patternUnits="userSpaceOnUse"><image href="img/room/sew/wall.webp?v=${V}" width="30" height="30"/></pattern>
      <pattern id="swf" width="48" height="36" patternUnits="userSpaceOnUse"><image href="img/room/sew/floor.webp?v=${V}" width="48" height="36"/></pattern></defs>
      <rect width="600" height="300" fill="url(#swp)"/>
      <g shape-rendering="crispEdges"><rect y="230" width="600" height="20" fill="#8F7BE0" opacity=".03"/><rect y="250" width="600" height="20" fill="#8F7BE0" opacity=".05"/><rect y="270" width="600" height="20" fill="#8F7BE0" opacity=".08"/>
      <rect width="14" height="290" fill="#8F7BE0" opacity=".05"/><rect x="586" width="14" height="290" fill="#8F7BE0" opacity=".05"/>
      <rect x="44" y="74" width="196" height="6" fill="#7A4A3A" opacity=".10"/></g>
      ${im('rail', 40, 60, 201, 14)}
      ${[0, 1, 2, 3, 4].map(i => im('spool' + i, 60 + i * 35 - 18, 24, 37, 40)).join('')}
      ${im('card', 470, 78, 90, 122)}
      <rect y="300" width="600" height="120" fill="url(#swf)"/>
      <g shape-rendering="crispEdges"><rect y="292" width="600" height="5" fill="#FFF6EA"/><rect y="297" width="600" height="9" fill="#F2DCC2"/><rect y="306" width="600" height="3" fill="#B07A68" opacity=".55"/>
      <rect y="309" width="600" height="14" fill="#7A4A3A" opacity=".12"/><rect y="323" width="600" height="20" fill="#7A4A3A" opacity=".06"/></g>
      <g shape-rendering="crispEdges"><ellipse cx="362" cy="372" rx="118" ry="10" fill="#7A4A3A" opacity=".14"/></g>
      ${im('mat', 250, 300, 225, 75)}
      <g shape-rendering="crispEdges"><ellipse cx="140" cy="312" rx="30" ry="6" fill="#7A4A3A" opacity=".16"/></g>
      ${im('cushion', 111, 258, 58, 59)}
    `, 'xMidYMax slice');
  }

  // ---------- 재봉 공방 (부엌과 같은 600×420 배치: 작업대 가운데 x=360) ----------
  function sewroom() {
    if (pixK(CUR_KIND)) return sewroomPix();
    return svg('0 0 600 420', `
      <defs><pattern id="sw-dot" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="2.4" fill="#E3D8FF"/><path d="M22 20 l2 4 4 .5 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -.5z" fill="#FFE4EE" transform="scale(.6) translate(14 10)"/></pattern></defs>
      <rect width="600" height="300" fill="#FBF6FF"/><rect width="600" height="300" fill="url(#sw-dot)"/>
      <rect x="40" y="60" width="200" height="12" rx="6" fill="#F2D3B6"/>
      ${[['#F7A0C1', 60], ['#9EC2F2', 95], ['#FFD36E', 130], ['#8FE0C9', 165], ['#C9B8FF', 200]].map(([c, x]) => `<g transform="translate(${x} 28)"><rect x="-10" y="0" width="20" height="32" rx="4" fill="#E8C58F"/><rect x="-8" y="4" width="16" height="24" fill="${c}"/></g>`).join('')}
      <g transform="translate(460 70)"><rect width="110" height="150" rx="10" fill="#fff" stroke="#E3D8FF" stroke-width="3"/><path d="M20 30 h70 M20 60 h50 M20 90 h70 M20 120 h40" stroke="#F3D3E2" stroke-width="6" stroke-linecap="round"/></g>
      <rect x="0" y="300" width="600" height="120" fill="#E8C9A8"/><rect x="0" y="292" width="600" height="16" rx="6" fill="#F2DCC2"/>
      <rect x="250" y="300" width="220" height="70" rx="10" fill="#BDE7D2" stroke="#8FD3B4" stroke-width="3"/>
      ${[280, 310, 340, 370, 400, 430].map(x => `<path d="M${x} 304 v62" stroke="#A9DCC4" stroke-width="2"/>`).join('')}
      <g transform="translate(140 300)"><ellipse cx="0" cy="-14" rx="26" ry="20" fill="#F7A0C1" stroke="#E5679A" stroke-width="3"/>${[[-10, -26], [4, -30], [14, -22], [-4, -18]].map(([x, y], i) => `<path d="M${x} ${y} l-4 -14" stroke="#A8A3B8" stroke-width="2"/><circle cx="${x - 4}" cy="${y - 14}" r="3.4" fill="${['#FFD36E', '#9EC2F2', '#8FE0C9', '#C9B8FF'][i]}"/>`).join('')}</g>
    `, 'xMidYMax slice');
  }


  // ---------- 도트 산책길 (PixelLab AI 소품 + 코드로 그린 이어 붙는 언덕·바다·길 띠, 실험) ----------
  // 소품 그림 크기(그림 칸 수): 놓는 점은 아래 가운데. 용일 때만 쓴다.
  const WP = { sun: [34, 34], moon: [31, 38], cloud1: [42, 32], cloud2: [38, 28], tree1: [48, 55], tree2: [48, 55], pine: [39, 61], pinwheel: [32, 56], berryhouse: [43, 38], nighthouse: [48, 50], sailboat: [41, 52], palm: [44, 51], lighthouse: [25, 60], flower: [30, 32], bush: [18, 22], butterfly: [20, 15], shell: [21, 20], starfish: [19, 18], crab: [40, 28], parasol: [36, 43], berrybush: [36, 25], bee: [15, 15], crate: [36, 31], grass: [18, 17], glowflower: [26, 26], flag: [25, 54], flower_y: [30, 32], flower_l: [30, 32], flower_p: [30, 32] };
  const wimg = (n, x, y, k) => { const [w, h] = WP[n]; return `<image href="img/walk/${n}.webp?v=${VERSION.slice(1)}" x="${(x - w * k / 2).toFixed(0)}" y="${(y - h * k).toFixed(0)}" width="${(w * k).toFixed(0)}" height="${(h * k).toFixed(0)}"/>`; };
  // 이어 붙는 띠: 그림 한 장(tw×th 방 좌표)을 가로로 반복해 너비 W를 채운다. y는 띠의 위쪽
  const wstrip = (id, file, tw, th, W, y) => `<defs><pattern id="${id}" width="${tw}" height="${th}" patternUnits="userSpaceOnUse" y="${y}"><image href="img/walk/${file}.webp?v=${VERSION.slice(1)}" width="${tw}" height="${th}"/></pattern></defs><rect y="${y}" width="${W}" height="${th}" fill="url(#${id})"/>`;
  const mixHex = (a, b, t) => { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, '0')).join(''); };
  // 하늘: 도트 느낌으로 계단처럼 끊어지는 색 띠
  const bandSky = (c0, c1, n = 6) => `linear-gradient(180deg,${Array.from({ length: n }, (_, i) => `${mixHex(c0, c1, i / (n - 1))} ${(i * 100 / n).toFixed(1)}% ${((i + 1) * 100 / n).toFixed(1)}%`).join(',')})`;

  // 도트 산책길 지도(장소 고르는 카드 그림)
  function pathPix(placeId, steps, night, aspect) {
    const W = Math.max(200, Math.round(420 * aspect)), P = DATA.PLACES[placeId], tag = 'p' + placeId;
    const sky = night && placeId !== 'hill' ? ['#4E4A8C', '#8E7DC2'] : P.sky, nodes = pathNodes(W, steps);
    const bands = Array.from({ length: 6 }, (_, i) => `<rect y="${i * 70}" width="${W}" height="71" fill="${mixHex(sky[0], sky[1], i / 5)}"/>`).join('');
    const deco = { garden: ['flower', 'flower_y', 'flower_l', 'bush'], beach: ['shell', 'starfish', 'parasol', 'crab'], berry: ['berrybush', 'crate', 'berrybush', 'berrybush'], hill: ['glowflower', 'grass', 'glowflower', 'grass'] }[placeId];
    const far = placeId === 'beach' ? wstrip('ps' + tag, 'sea', 180, 90, W, 190) : wstrip('pf' + tag, placeId === 'hill' ? 'hills_far_night' : placeId === 'berry' ? 'hills_far_berry' : 'hills_far_day', 240, 285, W, 130);
    return svg(`0 0 ${W} 420`, `
      <g shape-rendering="crispEdges">${bands}</g>
      ${placeId === 'hill' ? wimg('moon', W * .82, 100, 1.7) : wimg('sun', W * .82, 100, 1.7) + wimg('cloud1', W * .22, 110, 1.3)}
      ${far}${wstrip('pm' + tag, placeId === 'beach' ? 'ground_beach' : placeId === 'hill' ? 'hills_mid_night' : placeId === 'berry' ? 'hills_mid_berry' : 'hills_mid_day', placeId === 'beach' ? 240 : 300, placeId === 'beach' ? 108 : 210, W, placeId === 'beach' ? 232 : 215)}
      ${wstrip('pg' + tag, 'ground_' + placeId, 240, 108, W, 312)}
      ${deco.map((n, i) => wimg(n, W * (.14 + i * .24), 336 + (i % 2) * 40, 1.3)).join('')}
      ${nodes.map((x, i) => `<g class="pnode" data-i="${i}"><rect x="${(x - 9).toFixed(0)}" y="${(372 + Math.sin(i) * 6 - 9).toFixed(0)}" width="18" height="18" rx="4" fill="#fff" stroke="#B07A68" stroke-width="3"/></g>`).join('')}
      ${wimg('flag', nodes[steps - 1], 376, 1.1)}
    `, 'xMidYMid meet');
  }

  // ---------- 산책길 ----------
  function path(placeId, steps, night, aspect = 600 / 420) {
    if (pixK(CUR_KIND)) return pathPix(placeId, steps, night, aspect);
    const W = Math.max(200, Math.round(420 * aspect)), k = W / 600;
    const P = DATA.PLACES[placeId];
    const sky = P.sky;
    const deco = {
      garden: () => [80, 170, 260, 350, 440, 520].map((x, i) => `<g transform="translate(${x} ${300 + (i % 2) * 18})"><path d="M0 0 v22" stroke="#6CC08F" stroke-width="3"/><g fill="${['#F7A0C1', '#FFD36E', '#C9B8FF'][i % 3]}"><circle cx="-5" cy="-2" r="5"/><circle cx="5" cy="-2" r="5"/><circle cx="0" cy="-8" r="5"/><circle cx="0" cy="3" r="5"/></g><circle r="3" fill="#fff"/></g>`).join(''),
      beach: () => `<rect x="-700" y="170" width="2000" height="70" fill="#9FD9F2"/><path d="M-660 200 ${'q30 -10 60 0 '.repeat(32)}" stroke="#fff" stroke-width="4" fill="none"/><g transform="translate(470 290)">${DECOR.shell.replace(/<rect[^>]*\/>/, '')}</g>`,
      berry: () => [70, 160, 250, 340, 430, 520].map((x, i) => `<g transform="translate(${x} ${296 + (i % 2) * 16})"><ellipse cx="0" cy="6" rx="22" ry="10" fill="#7FCF95"/><path d="M-6 0 c8 -3 12 5 6 10 c-4 4 -11 2 -10 -3 c0 -4 2 -6 4 -7z" fill="#F2678F"/></g>`).join(''),
      hill: () => [[60, 40], [150, 90], [260, 30], [380, 70], [480, 40], [550, 110], [210, 130]].map(([x, y]) => `<path transform="translate(${x} ${y}) scale(.9)" d="M0 -8 l2.4 5.4 5.8 .6 -4.4 3.8 1.3 5.8 -5.1 -3 -5.1 3 1.3 -5.8 -4.4 -3.8 5.8 -.6z" fill="#FFF3B0"/>`).join('') + '<circle cx="500" cy="70" r="26" fill="#FFF3B0"/><circle cx="488" cy="62" r="24" fill="#8E86D2"/>'
    }[placeId]();
    const nodes = pathNodes(W, steps);
    return svg(`0 0 ${W} 420`, `
      <defs><linearGradient id="ps" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
      <rect width="${W}" height="420" fill="url(#ps)"/><g transform="translate(${(W - 600) / 2} 0)">
      ${placeId !== 'hill' && !night ? '<g fill="#fff" opacity=".9"><circle cx="90" cy="70" r="20"/><circle cx="116" cy="60" r="26"/><circle cx="142" cy="72" r="18"/><circle cx="420" cy="90" r="14"/><circle cx="440" cy="82" r="18"/></g>' : ''}
      </g><path transform="scale(${k} 1)" d="M-20 260 Q150 200 300 240 T620 230 V420 H-20Z" fill="${P.ground}"/>
      <g transform="translate(${(W - 600) / 2} 0)">${deco}</g>
      <path d="M${W * .06} 372 C${W * .27} 352 ${W * .37} 392 ${W * .5} 376 S${W * .77} 352 ${W * .94} 372" stroke="#fff" stroke-width="26" fill="none" stroke-linecap="round" opacity=".85"/>
      ${nodes.map((x, i) => `<g class="pnode" data-i="${i}"><circle cx="${x}" cy="${372 + Math.sin(i) * 6}" r="11" fill="#fff" stroke="#E3C9D9" stroke-width="3"/></g>`).join('')}
      <g transform="translate(${nodes[steps - 1]} ${330})"><path d="M0 40 V0" stroke="#C98A3D" stroke-width="4"/><path d="M0 0 l26 8 l-26 8z" fill="#F28DB2"/></g>
    `, 'xMidYMid meet');
  }
  const pathNodes = (W, steps) => Array.from({ length: steps }, (_, i) => W * .17 + i * (W * .66 / (steps - 1)));

  // 공
  const ball = () => pixK(CUR_KIND) ? `<svg viewBox="0 0 64 64" aria-hidden="true"><image href="img/room/nest/ball.webp?v=${VERSION.slice(1)}" width="64" height="64"/></svg>` : svg('0 0 64 64', `<circle cx="32" cy="32" r="26" fill="#FFF4F8" stroke="#E5679A" stroke-width="3"/><path d="M8 30 q24 -14 48 0 M10 42 q22 12 44 0" fill="none" stroke="#8FE0C9" stroke-width="5"/><path d="M26 7 q-10 25 2 50" fill="none" stroke="#FFD36E" stroke-width="5"/><circle cx="22" cy="20" r="5" fill="#fff"/>`);
  // ---------- 산책 풍경: 세 겹(먼 하늘 · 중간 언덕·바다 · 가까운 길가)이 서로 다른 속도로 지나간다 ----------
  const WALK_F = { far: 1.25, mid: 1.9, near: 2.8 };
  function seeded(seed) { let s = 0; for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function walkScenePix(placeId, aspect, nightNow) {
    const P = DATA.PLACES[placeId], night = placeId === 'hill' || !!nightNow, SKY = night && placeId !== 'hill' ? ['#4E4A8C', '#8E7DC2'] : P.sky;
    const H = 420, V = Math.max(220, Math.round(H * aspect));
    const layer = (f, inner) => svg(`0 0 ${Math.round(V * f)} ${H}`, inner, 'none');
    const rnd = seeded(placeId), R2 = (a, b) => a + rnd() * (b - a), tag = placeId + (night ? 'n' : 'd');
    const wave = (cls, inner) => `<g class="${cls}">${inner}</g>`;
    // 먼 곳: 해·달·구름·별, 멀리 언덕
    const Wf = V * WALK_F.far; let far = '';
    if (night) {
      far += Array.from({ length: Math.round(Wf / 22) }, () => { const x = R2(0, Wf).toFixed(0), y = R2(10, 200).toFixed(0); return `<path d="M${x} ${y - 3} v6 M${x - 3} ${y} h6" stroke="#FFF3B0" stroke-width="2" class="twk" style="animation-delay:${R2(0, 3).toFixed(1)}s"/>`; }).join('');
      far += wimg('moon', V * .8, 108, 1.9);
      if (placeId !== 'beach') far += wstrip('fh' + tag, 'hills_far_night', 240, 285, Math.round(Wf), 160);
    } else {
      far += wimg('sun', V * .78, 108, 1.9);
      far += Array.from({ length: Math.round(Wf / 160) + 2 }, () => { const x = R2(0, Wf), y = R2(60, 170); return wimg(rnd() < .5 ? 'cloud1' : 'cloud2', x, y, 1.3); }).join('');
      if (placeId !== 'beach') far += wstrip('fh' + tag, placeId === 'berry' ? 'hills_far_berry' : 'hills_far_day', 240, 285, Math.round(Wf), 160);
    }
    // 중간: 언덕(또는 바다)과 나무·집·바람개비 / 배·야자수·등대
    const Wm = V * WALK_F.mid; let mid = '';
    if (placeId === 'beach') {
      mid += wstrip('sea' + tag, 'sea', 180, 90, Math.round(Wm), 220);
      for (let x = R2(100, 250); x < Wm - 80; x += R2(260, 420)) {
        const t = rnd();
        mid += t < .4 ? wave('bob', wimg('sailboat', x, 230, 1.4)) : t < .7 ? wimg('palm', x, 232, 1.4) : wimg('lighthouse', x, 232, 1.5);
      }
    } else {
      mid += wstrip('mh' + tag, night ? 'hills_mid_night' : placeId === 'berry' ? 'hills_mid_berry' : 'hills_mid_day', 300, 210, Math.round(Wm), 225);
      for (let x = R2(80, 200); x < Wm - 60; x += R2(170, 320)) {
        const t = rnd();
        if (night) mid += t < .6 ? wimg('pine', x, 290, 1.4) : wimg('nighthouse', x, 290, 1.3);
        else if (placeId === 'berry' && t < .3) mid += wimg('berryhouse', x, 292, 1.4);
        else if (t < .75) mid += wimg(rnd() < .5 ? 'tree1' : 'tree2', x, 294, 1.5);
        else mid += wimg('pinwheel', x, 294, 1.7);
      }
    }
    // 가까운 길가: 땅과 하얀 길 띠, 장소별 소품, 도착 깃발
    const Wn = V * WALK_F.near;
    let near = wstrip('gr' + tag, 'ground_' + placeId + (night && placeId !== 'hill' ? '_n' : ''), 240, 108, Math.round(Wn), 315);
    for (let x = R2(40, 120); x < Wn - 40; x += R2(70, 150)) {
      const y = rnd() < .5 ? R2(335, 356) : R2(402, 414), t = rnd();
      if (placeId === 'garden') near += t < .6 ? wimg(pick2(rnd, ['flower', 'flower_y', 'flower_l', 'flower_p']), x, y, 1.1) : t < .8 ? wimg('bush', x, y, 1.4) : wave('flutter', wimg('butterfly', x, y - 22, 1.4));
      else if (placeId === 'beach') near += t < .35 ? wimg('shell', x, y, 1.0) : t < .6 ? wimg('starfish', x, y, 1.1) : t < .8 ? wave('crab', wimg('crab', x, y, 1.1)) : wimg('parasol', x, y, 1.3);
      else if (placeId === 'berry') near += t < .65 ? wimg('berrybush', x, y, 1.3) : t < .85 ? wave('flutter', wimg('bee', x, y - 30, 1.2)) : wimg('crate', x, y, 1.2);
      else near += t < .5 ? wimg('grass', x, y, 1.3) : t < .8 ? `<rect x="${x.toFixed(0)}" y="${(y - R2(20, 60)).toFixed(0)}" width="5" height="5" fill="#FFF3B0" class="firefly" style="animation-delay:${R2(0, 2).toFixed(1)}s"/>` : wave('glow2', wimg('glowflower', x, y, 1.1));
    }
    const fx = Wn - V * .45;
    near += `<g shape-rendering="crispEdges"><ellipse cx="${fx.toFixed(0)}" cy="374" rx="26" ry="6" fill="#7A4A3A" opacity=".16"/></g>` + wimg('flag', fx, 376, 1.6);
    return { sky: bandSky(SKY[0], SKY[1]), far: layer(WALK_F.far, far), mid: layer(WALK_F.mid, mid), near: layer(WALK_F.near, near) };
  }

  function walkScene(placeId, aspect, nightNow) {
    if (pixK(CUR_KIND)) return walkScenePix(placeId, aspect, nightNow);
    const P = DATA.PLACES[placeId], night = placeId === 'hill' || !!nightNow, SKY = night && placeId !== 'hill' ? ['#4E4A8C', '#8E7DC2'] : P.sky;
    const H = 420, V = Math.max(220, Math.round(H * aspect)); // 화면에 보이는 너비
    const layer = (f, inner) => svg(`0 0 ${Math.round(V * f)} ${H}`, inner, 'none');
    const rnd = seeded(placeId);
    const R2 = (a, b) => a + rnd() * (b - a);
    // 먼 곳
    const Wf = V * WALK_F.far;
    let far = '';
    if (night) {
      far += Array.from({ length: Math.round(Wf / 22) }, () => `<circle cx="${R2(0, Wf).toFixed(0)}" cy="${R2(10, 200).toFixed(0)}" r="${R2(1.2, 3).toFixed(1)}" fill="#FFF3B0" class="twk" style="animation-delay:${R2(0, 3).toFixed(1)}s"/>`).join('');
      far += `<circle cx="${(V * .8).toFixed(0)}" cy="70" r="30" fill="#FFF3B0"/><circle cx="${(V * .8 - 12).toFixed(0)}" cy="62" r="28" fill="${SKY[0]}"/>`;
      if (placeId !== 'beach') far += `<path d="M0 260 ${Array.from({ length: 9 }, (_, i) => `Q${(Wf * (i + .5) / 9).toFixed(0)} ${R2(150, 210).toFixed(0)} ${(Wf * (i + 1) / 9).toFixed(0)} 250`).join(' ')} V${H} H0Z" fill="#6C64B0" opacity=".8"/>`;
    } else {
      far += `<circle cx="${(V * .78).toFixed(0)}" cy="70" r="28" fill="#FFE59A"/><circle cx="${(V * .78).toFixed(0)}" cy="70" r="40" fill="#FFE59A" opacity=".25"/>`;
      far += Array.from({ length: Math.round(Wf / 160) + 2 }, () => { const x = R2(0, Wf), y = R2(30, 140), s = R2(.6, 1.2); return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${s.toFixed(2)})" fill="#fff" opacity=".92"><circle cx="0" cy="0" r="18"/><circle cx="20" cy="-8" r="22"/><circle cx="42" cy="2" r="16"/><rect x="-4" y="0" width="50" height="16" rx="8"/></g>`; }).join('');
      if (placeId !== 'beach') far += `<path d="M0 250 ${Array.from({ length: 7 }, (_, i) => `Q${(Wf * (i + .5) / 7).toFixed(0)} ${R2(150, 200).toFixed(0)} ${(Wf * (i + 1) / 7).toFixed(0)} 245`).join(' ')} V${H} H0Z" fill="${placeId === 'berry' ? '#DCEFD0' : '#CFEBDC'}"/>`;
    }
    // 중간
    const Wm = V * WALK_F.mid;
    let mid = '';
    if (placeId === 'beach') {
      mid += `<rect y="220" width="${Wm.toFixed(0)}" height="90" fill="#8FD3F0"/><rect y="220" width="${Wm.toFixed(0)}" height="20" fill="#B8E5F7"/>`;
      mid += `<path class="wave" d="M0 240 ${Array.from({ length: Math.ceil(Wm / 40) }, () => 'q20 -8 40 0').join(' ')}" stroke="#fff" stroke-width="4" fill="none"/>`;
      for (let x = R2(100, 250); x < Wm - 80; x += R2(260, 420)) {
        const t = rnd();
        if (t < .4) mid += `<g transform="translate(${x.toFixed(0)} 214)" class="bob"><path d="M-24 0 h48 l-8 12 h-32z" fill="#FFB9A6" stroke="#D9776A" stroke-width="2"/><path d="M0 0 v-40 l22 34z" fill="#fff" stroke="#9EC2F2" stroke-width="2"/></g>`;
        else if (t < .7) mid += `<g transform="translate(${x.toFixed(0)} 222)"><ellipse rx="56" ry="12" fill="#F7E2B5"/><path d="M0 -6 q-4 -30 6 -50" stroke="#A8724C" stroke-width="5" fill="none"/><path d="M6 -56 q-26 -4 -34 10 M6 -56 q26 -6 32 8 M6 -56 q-6 -20 -24 -22 M6 -56 q14 -18 30 -16" stroke="#6CC08F" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
        else mid += `<g transform="translate(${x.toFixed(0)} 220)"><path d="M-10 0 l3 -60 h14 l3 60z" fill="#fff" stroke="#E5679A" stroke-width="2"/><path d="M-7 -40 h14 M-8 -22 h16" stroke="#F28DB2" stroke-width="6"/><rect x="-9" y="-72" width="18" height="12" rx="3" fill="#FFE59A"/></g>`;
      }
    } else {
      const col = night ? '#5A8F7E' : placeId === 'berry' ? '#B9E3AE' : '#B5E3C6';
      mid += `<path d="M0 290 ${Array.from({ length: 6 }, (_, i) => `Q${(Wm * (i + .5) / 6).toFixed(0)} ${R2(215, 250).toFixed(0)} ${(Wm * (i + 1) / 6).toFixed(0)} 285`).join(' ')} V${H} H0Z" fill="${col}"/>`;
      for (let x = R2(80, 200); x < Wm - 60; x += R2(170, 320)) {
        const t = rnd();
        if (night) mid += t < .6 ? `<g transform="translate(${x.toFixed(0)} 282)"><path d="M0 0 l-22 0 l22 -70 l22 70z" fill="#3E5F5A"/><path d="M0 -40 l-16 0 l16 -46 l16 46z" fill="#3E5F5A"/></g>` : `<g transform="translate(${x.toFixed(0)} 280)"><rect x="-26" y="-36" width="52" height="36" fill="#8A7BC4"/><path d="M-32 -36 l32 -26 l32 26z" fill="#6E5CA3"/><rect x="-10" y="-26" width="12" height="12" fill="#FFE08A" class="glow2"/></g>`;
        else if (placeId === 'berry' && t < .3) mid += `<g transform="translate(${x.toFixed(0)} 282)"><rect x="-34" y="-44" width="68" height="44" fill="#F2678F"/><path d="M-40 -44 l40 -30 l40 30z" fill="#C9466F"/><rect x="-10" y="-24" width="20" height="24" fill="#fff"/><path d="M-10 -24 l20 24 M10 -24 l-20 24" stroke="#F2678F" stroke-width="2"/></g>`;
        else if (t < .75) { const c = pick2(rnd, ['#8FD8A8', '#9FDDB4', '#7CCB9A']); mid += `<g transform="translate(${x.toFixed(0)} 284)"><rect x="-5" y="-30" width="10" height="30" fill="#B98A6A"/><circle cx="0" cy="-46" r="26" fill="${c}"/><circle cx="-16" cy="-36" r="16" fill="${c}"/><circle cx="16" cy="-36" r="16" fill="${c}"/>${placeId === 'garden' && rnd() < .5 ? '<circle cx="-8" cy="-50" r="4" fill="#F7A0C1"/><circle cx="10" cy="-40" r="4" fill="#FFD36E"/>' : ''}</g>`; }
        else mid += `<g transform="translate(${x.toFixed(0)} 284)"><rect x="-3" y="-70" width="6" height="70" fill="#C99A6E"/><g class="spin" style="transform-origin:0px -70px"><path d="M0 -70 l-6 -34 h12z M0 -70 l34 -6 v12z M0 -70 l6 34 h-12z M0 -70 l-34 6 v-12z" fill="#fff" stroke="#C9B8FF" stroke-width="2"/></g></g>`;
      }
    }
    // 가까운 길가
    const Wn = V * WALK_F.near;
    const ground = { garden: '#BFE8C8', beach: '#FBE7C2', berry: '#C9EBC4', hill: '#7FB3A2' }[placeId];
    let near = `<path d="M0 318 ${Array.from({ length: 10 }, (_, i) => `Q${(Wn * (i + .5) / 10).toFixed(0)} ${R2(300, 326).toFixed(0)} ${(Wn * (i + 1) / 10).toFixed(0)} 318`).join(' ')} V${H} H0Z" fill="${ground}"/>`;
    near += `<path d="M0 384 ${Array.from({ length: 12 }, (_, i) => `Q${(Wn * (i + .5) / 12).toFixed(0)} ${R2(370, 392).toFixed(0)} ${(Wn * (i + 1) / 12).toFixed(0)} 384`).join(' ')}" stroke="${night ? '#A9D8C6' : '#fff'}" stroke-width="30" fill="none" stroke-linecap="round" opacity=".8"/>`;
    for (let x = R2(40, 120); x < Wn - 40; x += R2(70, 150)) {
      const y = rnd() < .5 ? R2(330, 352) : R2(400, 412), t = rnd();
      const g = (s) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})">${s}</g>`;
      if (placeId === 'garden') near += t < .6 ? g(`<path d="M0 0 v-18" stroke="#6CC08F" stroke-width="3"/><g fill="${pick2(rnd, ['#F7A0C1', '#FFD36E', '#C9B8FF', '#FFB9A6'])}"><circle cx="-5" cy="-20" r="5"/><circle cx="5" cy="-20" r="5"/><circle cx="0" cy="-26" r="5"/><circle cx="0" cy="-15" r="5"/></g><circle cy="-20" r="3" fill="#fff"/>`) : t < .8 ? g(`<ellipse cx="0" cy="-8" rx="24" ry="14" fill="#8FD8A8"/><circle cx="-8" cy="-14" r="3" fill="#F2678F"/>`) : g(`<g class="flutter"><path d="M0 -40 c-10 -12 -18 -2 -10 4 c-8 4 0 12 10 2z M0 -40 c10 -12 18 -2 10 4 c8 4 0 12 -10 2z" fill="#FFB3CF" stroke="#E5679A" stroke-width="1.2"/></g>`);
      else if (placeId === 'beach') near += t < .35 ? g(`<path d="M-10 0 c0 -12 20 -12 20 0z" fill="#FFD3C4" stroke="#E7957C" stroke-width="1.6"/><path d="M0 0 v-10 M-6 0 l3 -8 M6 0 l-3 -8" stroke="#E7957C" stroke-width="1.2"/>`) : t < .6 ? g(`<path d="M0 -14 l3 8 9 1 -7 5 3 9 -8 -5 -8 5 3 -9 -7 -5 9 -1z" fill="#FFB27A" stroke="#E0843A" stroke-width="1.4"/>`) : t < .8 ? g(`<g class="crab"><ellipse cx="0" cy="-8" rx="12" ry="8" fill="#F2678F"/><circle cx="-5" cy="-16" r="2.4" fill="#fff"/><circle cx="5" cy="-16" r="2.4" fill="#fff"/><circle cx="-5" cy="-16" r="1.2" fill="#4A3552"/><circle cx="5" cy="-16" r="1.2" fill="#4A3552"/><path d="M-12 -8 l-8 -6 M12 -8 l8 -6 M-8 -2 l-6 4 M8 -2 l6 4" stroke="#F2678F" stroke-width="2.4" stroke-linecap="round"/></g>`) : g(`<path d="M0 0 v-60" stroke="#C99A6E" stroke-width="3"/><path d="M-40 -56 q40 -34 80 0z" fill="#F7A0C1"/><path d="M-13 -56 q13 -30 26 0" fill="#fff"/>`);
      else if (placeId === 'berry') near += t < .65 ? g(`<ellipse cx="0" cy="-6" rx="22" ry="10" fill="#7FCF95"/>${[-10, 2, 12].map(dx => `<path transform="translate(${dx} -6)" d="M0 -5 c6 -1 8 5 5 9 c-2 3 -8 3 -10 0 c-3 -4 -1 -10 5 -9z" fill="#F2678F"/>`).join('')}`) : t < .85 ? g(`<g class="flutter"><ellipse cx="0" cy="-36" rx="6" ry="5" fill="#FFD36E" stroke="#4A3552" stroke-width="1.2"/><path d="M-2 -40 v8 M2 -40 v8" stroke="#4A3552" stroke-width="1.4"/><ellipse cx="-3" cy="-42" rx="4" ry="3" fill="#fff" opacity=".9"/></g>`) : g(`<rect x="-24" y="-46" width="48" height="26" rx="4" fill="#FFF4E0" stroke="#C99A6E" stroke-width="2"/><path d="M0 -20 v20" stroke="#C99A6E" stroke-width="4"/><path d="M-8 -34 c6 -1 8 5 5 9 c-2 3 -8 3 -10 0 c-3 -4 -1 -10 5 -9z" fill="#F2678F" transform="translate(4 2)"/>`);
      else near += t < .5 ? g(`<path d="M-8 0 q-2 -14 -6 -20 M0 0 q0 -16 0 -24 M8 0 q2 -14 6 -20" stroke="#4E8C7B" stroke-width="3" fill="none"/>`) : t < .8 ? g(`<circle cy="-${R2(20, 60).toFixed(0)}" r="4" fill="#FFF3B0" class="firefly" style="animation-delay:${R2(0, 2).toFixed(1)}s"/>`) : g(`<path d="M0 0 v-18" stroke="#4E8C7B" stroke-width="3"/><circle cy="-22" r="6" fill="#C9B8FF" class="glow2"/>`);
    }
    // 도착 깃발: 끝까지 걸었을 때 화면 가운데쯤
    const fx = Wn - V * .45;
    near += `<g transform="translate(${fx.toFixed(0)} 372)"><path d="M0 0 V-60" stroke="#C98A3D" stroke-width="5"/><path d="M0 -60 l40 12 l-40 12z" fill="#F28DB2"/><ellipse cx="0" cy="2" rx="14" ry="4" fill="rgba(0,0,0,.12)"/></g>`;
    return { sky: `linear-gradient(180deg,${SKY[0]},${SKY[1]})`, far: layer(WALK_F.far, far), mid: layer(WALK_F.mid, mid), near: layer(WALK_F.near, near) };
  }
  const pick2 = (rnd, a) => a[Math.floor(rnd() * a.length)];

  // 꾸미기 모드에서 끌 때 손가락을 따라다니는 가구 그림
  function itemAlone(id) {
    if (pixK(CUR_KIND)) {
      if (id === 'rug') return svg('0 0 500 120.5', pimg('kit/rug_item', 0, 0, 500, 120.5), 'none');
      if (PXI.indexOf(id) >= 0) return svg('0 0 64 64', pimg('items/' + id, 0, 0, 64, 64), 'none');
    }
    if (id === 'rug') return svg('-250 -70 500 70', `<ellipse cx="0" cy="-32" rx="250" ry="58" fill="#FFC7D9" stroke="#E5679A" stroke-width="5"/><ellipse cx="0" cy="-32" rx="190" ry="40" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 12"/>`, 'none');
    return svg('0 0 64 64', DECOR[id] || '', 'none');
  }
  // 게임에서 그림을 더하는 장식 (손님이 주는 사진 액자 등)
  function addDecor(id, inner, layer, scale) { DECOR[id] = inner; if (layer) LAYER[id] = layer; if (scale) SCALE[id] = scale; }
  return { pixOn: () => pixK(CUR_KIND), addDecor, kcol, food, item, need, room, kitchen, path, pathNodes, ball, itemBox, itemAlone, clampPos, walkScene, WALK_F, sewroom, layerOf, DEF_POS, WALLS, FLOORS, swatch };
})();
