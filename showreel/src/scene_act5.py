"""
ACT 5: Master Resume Signature & Monolith Lockup (Frames 720 to 899)
Duration: 3.0 seconds (12.0s to 15.0s) @ 60 FPS
Grand Finale of the Motion Design Showreel
"""

import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
import os
from renderer_math import (
    ease_out_expo, ease_out_elastic, ease_in_out_cubic,
    apply_chromatic_aberration, apply_bloom, apply_vignette,
    draw_hud_brackets, CYAN, MAGENTA, GOLD, WHITE, SILVER, BG_COLOR
)

# Load fonts
FONT_DIR = "/tmp/motion_showreel/fonts"
try:
    FONT_HERO = ImageFont.truetype(os.path.join(FONT_DIR, "Syne.ttf"), 110)
    FONT_SUB = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 26)
    FONT_DESC = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 18)
    FONT_MONO = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 14)
    FONT_MONO_SM = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 12)
except Exception:
    FONT_HERO = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 110)
    FONT_SUB = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 26)
    FONT_DESC = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 18)
    FONT_MONO = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 14)
    FONT_MONO_SM = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 12)

def draw_monogram_icon(draw, cx, cy, size=70, progress=1.0):
    """
    Draws a stylized, geometric 'H' monogram emblem
    """
    half = size / 2.0
    # Outer diamond/hexagon frame
    pts_outer = [
        (cx - size, cy),
        (cx - half, cy - size * 0.866),
        (cx + half, cy - size * 0.866),
        (cx + size, cy),
        (cx + half, cy + size * 0.866),
        (cx - half, cy + size * 0.866)
    ]
    draw.polygon(pts_outer, outline=(0, 240, 255), width=2)
    
    # Internal geometric 'H'
    h_w = size * 0.45
    h_h = size * 0.55
    bar_thick = 8
    
    # Left vertical stem
    draw.rectangle([cx - h_w, cy - h_h, cx - h_w + bar_thick, cy + h_h], fill=(255, 255, 255))
    # Right vertical stem
    draw.rectangle([cx + h_w - bar_thick, cy - h_h, cx + h_w, cy + h_h], fill=(255, 255, 255))
    # Crossbar in Magenta
    draw.rectangle([cx - h_w, cy - bar_thick // 2, cx + h_w, cy + bar_thick // 2], fill=(255, 0, 85))

def render_act5_frame(frame_idx, act_frames_cache=None):
    """
    Renders Act 5: Master Signature Lockup (Frames 720 to 899)
    """
    local_idx = frame_idx - 720  # 0 to 179
    w, h = 1920, 1080
    frame = np.full((h, w, 3), BG_COLOR, dtype=np.uint8)
    
    t = local_idx / 60.0
    
    # Grid lines
    for gy in range(80, h - 80, 140):
        cv2.line(frame, (80, gy), (w - 80, gy), (22, 18, 15), 1)
    for gx in range(120, w - 120, 180):
        cv2.line(frame, (gx, 80), (gx, h - 80), (22, 18, 15), 1)

    # --- SUBLIMINAL FLASH CUTS (Frames 720 to 742 | 12.0s to 12.37s) ---
    if local_idx < 24 and act_frames_cache is not None:
        cut_step = (local_idx // 3) % 4
        if cut_step in act_frames_cache:
            flash_bg = act_frames_cache[cut_step]
            frame = cv2.addWeighted(frame, 0.2, flash_bg, 0.8, 0)

    # Progression for signature reveal (starts at local_idx = 25)
    sig_p = np.clip((local_idx - 25) / 50.0, 0.0, 1.0)
    e_sig = ease_out_elastic(sig_p) if sig_p < 1.0 else 1.0

    # Draw using PIL for crisp typography
    pil_img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    draw = ImageDraw.Draw(pil_img)
    
    # 1. Monogram Emblem at top
    emblem_y = int(210 - (1.0 - ease_out_expo(sig_p)) * 80)
    draw_monogram_icon(draw, w // 2, emblem_y, size=55, progress=sig_p)

    # 2. Hero Name: HARSH
    name_text = "HARSH"
    nw = draw.textlength(name_text, font=FONT_HERO)
    name_y = int(285 - (1.0 - ease_out_expo(sig_p)) * 40)
    draw.text(((w - nw) / 2.0, name_y), name_text, font=FONT_HERO, fill=(255, 255, 255))

    # 3. Master Title & Discipline Lockup
    title_text = "LEAD MOTION DESIGNER  //  CREATIVE DIRECTOR"
    tw = draw.textlength(title_text, font=FONT_SUB)
    title_y = name_y + 130
    draw.text(((w - tw) / 2.0, title_y), title_text, font=FONT_SUB, fill=(0, 240, 255))

    sub_reel = "SHOWREEL MMXXVI  •  3D DYNAMICS  •  SPATIAL COMPUTING  •  ALGORITHMIC FORM"
    sw = draw.textlength(sub_reel, font=FONT_DESC)
    draw.text(((w - sw) / 2.0, title_y + 42), sub_reel, font=FONT_DESC, fill=(200, 210, 225))

    # 4. Resume Metadata Card at bottom
    card_w, card_h = 1000, 230
    card_x = (w - card_w) // 2
    card_y = 590
    
    # Draw dark translucent glass card
    draw.rectangle([card_x, card_y, card_x + card_w, card_y + card_h], fill=(16, 13, 11), outline=(60, 50, 42), width=1)
    # Luminous cyan accent bar
    draw.rectangle([card_x, card_y, card_x + card_w, card_y + 3], fill=(0, 240, 255))

    # Resume metadata rows
    metadata = [
        ("CORE CAPABILITIES", "Parametric 3D Animation, Kinetic Systems, Shader Engineering, Realtime Generative Art"),
        ("EXPERIENCE PROFILE", "Over a decade directing world-class digital experiences, broadcast & product choreography"),
        ("AVAILABILITY", "Select Studio Collaborations, High-Impact Productions & Executive Roles"),
        ("CONNECT & INQUIRE", "PORTFOLIO: HARSH.DESIGN   |   DIRECT: CONTACT@HARSH.DESIGN")
    ]
    
    for m_i, (label, val) in enumerate(metadata):
        my = card_y + 24 + m_i * 48
        draw.text((card_x + 35, my), label, font=FONT_MONO, fill=(0, 240, 255) if m_i == 3 else (255, 230, 0))
        draw.text((card_x + 230, my), val, font=FONT_MONO, fill=(255, 255, 255) if m_i == 3 else (200, 195, 190))
        if m_i < 3:
            draw.line([(card_x + 30, my + 34), (card_x + card_w - 30, my + 34)], fill=(32, 26, 22), width=1)

    # 5. Timeline Progress Bar at bottom (00:00:00 to 00:15:00)
    bar_x = card_x
    bar_y = 860
    bar_w = card_w
    draw.rectangle([bar_x, bar_y, bar_x + bar_w, bar_y + 6], fill=(30, 24, 20))
    prog_w = int(bar_w * (frame_idx / 899.0))
    draw.rectangle([bar_x, bar_y, bar_x + prog_w, bar_y + 6], fill=(0, 240, 255))
    draw.circle((bar_x + prog_w, bar_y + 3), 7, fill=(255, 255, 255))

    tc_full = f"00:15:00:00  //  FRAME {frame_idx:04d} OF 0900  [COMPLETE]"
    draw.text((bar_x, bar_y + 18), tc_full, font=FONT_MONO, fill=(150, 140, 130))
    draw.text((bar_x + bar_w - 180, bar_y + 18), "RESUME REEL // END", font=FONT_MONO, fill=(0, 240, 255))

    frame = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

    # --- OPTICAL SHEEN SWEEP (Frames 790 to 860) ---
    if 70 <= local_idx <= 140:
        sheen_p = (local_idx - 70) / 70.0
        sheen_x = int(w * sheen_p)
        sheen_overlay = np.zeros_like(frame)
        cv2.line(sheen_overlay, (sheen_x - 100, 0), (sheen_x + 100, h), (40, 50, 60), 40, cv2.LINE_AA)
        frame = cv2.add(frame, sheen_overlay)

    # --- CHROMATIC ABERRATION ON ENTRANCE ---
    chroma_offset = 0
    if local_idx <= 35:
        p_c = 1.0 - (local_idx / 35.0)
        chroma_offset = int(14 * p_c)
    if chroma_offset > 0:
        frame = apply_chromatic_aberration(frame, offset_x=chroma_offset)

    # --- CINEMATIC FADE TO BLACK AT END (Frames 860 to 899 | 14.33s to 15.0s) ---
    if local_idx >= 140:
        fade_p = (local_idx - 140) / 39.0
        fade_mult = np.clip(1.0 - fade_p ** 1.5, 0.0, 1.0)
        frame = (frame * fade_mult).astype(np.uint8)

    frame = apply_bloom(frame, threshold=210, blur_radius=19, intensity=0.45)
    frame = apply_vignette(frame, strength=0.35)
    draw_hud_brackets(frame, w, h, margin=60, size=24, color=(90, 80, 70))
    
    # Global Telemetry
    timecode = f"TC: 00:00:{(frame_idx // 60):02d}:{(frame_idx % 60):02d}"
    cv2.putText(frame, timecode, (80, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "STATUS // FINAL MASTER  |  60.0 FPS", (w - 320, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "ACT 05 // MASTER SIGNATURE LOCKUP", (80, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, CYAN, 1, cv2.LINE_AA)
    cv2.putText(frame, f"F: {frame_idx:04d} / 0900", (w - 200, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)

    return frame
