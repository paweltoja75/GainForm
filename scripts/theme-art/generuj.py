"""Generuje zdjęcia motywów, odznaki i faktury liter. Użycie: python generuj.py KATALOG_MODELU realesr-general-x4v3.pth [id…]
Bez listy id robi wszystkie obrazy z obrazy.json, których jeszcze nie ma w src/assets."""
import json
import pathlib
import re
import sys

import numpy as np
import torch
import torch.nn.functional as F
from diffusers import DPMSolverSinglestepScheduler, StableDiffusionXLPipeline
from PIL import Image, ImageDraw, ImageFilter
from torch import nn

HERE = pathlib.Path(__file__).resolve().parent
ASSETS = HERE.parent.parent / 'src' / 'assets'
NEG = 'cartoon, illustration, drawing, vector, flat, cute, childish, text, letters, watermark, logo, signature, frame, border, blurry, low quality, deformed'


class Upscaler(nn.Module):
    """SRVGGNetCompact z Real-ESRGAN: 32 warstwy, powiększenie 4×."""
    def __init__(self):
        super().__init__()
        body = [nn.Conv2d(3, 64, 3, 1, 1), nn.PReLU(64)]
        for _ in range(32):
            body += [nn.Conv2d(64, 64, 3, 1, 1), nn.PReLU(64)]
        self.body = nn.ModuleList(body + [nn.Conv2d(64, 48, 3, 1, 1)])
        self.up = nn.PixelShuffle(4)

    def forward(self, x):
        out = x
        for layer in self.body:
            out = layer(out)
        return self.up(out) + F.interpolate(x, scale_factor=4, mode='nearest')


def sharpen(net, im):
    """Powiększa tło pasami, żeby zmieścić się w pamięci."""
    x = torch.from_numpy(np.array(im)).permute(2, 0, 1)[None].float() / 255
    parts = []
    with torch.inference_mode():
        for y in range(0, im.height, 352):
            end, a, b = min(im.height, y + 352), max(0, y - 16), min(im.height, y + 368)
            parts.append(net(x[:, :, a:b])[0][:, (y - a) * 4:(end - a) * 4])
    big = (torch.cat(parts, 1).clamp(0, 1) * 255).byte().permute(1, 2, 0).numpy()
    return Image.fromarray(big).resize((810, 1782), Image.LANCZOS)


def cut_emblem(im):
    """Kadruje do jasnej ramy odznaki i wtapia brzeg w przezroczystość."""
    a = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(3))).astype(int)
    xs = np.where((np.abs(np.diff(a, axis=1))[:560] > 5).sum(0) > 14)[0]
    ys = np.where((np.abs(np.diff(a, axis=0))[:575] > 5).sum(1) > 30)[0]
    r = min(max(max(xs[-1] - xs[0], ys[-1] - ys[0]) / 2 * 1.06, 190), 320)
    cx, cy = (xs[0] + xs[-1]) / 2, (ys[0] + ys[-1]) / 2
    im = im.crop((int(cx - r), int(cy - r), int(cx + r), int(cy + r))).resize((400, 400), Image.LANCZOS)
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).ellipse((10, 10, 390, 390), fill=255)
    im.putalpha(mask.filter(ImageFilter.GaussianBlur(6)))
    return im.resize((240, 240), Image.LANCZOS)


# Motywy, w których faktura liter zachowuje własne kolory, oraz jasne motywy z ciemnymi literami.
MULTI = set('graffiti neon holo faraon retro katedra maj3 dziecko wielkanoc paczek prima ulica otchlan aurora arcade lato swieta'.split())
LIGHT = {'perla', 'pergamin', 'zen', 'niebo'}


def ink(im, name):
    """Faktura liter: wyrównuje jasność i nakłada akcenty z palety.mjs, żeby napisy były czytelne i w kolorach motywu."""
    a = np.asarray(im.resize((420, 229), Image.LANCZOS)).astype(np.float32) / 255
    top = a.max(2, keepdims=True)
    lo, hi = np.percentile(top, 4), np.percentile(top, 96)
    t = np.clip((top - lo) / (hi - lo + 1e-3), 0, 1)
    if name in LIGHT:
        a = a / np.maximum(top, .02) * (.2 + .42 * t)
    else:
        table = (HERE / 'palety.mjs').read_text('utf8')
        c1, c2 = (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
                  for h in re.search(rf"^  {name}: \['#\w+', '#(\w+)', '#(\w+)'", table, re.M).groups())
        tint = np.where(t < .5, c1 + (c2 - c1) * t * 2, c2 + (1 - c2) * .75 * (t * 2 - 1))
        tint = tint / np.maximum(tint.max(2, keepdims=True), .01) * (.88 + .12 * t)
        raw = a / np.maximum(top, .02) * (.7 + .3 * t)
        grey = raw.mean(2, keepdims=True)
        weight = .12 if name in MULTI else .82
        a = (grey + (raw - grey) * 1.5) * (1 - weight) + tint * weight
        if name in ('maj3', 'listopad11'):  # biało-czerwone litery
            half = (np.arange(a.shape[0]) < a.shape[0] * .52)[:, None, None]
            a = np.where(half, .84 + .16 * t, np.array([.86, .1, .2]) * (.8 + .3 * t))
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


def main():
    model, weights, *ids = sys.argv[1:]
    pipe = StableDiffusionXLPipeline.from_pretrained(model, torch_dtype=torch.bfloat16, variant='fp16', use_safetensors=True)
    pipe.scheduler = DPMSolverSinglestepScheduler.from_config(pipe.scheduler.config, use_karras_sigmas=True, lower_order_final=True)
    net = Upscaler()
    net.load_state_dict(torch.load(weights, weights_only=True, map_location='cpu')['params'])
    net.eval()
    for job in json.loads((HERE / 'obrazy.json').read_text('utf8')):
        kind = job['id'][:2] if job['id'][:2] in ('e-', 't-', 'r-') else ''
        name = job['id'].removeprefix(kind)
        folder, w, h = {'e-': ('emblems', 640, 640), 'r-': ('ranks', 640, 640), 't-': ('ink', 704, 384), '': ('themes', 640, 1408)}[kind]
        out = ASSETS / folder / (name + '.webp')
        if job['id'] not in ids and (ids or out.exists()):
            continue
        with torch.inference_mode():
            im = pipe(prompt=job['prompt'], negative_prompt=NEG + job.get('neg', ''), width=w, height=h, num_inference_steps=5,
                      guidance_scale=2.0, generator=torch.Generator().manual_seed(job['seed'])).images[0]
        if kind in ('e-', 'r-'):
            cut_emblem(im).save(out, quality=82, method=6)
        elif kind == 't-':
            ink(im, name).save(out, quality=80, method=6)
        else:
            sharpen(net, im).save(out, quality=74, method=6)
        print(out.name, flush=True)


main()
