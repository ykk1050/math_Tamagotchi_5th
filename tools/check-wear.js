// 도트 캐릭터 옷 누락 점검: 모든 도트 캐릭터의 3~10단계에, 모든 옷의 '몸에 맞춘 층'이 있어야 한다.
// 사용: node tools/check-wear.js   (빠진 것이 있으면 목록을 보여 주고 실패로 끝난다)
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const ctx = { window: {}, document: {}, location: { search: '' }, URLSearchParams, console };
vm.createContext(ctx);
let art = read('js/art.js');
// Art 모듈 안의 표를 꺼내기 위해 pixWear 앞에 한 줄을 끼워 넣는다
const mark = '  function pixWear(';
if (!art.includes(mark)) throw new Error('art.js에서 pixWear를 찾지 못했습니다');
art = art.replace(mark, '  globalThis.__pix = { PIX, PIXWEAR };\n' + mark);
vm.runInContext(read('js/version.js'), ctx);
if (fs.existsSync(path.join(root, 'js/pixfit.js'))) vm.runInContext(read('js/pixfit.js'), ctx);
vm.runInContext(art, ctx);
const { PIX, PIXWEAR } = ctx.__pix;
const PIXFIT = vm.runInContext("typeof PIXFIT !== 'undefined' ? PIXFIT : {}", ctx);

const items = Object.keys(PIXWEAR);
const colors = ['pink', 'lav', 'mint', 'sky', 'lemon', 'peach'];
const bad = [];
for (const kind of Object.keys(PIX)) {
  const table = {};
  for (let s = 3; s <= 10; s++) table[s] = Object.assign({}, (PIX[kind].fit || {})[s], (PIXFIT[kind] || {})[s]);
  for (let stage = 3; stage <= 10; stage++) {
    if (!PIX[kind].stages[stage]) { bad.push(`${kind} ${stage}단계: 몸 그림 위치(stages)가 없음`); continue; }
    const dir = path.join(root, 'img/wear/fit', kind === 'dragon' ? `${stage}` : `${kind}/${stage}`);
    const miss = [];
    for (const id of items) {
      const f = (table[stage] || {})[id];
      if (!f) { miss.push(id); continue; }
      // 몸옷은 원래 몸을 갈아 끼우는 방식(7번째 값), 위에 얹기만 하면 팔다리가 겹친다
      if (['dress', 'pajama', 'apron'].includes(id) && f[6] === undefined) miss.push(id + '(몸 갈아 끼우기 없음)');
      const files = [id, ...(f[4] ? colors.map((c) => `${id}@${c}`) : []), ...(f[6] !== undefined ? [`${id}.skin`] : [])];
      if (files.some((n) => !fs.existsSync(path.join(dir, n + '.webp')))) miss.push(id + '(그림 파일)');
    }
    if (miss.length) bad.push(`${kind} ${stage}단계: ${miss.length}개 빠짐 - ${miss.join(', ')}`);
  }
}
if (bad.length) { console.error('몸에 맞춘 옷이 빠진 곳:\n' + bad.join('\n')); process.exit(1); }
console.log(`옷 점검 통과: ${Object.keys(PIX).join(', ')} × 3~10단계 × ${items.length}가지`);
