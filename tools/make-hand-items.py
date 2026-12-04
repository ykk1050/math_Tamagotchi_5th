# 손에 드는 물건(풍선·우산·마법봉·꽃다발)을 옷장 그림 + 펫마다의 손 위치로 만든다.
# AI가 옷 입은 몸을 다시 그린 그림에서 뽑으면 가짜 손·다리가 따라와서, 물건 그림만 정확히 놓는다.
# 사용: python tools/make-hand-items.py   (Pillow 필요) → img/wear/fit/ 그림과 js/pixfit.js 갱신. 새 펫은 PAW 에 손 위치만 더한다.
import json, os, subprocess
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
COLORS = ['pink', 'lav', 'mint', 'sky', 'lemon', 'peach']
UP = 3
# 왼쪽(화면 기준) 앞발·손의 위치, 몸 그림 128칸 기준: 3~10단계
PAW = {
    'dragon': [(43, 86), (41, 86), (44, 86), (43, 86), (43, 87), (43, 87), (42, 87), (44, 91)],
    'bunny': [(48, 93), (48, 94), (48, 94), (47, 94), (48, 94), (48, 94), (48, 94), (51, 105)],
    'cloud': [(38, 80), (37, 80), (37, 80), (37, 80), (36, 80), (37, 80), (37, 80), (49, 84)],
    'puppy': [(50, 103), (43, 102), (43, 102), (42, 102), (43, 101), (43, 101), (43, 101), (46, 105)],
    'kitty': [(46, 103), (42, 104), (42, 104), (42, 104), (42, 104), (42, 104), (42, 104), (45, 105)],
}


def read_fit():
    js = "const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);vm.runInContext(fs.readFileSync('js/pixfit.js','utf8')+';globalThis.F=PIXFIT',c);console.log(JSON.stringify(c.F))"
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))


def write_fit(fit):
    out = ['// 몸에 맞춘 옷 위치 표(자동 생성): 종류 → 단계 → 옷 → [x, y, 가로, 세로(몸 그림 128칸 기준), 색 바꾸기, 층, (몸옷) 원래 몸을 지우기 시작하는 줄]', 'const PIXFIT = {']
    for kind, stages in fit.items():
        out.append(f'  {kind}: {{')
        for st in sorted(stages, key=int):
            row = ', '.join(f'{k}: {json.dumps(v)}' for k, v in stages[st].items()).replace('"', "'")
            out.append(f'    {st}: {{ {row} }},')
        out.append('  },')
    out.append('};')
    open(os.path.join(ROOT, 'js', 'pixfit.js'), 'w', encoding='utf-8', newline='').write('\r\n'.join(out) + '\r\n')


def icon(name, w, h):
    return Image.open(os.path.join(ROOT, 'img', 'wear', name + '.webp')).convert('RGBA').resize((w, h), Image.NEAREST)


def canvas():
    return Image.new('RGBA', (256, 256), (0, 0, 0, 0))  # 몸 그림 128칸 틀 + 사방 64칸 여유


OFF = 64


def balloon(name, px, py):
    c = canvas(); d = ImageDraw.Draw(c)
    src = Image.open(os.path.join(ROOT, 'img', 'wear', name + '.webp')).convert('RGBA')
    ball = src.crop((0, 0, src.width, int(src.height * .56)))  # 그림의 끈은 버리고 풍선만
    ball = ball.crop(ball.getbbox()); bw = 30; bh = round(ball.height * bw / ball.width)
    ball = ball.resize((bw, bh), Image.NEAREST)
    cx, top = max(6, px - 34), py - 76
    kx, ky = cx + OFF, top + bh + OFF - 1
    hx, hy = px + OFF, py + OFF
    d.line([(kx, ky), (kx + (hx - kx) // 4, ky + (hy - ky) // 2), (hx, hy)], fill=(110, 60, 90, 255), width=1)
    c.alpha_composite(ball, (cx - bw // 2 + OFF, top + OFF))
    # 발에 묶은 작은 매듭
    d.rectangle([hx - 2, hy - 1, hx + 2, hy + 1], fill=(240, 100, 140, 255), outline=(110, 30, 60, 255))
    return c


def umbrella(name, px, py):
    c = canvas(); d = ImageDraw.Draw(c)
    src = Image.open(os.path.join(ROOT, 'img', 'wear', name + '.webp')).convert('RGBA')
    top = src.crop((0, 0, src.width, int(src.height * .56)))  # 우산 지붕만 쓰고 살대는 손까지 그린다
    top = top.crop(top.getbbox()); w = 44; h = round(top.height * w / top.width)
    top = top.resize((w, h), Image.NEAREST).rotate(20, Image.NEAREST, expand=True)
    cx, cy = max(10, px - 37), py - 68
    kx, ky, hx, hy = cx + OFF, cy + OFF, px + OFF, py + OFF
    d.line([(kx, ky), (hx, hy)], fill=(90, 45, 30, 255), width=3)
    d.line([(kx, ky), (hx, hy)], fill=(190, 105, 60, 255), width=1)
    d.arc([hx - 5, hy - 1, hx + 1, hy + 7], 0, 180, fill=(90, 45, 30, 255), width=2)  # 갈고리 손잡이
    c.alpha_composite(top, (cx - top.width // 2 + OFF, cy - top.height // 2 + OFF))
    return c


def held(name, px, py, w, h, grip, angle, hole):
    c = canvas(); im = icon(name, w, h)
    pad = Image.new('RGBA', (w * 3, h * 3), (0, 0, 0, 0))
    gx, gy = int(w * grip[0]), int(h * grip[1])
    ox, oy = pad.width // 2 - gx, pad.height // 2 - gy
    pad.alpha_composite(im, (ox, oy))
    pad = pad.rotate(angle, Image.NEAREST, center=(pad.width // 2, pad.height // 2))
    big = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    big.paste(pad, (px + OFF - pad.width // 2 + 128, py + OFF - pad.height // 2 + 128), pad)
    c = big.crop((128, 128, 384, 384))
    if hole:  # 손잡이 위를 발이 덮은 것처럼: 잡는 자리만 비운다
        ImageDraw.Draw(c).ellipse([px + OFF - hole, py + OFF - hole + 1, px + OFF + hole, py + OFF + hole + 1], fill=(0, 0, 0, 0))
    return c


def main():
    fit = read_fit()
    for kind, paws in PAW.items():
        for i, (px, py) in enumerate(paws):
            stage = str(i + 3)
            outdir = os.path.join(ROOT, 'img', 'wear', 'fit', *([stage] if kind == 'dragon' else [kind, stage]))
            row = fit.setdefault(kind, {}).setdefault(stage, {})
            for item, colorable, layer, make in (
                ('balloon', 1, 'hand', lambda n: balloon(n, px, py)),
                ('umbrella', 1, 'hand', lambda n: umbrella(n, px, py)),
                ('wand', 0, 'hand', lambda n: held(n, px, py, 24, 42, (.38, .84), 50, 3)),
                ('bouquet', 0, 'hand', lambda n: held(n, px - 6, py + 6, 28, 35, (.50, .82), 20, 0)),
            ):
                bb = None
                for color in [''] + (COLORS if colorable else []):
                    name = item + ('@' + color if color else '')
                    layer_img = make(name)
                    bb = bb or layer_img.getbbox()
                    cut = layer_img.crop(bb)
                    cut.resize((cut.width * UP, cut.height * UP), Image.NEAREST).save(os.path.join(outdir, name + '.webp'), 'WEBP', lossless=True, quality=100, method=4)
                row[item] = [bb[0] - OFF, bb[1] - OFF, bb[2] - bb[0], bb[3] - bb[1], colorable, layer]
    write_fit(fit)
    print('손 물건 완료')


if __name__ == '__main__':
    main()
