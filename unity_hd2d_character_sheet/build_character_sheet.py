"""
Konaseema Raithu ("Ramayya") — Unity URP HD-2D Character Sheet Builder
100% procedural (HTML5 Canvas vector + NumPy tangent-space normal map + Blinn-Phong URP lit preview).
Zero AI image models used.
"""

import os
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE_DIR = Path(__file__).resolve().parent
HTML_PATH = BASE_DIR / "generate_sprites.html"
CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

RAW_ALBEDO = BASE_DIR / "_raw_albedo.png"
RAW_HEIGHT = BASE_DIR / "_raw_height.png"
RAW_ALPHA = BASE_DIR / "_raw_alpha.png"

OUT_SPRITE = BASE_DIR / "ramayya_sprite_sheet.png"
OUT_NORMAL = BASE_DIR / "ramayya_sprite_sheet_normal.png"
OUT_PRESENTATION = BASE_DIR / "ramayya_character_sheet_presentation.png"


def render_chrome_pass(mode: str, out_png: Path, transparent: bool = False):
    url = HTML_PATH.as_uri() + f"?mode={mode}"
    profile_dir = BASE_DIR / "_chrome_profile"
    profile_dir.mkdir(exist_ok=True)
    cmd = [
        CHROME_PATH,
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--disable-crash-reporter",
        f"--user-data-dir={profile_dir}",
        "--hide-scrollbars",
        "--window-size=2048,1024",
        "--force-device-scale-factor=1",
        f"--screenshot={out_png}",
    ]
    if transparent:
        cmd.append("--default-background-color=00000000")
    cmd.append(url)
    res = subprocess.run(cmd, capture_output=True, text=True)
    if not out_png.exists():
        raise RuntimeError(f"Chrome failed (rc={res.returncode}) to produce {out_png}: {res.stderr}")
    print(f"Rendered {mode} -> {out_png.name}")


def gaussian_blur_np(arr: np.ndarray, radius: float) -> np.ndarray:
    """Fast high-quality Gaussian blur on a float32 [0..1] 2D array via Pillow."""
    img = Image.fromarray(np.clip(arr * 255.0, 0, 255).astype(np.uint8), mode="L")
    img = img.filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(img, dtype=np.float32) / 255.0


def build_sprite_and_normal_map():
    # 1. Load albedo (with alpha from Chrome) and alpha mask
    albedo_img = Image.open(RAW_ALBEDO).convert("RGBA")
    height_img = Image.open(RAW_HEIGHT).convert("L")
    alpha_img = Image.open(RAW_ALPHA).convert("L")

    albedo_np = np.asarray(albedo_img, dtype=np.float32) / 255.0
    height_np = np.asarray(height_img, dtype=np.float32) / 255.0
    alpha_np = np.asarray(alpha_img, dtype=np.float32) / 255.0

    # Combine Chrome's native alpha with explicit alpha pass for clean anti-aliased edges
    final_alpha = np.maximum(albedo_np[..., 3], alpha_np)
    out_rgba = np.zeros_like(albedo_np)
    out_rgba[..., :3] = albedo_np[..., :3]
    out_rgba[..., 3] = final_alpha

    Image.fromarray(np.clip(out_rgba * 255.0, 0, 255).astype(np.uint8), mode="RGBA").save(OUT_SPRITE)
    print(f"Saved transparent Unity sprite sheet -> {OUT_SPRITE.name}")

    # 2. Multi-scale Anatomical Height -> Unity URP Tangent-Space Normal Map
    # Combine macro spherical/cylindrical height (smoothed) + fine cloth/detail micro-height + soft silhouette pillowing
    macro_h = gaussian_blur_np(height_np, radius=6.0)
    mid_h = gaussian_blur_np(height_np, radius=2.2)
    pillow_h = gaussian_blur_np(final_alpha, radius=9.0) * final_alpha

    # Luminance micro-detail from albedo (gives woven plaid & paddy grain subtle normal relief)
    luma = (0.299 * albedo_np[..., 0] + 0.587 * albedo_np[..., 1] + 0.114 * albedo_np[..., 2]) * final_alpha
    micro_h = (luma - gaussian_blur_np(luma, radius=2.0)) * 0.12

    combined_h = (0.52 * macro_h + 0.30 * mid_h + 0.18 * pillow_h + micro_h) * final_alpha

    # Scharr-like gradient for smooth, artifact-free normals
    gx = np.zeros_like(combined_h)
    gy = np.zeros_like(combined_h)
    gx[:, 1:-1] = (combined_h[:, 2:] - combined_h[:, :-2]) * 0.5
    gy[1:-1, :] = (combined_h[2:, :] - combined_h[:-2, :]) * 0.5

    # Strength tuned for Unity URP HD-2D dramatic 3D light wrap
    strength = 14.0
    nx = -gx * strength
    ny = gy * strength  # OpenGL/Unity tangent-space Y-up (green = up)
    nz = np.ones_like(combined_h)

    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    nx *= inv_len
    ny *= inv_len
    nz *= inv_len

    # Blend smoothly to flat tangent normal (0, 0, 1) outside sprite alpha
    mask = final_alpha
    nx = nx * mask
    ny = ny * mask
    nz = nz * mask + (1.0 - mask) * 1.0

    norm_rgb = np.zeros((combined_h.shape[0], combined_h.shape[1], 3), dtype=np.uint8)
    norm_rgb[..., 0] = np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    norm_rgb[..., 1] = np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
    norm_rgb[..., 2] = np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)

    Image.fromarray(norm_rgb, mode="RGB").save(OUT_NORMAL)
    print(f"Saved Unity URP Tangent-Space Normal Map -> {OUT_NORMAL.name}")

    return out_rgba, np.stack([nx, ny, nz], axis=-1)


def simulate_urp_hd2d_lighting(
    albedo_rgba: np.ndarray,
    normal_xyz: np.ndarray,
    key_dir,
    key_color,
    ambient_color,
    rim_dir,
    rim_color,
    bg_top,
    bg_bot,
    exposure: float = 1.08,
) -> Image.Image:
    """
    Real normal-mapped 3D lighting simulation (Half-Lambert diffuse + Blinn-Phong specular + Rim light)
    demonstrating how Unity URP 3D lights wrap around our flat 2D sprite using the custom normal map.
    """
    h, w, _ = albedo_rgba.shape
    rgb = albedo_rgba[..., :3]
    alpha = albedo_rgba[..., 3:4]

    # Normalize light vectors
    kd = np.array(key_dir, dtype=np.float32)
    kd /= np.linalg.norm(kd)
    rd = np.array(rim_dir, dtype=np.float32)
    rd /= np.linalg.norm(rd)
    view_dir = np.array([0.0, 0.0, 1.0], dtype=np.float32)

    # Key directional light (soft Half-Lambert wrap for HD-2D warmth)
    ndotl = np.sum(normal_xyz * kd[None, None, :], axis=-1, keepdims=True)
    wrap_diff = np.clip(ndotl * 0.65 + 0.35, 0.0, 1.0) ** 1.35

    # Subtle Blinn-Phong specular sheen on skin/cloth
    half_vec = kd + view_dir
    half_vec /= np.linalg.norm(half_vec)
    ndoth = np.clip(np.sum(normal_xyz * half_vec[None, None, :], axis=-1, keepdims=True), 0.0, 1.0)
    spec = (ndoth ** 22.0) * 0.14

    # 3D Rim Light (Octopath HD-2D signature glow wrapping the silhouette!)
    ndotv = np.clip(normal_xyz[..., 2:3], 0.0, 1.0)
    fresnel = (1.0 - ndotv) ** 2.2
    rim_mask = np.clip(np.sum(normal_xyz * rd[None, None, :], axis=-1, keepdims=True) * 0.5 + 0.5, 0.0, 1.0)
    rim = fresnel * rim_mask * 0.85

    kc = np.array(key_color, dtype=np.float32)[None, None, :]
    ac = np.array(ambient_color, dtype=np.float32)[None, None, :]
    rc = np.array(rim_color, dtype=np.float32)[None, None, :]

    lit = rgb * (ac + kc * wrap_diff) + kc * spec + rc * rim
    lit = np.clip(lit * exposure, 0.0, 1.0)

    # Atmospheric gradient backdrop matching the Konaseema season
    yy = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None]
    bt = (np.array(bg_top, dtype=np.float32) / 255.0)[None, None, :]
    bb = (np.array(bg_bot, dtype=np.float32) / 255.0)[None, None, :]
    bg = bt * (1.0 - yy) + bb * yy

    comp = lit * alpha + bg * (1.0 - alpha)
    return Image.fromarray(np.clip(comp * 255.0, 0, 255).astype(np.uint8), mode="RGB")


def get_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def build_presentation_sheet(albedo_rgba: np.ndarray, normal_xyz: np.ndarray):
    W, H = 2400, 1820
    board = Image.new("RGB", (W, H), (22, 24, 29))
    draw = ImageDraw.Draw(board)

    f_title = get_font(44, bold=True)
    f_sub = get_font(22, bold=False)
    f_sec = get_font(26, bold=True)
    f_card = get_font(20, bold=True)
    f_small = get_font(16, bold=False)

    # Top Header Banner
    draw.rectangle([0, 0, W, 128], fill=(16, 19, 24))
    draw.line([0, 128, W, 128], fill=(214, 158, 62), width=3)
    draw.text((48, 22), 'KONASEEMA RAITHU — "RAMAYYA"  |  UNITY URP HD-2D CHARACTER SHEET', font=f_title, fill=(247, 238, 214))
    draw.text(
        (48, 82),
        'Story: Tholakari & Dalwa (Two-Crop Cycle)  •  100% Procedural Vector + Custom Normal Map  •  Zero AI Image Models  •  Unity URP 2D-in-3D Ready',
        font=f_sub,
        fill=(180, 192, 206),
    )

    # Palette Swatches in top-right header
    swatches = [
        ("Skin", (191, 124, 72)),
        ("Cotton", (235, 220, 184)),
        ("Kanduva", (181, 63, 45)),
        ("Lungi", (91, 130, 156)),
        ("Vari Gold", (217, 164, 50)),
        ("Naatlu", (72, 136, 41)),
    ]
    sx = W - 610
    draw.text((sx, 18), "CHARACTER PALETTE", font=f_small, fill=(170, 178, 190))
    for i, (name, col) in enumerate(swatches):
        bx = sx + i * 96
        draw.rounded_rectangle([bx, 44, bx + 84, 82], radius=6, fill=col, outline=(240, 235, 220), width=2)
        draw.text((bx + 6, 88), name, font=f_small, fill=(210, 216, 224))

    # Load full sprite sheet & normal map to slice the 8 cells (512x512 each)
    sprite_img = Image.open(OUT_SPRITE).convert("RGBA")
    normal_img = Image.open(OUT_NORMAL).convert("RGB")

    # Section 1: 4x2 Character Sheet Grid (8 cells)
    draw.text((48, 148), "01  TURNAROUND, STORY ACTION POSES, EXPRESSIONS & PROPS  (512 × 512 px per Unity Sprite Cell, Pivot: Bottom-Center)", font=f_sec, fill=(238, 210, 138))

    labels = [
        ("1. FRONT IDLE / GREETING", "Intro & Narration Beat  •  Golden Paddy Sheaf"),
        ("2. 3/4 THOLAKARI PLANTING", "June–July Monsoon  •  Talapaaga + Green Naatlu"),
        ("3. SIDE PROFILE WALK", "Canal & Bund Walk  •  Kodavali Sickle + Sheaf"),
        ("4. BACK VIEW (3D ORBIT)", "Looking Over Godavari Canal  •  Back Kanduva"),
        ("5. CYCLONE BRACED", "Oct–Nov Storm Beat  •  Wind-Billowed Lungi"),
        ("6. WINTER HARVEST JOY", "Dec Sankranti Beat  •  Bountiful Golden Vari"),
        ("7. DALWA SUN CHECK", "Jan–May 2nd Crop  •  Shielding Eyes in Sun"),
        ("8. EXPRESSIONS & PROPS", "Smile / Worry / Proud  •  Naatlu, Vari, Sickle"),
    ]

    card_w, card_h = 548, 496
    gap_x, gap_y = 32, 26
    start_x, start_y = 48, 192

    for idx in range(8):
        col = idx % 4
        row = idx // 4
        cx = start_x + col * (card_w + gap_x)
        cy = start_y + row * (card_h + gap_y)

        # Warm parchment studio card background so sepia ink & cream shirt read clearly
        draw.rounded_rectangle([cx, cy, cx + card_w, cy + card_h], radius=14, fill=(239, 231, 214), outline=(72, 78, 90), width=2)
        # Subtle ground line inside pose cards (except cell 8 atlas)
        if idx < 7:
            draw.line([cx + 40, cy + 408, cx + card_w - 40, cy + 408], fill=(208, 196, 174), width=2)

        # Extract 512x512 sprite cell and paste resized cleanly
        cell = sprite_img.crop((col * 512, row * 512, (col + 1) * 512, (row + 1) * 512))
        cell_resized = cell.resize((420, 420), Image.Resampling.LANCZOS)
        board.paste(cell_resized, (cx + (card_w - 420) // 2, cy + 6), cell_resized)

        # Dark label footer strip
        draw.rounded_rectangle([cx, cy + card_h - 68, cx + card_w, cy + card_h], radius=12, fill=(30, 34, 42))
        draw.rectangle([cx, cy + card_h - 68, cx + card_w, cy + card_h - 54], fill=(30, 34, 42))
        title, desc = labels[idx]
        draw.text((cx + 18, cy + card_h - 60), title, font=f_card, fill=(247, 238, 214))
        draw.text((cx + 18, cy + card_h - 32), desc, font=f_small, fill=(168, 180, 196))

    # Section 2: HD-2D Unity URP Normal Map & 3D Lighting Proof Strip (Bottom Panel)
    sec2_y = 1236
    draw.line([48, sec2_y - 14, W - 48, sec2_y - 14], fill=(58, 64, 76), width=2)
    draw.text(
        (48, sec2_y),
        "02  UNITY URP HD-2D LIGHTING & CUSTOM NORMAL MAP PROOF  (Real 3D Directional + Rim Light Wrap Computed From Albedo + _Normal.png)",
        font=f_sec,
        fill=(238, 210, 138),
    )

    # Slice Pose 1 (0..512, 0..512) for the 5-panel HD-2D lighting proof
    p1_albedo = albedo_rgba[0:512, 0:512, :]
    p1_normal = normal_xyz[0:512, 0:512, :]

    # Panel 1: Raw Albedo on dark checker
    p1_raw_bg = Image.new("RGB", (512, 512), (239, 231, 214))
    p1_cell = sprite_img.crop((0, 0, 512, 512))
    p1_raw_bg.paste(p1_cell, (0, 0), p1_cell)

    # Panel 2: Tangent-Space Normal Map
    p1_norm_img = normal_img.crop((0, 0, 512, 512))

    # Panel 3: Tholakari Monsoon (cool storm blue key from upper-left + cyan rim)
    p1_monsoon = simulate_urp_hd2d_lighting(
        p1_albedo, p1_normal,
        key_dir=(-0.75, 0.45, 0.48),
        key_color=(0.68, 0.85, 1.05),
        ambient_color=(0.24, 0.30, 0.40),
        rim_dir=(0.85, 0.35, 0.25),
        rim_color=(0.45, 0.78, 1.0),
        bg_top=(28, 42, 58),
        bg_bot=(56, 78, 94),
        exposure=1.08,
    )

    # Panel 4: December Winter Sunrise Mist (warm low amber key from left + misty blue shadow)
    p1_winter = simulate_urp_hd2d_lighting(
        p1_albedo, p1_normal,
        key_dir=(-0.85, 0.22, 0.45),
        key_color=(1.18, 0.86, 0.52),
        ambient_color=(0.30, 0.34, 0.46),
        rim_dir=(0.70, 0.50, 0.20),
        rim_color=(1.0, 0.78, 0.45),
        bg_top=(52, 62, 88),
        bg_bot=(168, 134, 102),
        exposure=1.06,
    )

    # Panel 5: Dalwa Golden Sun (high warm sun from upper-right + volumetric golden rim)
    p1_dalwa = simulate_urp_hd2d_lighting(
        p1_albedo, p1_normal,
        key_dir=(0.65, 0.65, 0.45),
        key_color=(1.22, 1.08, 0.82),
        ambient_color=(0.34, 0.38, 0.36),
        rim_dir=(-0.80, 0.40, 0.25),
        rim_color=(1.0, 0.88, 0.55),
        bg_top=(68, 128, 168),
        bg_bot=(214, 198, 146),
        exposure=1.06,
    )

    proofs = [
        (p1_raw_bg, "A. BASE ALBEDO SPRITE", "Unlit Painterly Vector PNG"),
        (p1_norm_img, "B. TANGENT NORMAL MAP", "Unity URP _Normal.png (Y-Up)"),
        (p1_monsoon, "C. THOLAKARI MONSOON", "Cool Storm Key + Sky Rim"),
        (p1_winter, "D. DEC WINTER SUNRISE", "Warm Low Key + Mist Fill"),
        (p1_dalwa, "E. DALWA GOLDEN SUN", "High Sun Key + Warm Rim"),
    ]

    pw, ph = 436, 490
    pgap = 31
    py = sec2_y + 48
    for i, (im, t, sub) in enumerate(proofs):
        px = 48 + i * (pw + pgap)
        draw.rounded_rectangle([px, py, px + pw, py + ph], radius=12, fill=(30, 34, 42), outline=(86, 94, 110), width=2)
        im_r = im.resize((pw - 16, pw - 16), Image.Resampling.LANCZOS)
        board.paste(im_r, (px + 8, py + 8))
        draw.text((px + 14, py + pw - 2), t, font=f_card, fill=(247, 238, 214))
        draw.text((px + 14, py + pw + 24), sub, font=f_small, fill=(168, 180, 196))

    board.save(OUT_PRESENTATION)
    print(f"Saved Presentation Character Sheet -> {OUT_PRESENTATION.name}")


if __name__ == "__main__":
    render_chrome_pass("albedo", RAW_ALBEDO, transparent=True)
    render_chrome_pass("height", RAW_HEIGHT, transparent=False)
    render_chrome_pass("alpha", RAW_ALPHA, transparent=False)
    albedo_rgba, normal_xyz = build_sprite_and_normal_map()
    build_presentation_sheet(albedo_rgba, normal_xyz)
    # Clean up temporary raw passes and headless chrome profile
    import shutil
    for tmp in (RAW_ALBEDO, RAW_HEIGHT, RAW_ALPHA):
        if tmp.exists():
            tmp.unlink()
    prof = BASE_DIR / "_chrome_profile"
    if prof.exists():
        shutil.rmtree(prof, ignore_errors=True)
    print("ALL DONE!")
