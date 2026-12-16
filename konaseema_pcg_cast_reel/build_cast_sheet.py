"""Builds transparent cast_sprite_sheet.png + matching Y-Up Tangent-Space cast_sprite_sheet_normal.png."""
import shutil, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

BASE = Path(__file__).resolve().parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
HTML = BASE / "cast_sprites.html"

def render_pass(mode: str, out_png: Path, transparent: bool = False):
    prof = BASE / "_chrome_prof"
    prof.mkdir(exist_ok=True)
    cmd = [
        CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
        f"--user-data-dir={prof}", "--hide-scrollbars", "--window-size=2048,1024",
        "--force-device-scale-factor=1", f"--screenshot={out_png}",
    ]
    if transparent:
        cmd.append("--default-background-color=00000000")
    cmd.append(HTML.as_uri() + f"?mode={mode}")
    subprocess.run(cmd, capture_output=True, text=True)
    if not out_png.exists():
        raise RuntimeError(f"Failed to render {mode}")

def gblur(arr: np.ndarray, r: float) -> np.ndarray:
    im = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(radius=r))
    return np.asarray(im, dtype=np.float32) / 255.0

raw_a, raw_h, raw_m = BASE / "_a.png", BASE / "_h.png", BASE / "_m.png"
render_pass("albedo", raw_a, transparent=True)
render_pass("height", raw_h, transparent=False)
render_pass("alpha", raw_m, transparent=False)

alb = np.asarray(Image.open(raw_a).convert("RGBA"), dtype=np.float32) / 255.0
hgt = np.asarray(Image.open(raw_h).convert("L"), dtype=np.float32) / 255.0
msk = np.asarray(Image.open(raw_m).convert("L"), dtype=np.float32) / 255.0

alpha = np.maximum(alb[..., 3], msk)
out_rgba = np.zeros_like(alb)
out_rgba[..., :3] = alb[..., :3]
out_rgba[..., 3] = alpha
Image.fromarray(np.clip(out_rgba * 255.0, 0, 255).astype(np.uint8), mode="RGBA").save(BASE / "cast_sprite_sheet.png")

luma = (0.299 * alb[..., 0] + 0.587 * alb[..., 1] + 0.114 * alb[..., 2]) * alpha
comb_h = (0.52 * gblur(hgt, 6.0) + 0.30 * gblur(hgt, 2.2) + 0.18 * gblur(alpha, 9.0) * alpha + (luma - gblur(luma, 2.0)) * 0.12) * alpha

gx = np.zeros_like(comb_h); gy = np.zeros_like(comb_h)
gx[:, 1:-1] = (comb_h[:, 2:] - comb_h[:, :-2]) * 0.5
gy[1:-1, :] = (comb_h[2:, :] - comb_h[:-2, :]) * 0.5

nx = -gx * 14.0; ny = gy * 14.0; nz = np.ones_like(comb_h)
inv = 1.0 / np.sqrt(nx*nx + ny*ny + nz*nz + 1e-8)
nx = nx * inv * alpha; ny = ny * inv * alpha; nz = nz * inv * alpha + (1.0 - alpha)

norm = np.stack([
    np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
    np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
], axis=-1).astype(np.uint8)
Image.fromarray(norm, mode="RGB").save(BASE / "cast_sprite_sheet_normal.png")

for f in (raw_a, raw_h, raw_m): f.unlink(missing_ok=True)
shutil.rmtree(BASE / "_chrome_prof", ignore_errors=True)
print("Saved cast_sprite_sheet.png + cast_sprite_sheet_normal.png!")
