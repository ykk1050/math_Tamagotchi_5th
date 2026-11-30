// 게임 데이터: 음식(레시피), 장소, 아이템, 바람, 친구별 좋고 싫은 것, 이야기
// 저장 데이터는 id로 가리키므로 id를 바꾸지 말고, 새 것은 뒤에 덧붙인다.
const DATA = (() => {
  const FOODS = {
    milk:    { name: '딸기 우유',   color: '#F7A9C6', steps: [['딸기 넣기', 'drop', 'berry'], ['딸기 으깨기', 'mash'], ['우유 붓기', 'pour', 'milk'], ['꿀 한 숟갈', 'pour', 'honey'], ['살살 흔들기', 'shake']] },
    cake:    { name: '당근 케이크', color: '#FFB27A', steps: [['당근 넣기', 'drop', 'carrot'], ['밀가루 넣기', 'pour', 'flour'], ['반죽 섞기', 'stir'], ['오븐에 굽기', 'bake'], ['크림 올리기', 'top', 'cream']] },
    cotton:  { name: '솜사탕',      color: '#C9B8FF', steps: [['설탕 붓기', 'pour', 'sugar'], ['기계 켜기', 'spin'], ['빙글빙글 감기', 'stir'], ['색 가루 뿌리기', 'sprinkle'], ['막대 꽂기', 'drop', 'stick']] },
    cookie:  { name: '별 쿠키',     color: '#FFD36E', steps: [['버터 넣기', 'drop', 'butter'], ['반죽하기', 'stir'], ['별 모양 찍기', 'mash'], ['오븐에 굽기', 'bake'], ['반짝 가루', 'sprinkle']] },
    pudding: { name: '구름 푸딩',   color: '#FFF1C9', steps: [['우유 붓기', 'pour', 'milk'], ['달걀 톡', 'crack', 'egg'], ['살살 섞기', 'stir'], ['찜기에 찌기', 'steam'], ['구름 크림', 'top', 'cream']] },
    pancake: { name: '꿀 팬케이크', color: '#F2C27B', steps: [['밀가루 넣기', 'pour', 'flour'], ['달걀 톡', 'crack', 'egg'], ['반죽 섞기', 'stir'], ['휙 뒤집기', 'flip'], ['꿀 뿌리기', 'pour', 'honey']] },
    // 생일에만 만드는 케이크 (바람·수첩에는 나오지 않음)
    bdcake:  { name: '생일 케이크', color: '#FFC7D9', party: true, steps: [['밀가루 넣기', 'pour', 'flour'], ['달걀 톡', 'crack', 'egg'], ['반죽 섞기', 'stir'], ['오븐에 굽기', 'bake'], ['딸기 올리기', 'drop', 'berry']] }
  };
  const PLACES = {
    garden: { name: '꽃밭',     sky: ['#DDF1FF', '#F3FBFF'], ground: '#BFE8C8', finds: ['flower', 'plant'], sights: ['나비가 팔랑팔랑 날아가요', '꽃향기가 솔솔 나요', '무당벌레가 인사해요'] },
    beach:  { name: '바닷가',   sky: ['#CFEFFF', '#F2FBFF'], ground: '#FBE7C2', finds: ['shell', 'cushion'], sights: ['파도가 철썩철썩', '갈매기가 끼룩끼룩', '모래가 반짝반짝해요'] },
    berry:  { name: '딸기밭',   sky: ['#FFE7EF', '#FFF7FA'], ground: '#C9EBC4', finds: ['berryhat', 'rug'], sights: ['빨간 딸기가 주렁주렁', '벌이 윙윙 날아다녀요', '달콤한 냄새가 나요'] },
    hill:   { name: '별빛 언덕', sky: ['#7E77C9', '#C9B6EE'], ground: '#A9D8C6', finds: ['lamp', 'crown'], sights: ['별똥별이 쉭 지나가요', '반딧불이가 반짝여요', '달님이 웃고 있어요'] }
  };
  // slot: 꾸미는 자리 / acc: 친구가 쓰는 것
  const ITEMS = {
    flower:   { name: '꽃핀',        kind: 'acc', slot: 'head', price: 20 },
    crown:    { name: '작은 왕관',    kind: 'acc', slot: 'head', price: 30 },
    berryhat: { name: '딸기 모자',    kind: 'acc', slot: 'head', price: 25 },
    scarf:    { name: '포근 목도리',  kind: 'acc', slot: 'neck', price: 20 },
    bow:      { name: '분홍 리본',    kind: 'acc', slot: 'head', price: 15 },
    shell:    { name: '조개 장식',    kind: 'decor', slot: 'sill', price: 15 },
    plant:    { name: '꽃 화분',      kind: 'decor', slot: 'floorL', price: 15 },
    lamp:     { name: '별 조명',      kind: 'decor', slot: 'shelf', price: 20 },
    cushion:  { name: '구름 쿠션',    kind: 'decor', slot: 'floorR', price: 20 },
    rug:      { name: '딸기 러그',    kind: 'decor', slot: 'rug', price: 25 },
    frame:    { name: '우리 사진 액자', kind: 'decor', slot: 'wall', price: 15 },
    phat:     { name: '생일 고깔모자', kind: 'acc', slot: 'head', price: 0, gift: true },
    earmuff:  { name: '폭신 귀마개',   kind: 'acc', slot: 'head', price: 20 },
    beret:    { name: '보라 베레모',   kind: 'acc', slot: 'head', price: 20 },
    strawhat: { name: '밀짚모자',     kind: 'acc', slot: 'head', price: 25 },
    glasses:  { name: '동그란 안경',   kind: 'acc', slot: 'face', price: 20 },
    sticker:  { name: '하트 볼 스티커', kind: 'acc', slot: 'face', price: 10 },
    freckle:  { name: '별 주근깨',     kind: 'acc', slot: 'face', price: 10 },
    pearl:    { name: '진주 목걸이',   kind: 'acc', slot: 'neck', price: 25 },
    tie:      { name: '나비넥타이',    kind: 'acc', slot: 'neck', sew: true },
    apron:    { name: '앞치마',       kind: 'acc', slot: 'body', sew: true },
    cape:     { name: '별 망토',      kind: 'acc', slot: 'body', sew: true },
    pajama:   { name: '별 잠옷',      kind: 'acc', slot: 'body', sew: true },
    dress:    { name: '물방울 원피스', kind: 'acc', slot: 'body', sew: true },
    balloon:  { name: '풍선',         kind: 'acc', slot: 'hand', price: 15 },
    umbrella: { name: '우산',         kind: 'acc', slot: 'hand', price: 20 },
    wand:     { name: '요술봉',       kind: 'acc', slot: 'hand', price: 30 },
    bouquet:  { name: '꽃다발',       kind: 'acc', slot: 'hand', price: 15 },
    bag:      { name: '작은 가방',     kind: 'acc', slot: 'back', sew: true },
    wings:    { name: '나비 날개',     kind: 'acc', slot: 'back', price: 35 },
    chair:    { name: '별 의자',      kind: 'decor', price: 20 },
    table:    { name: '동그란 탁자',   kind: 'decor', price: 25 },
    teddy:    { name: '곰 인형',      kind: 'decor', price: 30 },
    books:    { name: '책 더미',      kind: 'decor', price: 15 },
    cactus:   { name: '선인장 화분',   kind: 'decor', price: 15 },
    heart:    { name: '하트 쿠션',     kind: 'decor', price: 20 },
    mobile:   { name: '별달 모빌',     kind: 'decor', price: 25 },
    lights:   { name: '반짝 전구',     kind: 'decor', price: 30 },
    piano:    { name: '꼬마 피아노',   kind: 'decor', price: 40 },
    vase:     { name: '꽃병',         kind: 'decor', price: 15 },
    toybox:   { name: '장난감 상자',   kind: 'decor', price: 25 },
    mirror:   { name: '거울',         kind: 'decor', price: 25 },
    feather:  { name: '깃털 낚싯대',   kind: 'decor', toy: true, price: 25 },
    bubbles:  { name: '비눗방울 통',   kind: 'decor', toy: true, price: 20 },
    blocks:   { name: '블록 상자',     kind: 'decor', toy: true, price: 30 },
    plane:    { name: '종이비행기',    kind: 'decor', toy: true, price: 15 },
    yarn:     { name: '털실 공',       kind: 'decor', toy: true, price: 20 },
    partyballoon: { name: '생일 풍선',   kind: 'decor', price: 10 },
    // 손님 호감도 ♥5가 되면 편지와 함께 받는 사진 액자 (상점에서 팔지 않음)
    frame_squirrel: { name: '토리의 사진 액자', kind: 'decor', price: 0, gift: true },
    frame_penguin:  { name: '펭이의 사진 액자', kind: 'decor', price: 0, gift: true },
    frame_hedgehog: { name: '도치의 사진 액자', kind: 'decor', price: 0, gift: true },
    frame_owl:      { name: '부엉이 박사의 사진 액자', kind: 'decor', price: 0, gift: true }
  };
  const CARE = {
    pet:    { name: '쓰다듬기',   wish: '쓰다듬어 줬으면 좋겠어…' },
    bath:   { name: '뽀득뽀득 목욕',  wish: '몸이 꼬질꼬질해. 씻고 싶어!' },
    play:   { name: '수수께끼 방울 놀이', wish: '방울 놀이 하고 싶어! 내가 문제 낼게!' },
    nap:    { name: '낮잠 재우기', wish: '하암… 졸려. 자고 싶어' },
    // 알 돌보기
    warm:   { name: '담요 덮기', wish: '(알이 조금 추운가 봐요)' },
    cool:   { name: '부채질', wish: '(알이 조금 더운가 봐요)' },
    sing:   { name: '노래 불러 주기', wish: '(알이 노래를 듣고 싶은가 봐요)' }
  };
  // 친구마다 좋아하는 것과 싫어하는 것 (친구 수첩에서 하나씩 알아낸다)
  const TASTE = {
    cloud: {
      food: { bdcake: 'love', cotton: 'love', pudding: 'love', milk: 'like', cookie: 'like', pancake: 'like', cake: 'hate' },
      place: { hill: 'love', beach: 'like', garden: 'like', berry: 'like' },
      acc: { crown: 'love', scarf: 'like', flower: 'like', bow: 'like', berryhat: 'hate', phat: 'love', cape: 'love', wand: 'love', umbrella: 'hate' }
    },
    bunny: {
      food: { bdcake: 'love', cake: 'love', milk: 'love', cookie: 'like', pudding: 'like', pancake: 'like', cotton: 'hate' },
      place: { berry: 'love', garden: 'like', beach: 'like', hill: 'like' },
      acc: { flower: 'love', berryhat: 'like', bow: 'like', scarf: 'like', crown: 'hate', phat: 'love', dress: 'love', bouquet: 'love', earmuff: 'hate' }
    },
    puppy: {
      food: { bdcake: 'love', cookie: 'love', pancake: 'love', milk: 'like', cake: 'like', pudding: 'like', cotton: 'hate' },
      place: { garden: 'love', beach: 'like', berry: 'like', hill: 'like' },
      acc: { scarf: 'love', phat: 'love', cape: 'love', bow: 'like', flower: 'like', crown: 'like', berryhat: 'like', earmuff: 'hate', glasses: 'hate' }
    },
    kitty: {
      food: { bdcake: 'love', milk: 'love', pudding: 'love', cookie: 'like', pancake: 'like', cake: 'like', cotton: 'hate' },
      place: { beach: 'love', berry: 'like', garden: 'like', hill: 'like' },
      acc: { bow: 'love', crown: 'love', pearl: 'love', dress: 'like', flower: 'like', scarf: 'like', umbrella: 'like', phat: 'hate', earmuff: 'hate' }
    },
    dragon: {
      food: { bdcake: 'love', pancake: 'love', cotton: 'love', cookie: 'like', cake: 'like', milk: 'like', pudding: 'hate' },
      place: { hill: 'love', garden: 'like', beach: 'like', berry: 'like' },
      acc: { crown: 'love', wand: 'love', cape: 'love', pearl: 'like', glasses: 'like', scarf: 'like', bow: 'like', berryhat: 'hate', earmuff: 'hate' }
    }
  };
  const TASTE_LINE = {
    cloud: {
      food: { love: ['우와아, {x}! 이거 세상에서 제일 좋아해!', '{x}… 입에서 사르르 녹아. 행복해.'], like: ['냠냠, {x} 맛있다!', '{x} 좋아. 고마워!'], hate: ['음… {x}는 조금 딱딱해서 별로야. 그래도 고마워.', '{x}는 내 입맛엔 좀… 헤헤, 미안.'] },
      place: { love: ['여기야, 여기! {x}는 내가 태어난 곳이랑 닮았어.'], like: ['{x} 좋다! 바람이 상쾌해.'] },
      acc: { love: ['{x}! 나 진짜 요정 같지? 너무 마음에 들어!'], like: ['{x} 잘 어울려?'], hate: ['{x}는… 왠지 나랑 안 어울리는 것 같아.'] }
    },
    bunny: {
      food: { love: ['꺄아, {x}! 내가 제일제일 좋아하는 거야!', '{x}… 귀가 저절로 쫑긋해져!'], like: ['냠냠, {x} 맛있다!', '{x} 좋아좋아!'], hate: ['으… {x}는 끈적끈적해서 싫어. 그래도 고마워.', '{x}는 수염에 붙어서 별로야…'] },
      place: { love: ['딸기밭이다! 여기 내 고향이야! 깡총깡총!'], like: ['{x} 좋다! 신나게 뛰어 볼래!'] },
      acc: { love: ['{x}! 너무 예쁘다, 거울 보여 줘!'], like: ['{x} 귀여워?'], hate: ['{x}는 귀 사이에서 자꾸 미끄러져…'] }
    },
    puppy: {
      food: { love: ['멍멍! {x}! 내가 제일제일 좋아하는 거야!', '{x}… 꼬리가 저절로 빙글빙글 돌아!'], like: ['냠냠, {x} 맛있다!', '{x} 좋아좋아!'], hate: ['으… {x}는 털에 달라붙어서 싫어. 그래도 고마워.', '{x}는 끈적끈적해서 별로야…'] },
      place: { love: ['꽃밭이다! 여기서 마음껏 뛰고 싶었어! 멍멍!'], like: ['{x} 좋다! 냄새 맡을 게 가득해!'] },
      acc: { love: ['{x}! 나 진짜 멋지지? 거울 보여 줘!'], like: ['{x} 어울려?'], hate: ['{x}는 귀가 답답해서 싫어…'] }
    },
    kitty: {
      food: { love: ['냥! {x}! 내가 제일 좋아하는 거야. 골골골!', '{x}… 수염이 파르르 떨릴 만큼 맛있어!'], like: ['냠냠, {x} 맛있다!', '{x} 좋아.'], hate: ['흥… {x}는 수염에 붙어서 싫어. 그래도 고마워.', '{x}는 끈적끈적해서 별로야…'] },
      place: { love: ['바닷가다! 생선 냄새! 여기 너무 좋아!'], like: ['{x} 좋다! 바람이 상쾌해.'] },
      acc: { love: ['{x}! 나 진짜 우아하지? 너무 마음에 들어!'], like: ['{x} 귀여워?'], hate: ['{x}는 귀 사이가 답답해서 싫어…'] }
    },
    dragon: {
      food: { love: ['크앙! {x}! 내가 제일제일 좋아하는 거야!', '{x}… 너무 맛있어서 불꽃이 퐁 나왔어!'], like: ['냠냠, {x} 맛있다!', '{x} 좋아좋아!'], hate: ['으… {x}는 너무 흐물흐물해서 별로야. 그래도 고마워.', '{x}는 내 입맛엔 좀… 헤헤, 미안.'] },
      place: { love: ['별빛 언덕이다! 여기서 별을 보며 날고 싶었어! 크앙!'], like: ['{x} 좋다! 바람 타고 날기 딱 좋아!'] },
      acc: { love: ['{x}! 나 진짜 멋진 용 같지? 너무 마음에 들어!'], like: ['{x} 어울려?'], hate: ['{x}는 뿔에 자꾸 걸려서 싫어…'] }
    }
  };
  // 우정 단계에서 열리는 이야기
  const STORY = {
    cloud: [
      { lv: 2, title: '구름의 고향', lines: ['있잖아, 나 사실 비밀이 하나 있어.', '나는 아주 높은 하늘, 별들이 사는 곳에서 왔어.', '어느 날 별똥별이 지나가다가 나를 톡 건드렸는데…', '눈을 떠 보니 이 둥지 안 알 속이었어.', '처음엔 무서웠는데, 네가 와 줘서 지금은 하나도 안 무서워.'] },
      { lv: 4, title: '비 오는 날', lines: ['나는 기분이 슬프면 몸에서 비가 내려.', '예전에는 그게 싫었어. 다들 비를 싫어하잖아.', '그런데 너랑 꽃밭에 갔을 때, 내 비 덕분에 꽃이 자랐잖아.', '그때 알았어. 내 눈물도 쓸모가 있구나.', '고마워. 네가 알려 준 거야.'] },
      { lv: 6, title: '제일 친한 친구', lines: ['오늘은 꼭 하고 싶은 말이 있어.', '하늘에는 구름이 아주 많지만, 서로 이름을 부르진 않아.', '그런데 너는 매일 내 이름을 불러 줘.', '그래서 나도 정했어.', '너는 내 제일 친한 친구야. 앞으로도 쭉!'] }
    ],
    bunny: [
      { lv: 2, title: '딸기밭에서 온 알', lines: ['나 어디서 왔는지 알려 줄까?', '나는 커다란 딸기밭 한가운데서 굴러왔어.', '데굴데굴 굴러서 언덕을 넘고 개울을 건너서…', '이 둥지에 쏙 들어갔지!', '그래서 딸기 냄새만 맡으면 마음이 콩콩 뛰어.'] },
      { lv: 4, title: '천둥이 무서워', lines: ['음… 이건 너한테만 말하는 건데.', '나는 천둥소리가 엄청 무서워.', '우르릉 쾅 하면 귀를 접고 이불 속에 숨어.', '근데 너랑 있으면 이상하게 덜 무서워.', '다음에 천둥 치면… 옆에 있어 줄 거지?'] },
      { lv: 6, title: '제일 친한 친구', lines: ['나 오늘 깡총 연습 백 번 했어!', '왜냐면 너한테 보여 주고 싶었거든.', '나는 신나는 일이 생기면 제일 먼저 네 얼굴이 떠올라.', '그게 제일 친한 친구라는 뜻이래.', '너는 내 제일제일 친한 친구야!'] }
    ],
    puppy: [
      { lv: 2, title: '꽃밭에서 온 알', lines: ['나 어디서 왔는지 알려 줄까?', '나는 꽃밭 한구석, 커다란 나무 아래에 있었어.', '데굴데굴 언덕을 넘다가 나비를 따라가고 싶었는데, 알이라서 못 쫓아갔지 뭐야.', '그러다 이 둥지에 쏙 들어갔어!', '그래서 꽃 냄새만 맡으면 꼬리가 저절로 흔들려.'] },
      { lv: 4, title: '혼자 있는 건 싫어', lines: ['음… 이건 너한테만 말하는 건데.', '나는 혼자 있으면 조금 무서워.', '문밖에서 발소리가 나면 네가 왔나 하고 귀를 쫑긋 세워.', '그래서 네가 오면 꼬리가 멈추질 않는 거야.', '다음에도… 꼭 다시 와 줄 거지?'] },
      { lv: 6, title: '제일 친한 친구', lines: ['나 오늘 공 물어 오기를 백 번 연습했어!', '왜냐면 너한테 보여 주고 싶었거든.', '강아지는 좋아하는 친구를 끝까지 기억한대.', '나는 너를 제일 오래, 제일 많이 기억할 거야.', '너는 내 제일제일 친한 친구야!'] }
    ],
    kitty: [
      { lv: 2, title: '바닷가에서 온 알', lines: ['나 어디서 왔는지 궁금해?', '나는 바닷가 작은 배 안, 그물 사이에 있었어.', '파도가 출렁출렁 흔들어 줘서 계속 꾸벅꾸벅 잤지.', '눈을 떠 보니 이 둥지 안이었어!', '그래서 바다 냄새를 맡으면 마음이 편안해져.'] },
      { lv: 4, title: '새침한 이유', lines: ['있잖아… 나 가끔 새침하게 굴잖아.', '사실은 부끄러워서 그래.', '좋아한다고 말하려고 하면 수염이 파르르 떨려.', '그래서 대신 골골 소리를 내는 거야.', '내가 골골거리면… 좋아한다는 뜻이야. 비밀이야!'] },
      { lv: 6, title: '제일 친한 친구', lines: ['오늘은 꼭 하고 싶은 말이 있어.', '고양이는 아무한테나 배를 보여 주지 않아.', '그런데 나는 너한테 보여 줬잖아.', '그건 너를 제일 믿는다는 뜻이야.', '너는 내 제일 친한 친구야. 앞으로도 쭉!'] }
    ],
    dragon: [
      { lv: 2, title: '보석 동굴에서 온 알', lines: ['나 어디서 왔는지 알려 줄까?', '나는 별빛 언덕 아래, 반짝이는 보석 동굴에 있었어.', '보석들 사이에 섞여 있어서 아무도 내가 알인 줄 몰랐대.', '그런데 반짝 별똥별이 떨어지면서 나를 이 둥지로 데려다줬어!', '그래서 반짝이는 걸 보면 마음이 콩콩 뛰어.'] },
      { lv: 4, title: '불꽃이 무서워', lines: ['음… 이건 너한테만 말하는 건데.', '나는 사실 내 불꽃이 조금 무서워.', '누가 다칠까 봐, 뭐가 탈까 봐 걱정돼.', '그런데 네가 그랬잖아. 조심하면 따뜻한 불꽃이 된다고.', '이제는 추운 친구한테 따뜻한 바람을 불어 줄 수 있어!'] },
      { lv: 6, title: '제일 친한 친구', lines: ['나 오늘 날기 연습을 백 번 했어!', '왜냐면 너를 태우고 하늘을 날고 싶거든.', '용은 제일 소중한 보물을 꼭 지킨대.', '나한테 제일 소중한 보물은 바로 너야.', '너는 내 제일제일 친한 친구야!'] }
    ]
  };
  const FRIEND_XP = [0, 0, 30, 90, 180, 300, 450, 650, 900, 1200, 1600];
  return { FOODS, PLACES, ITEMS, CARE, TASTE, TASTE_LINE, STORY, FRIEND_XP };
})();
