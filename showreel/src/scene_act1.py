"""
ACT 1: Kinetic Algorithm & Swiss Grid Deconstruction (Frames 0 to 179)
Duration: 3.0 seconds (0.0s to 3.0s) @ 60 FPS
"""

import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
import os
from renderer_math import (
    ease_out_expo, ease_in_out_cubic, ease_out_elastic,
    apply_chromatic_aberration, apply_bloom, apply_vignette,
    draw_hud_brackets, CYAN, MAGENTA, GOLD, WHITE, SILVER, BG_COLOR
)

# Load fonts
FONT_DIR = "/tmp/motion_showreel/fonts"
try:
    FONT_HERO = ImageFont.truetype(os.path.join(FONT_DIR, "Syne.ttf"), 140)
    FONT_HERO_MED = ImageFont.truetype(os.path.join(FONT_DIR, "Syne.ttf"), 80)
    FONT_SANS = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 28)
    FONT_SANS_BOLD = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 36)
    FONT_MONO = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 18)
    FONT_MONO_SM = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 14)
except Exception:
    FONT_HERO = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 140)
    FONT_HERO_MED = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 80)
    FONT_SANS = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 28)
    FONT_SANS_BOLD = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 36)
    FONT_MONO = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 18)
    FONT_MONO_SM = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 14)

def render_act1_frame(frame_idx):
    """
    Renders a single frame for Act 1 (frame_idx: 0 to 179)
    Returns: BGR numpy image (1080, 1920, 3)
    """
    w, h = 1920, 1080
    # Base dark canvas
    frame = np.full((h, w, 3), BG_COLOR, dtype=np.uint8)
    
    # 1. Subtle Background Grid Points
    step = 80
    for gy in range(80, h - 80, step):
        for gx in range(80, w - 80, step):
            # Faint cross dot
            cv2.line(frame, (gx - 2, gy), (gx + 2, gy), (30, 26, 22), 1)
            cv2.line(frame, (gx, gy - 2), (gx, gy + 2), (30, 26, 22), 1)

    t = frame_idx / 60.0  # Time in seconds
    
    # Create PIL image for crisp high-end typographic rendering
    pil_img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
    draw = ImageDraw.Draw(pil_img)
    
    # --- PHASE 1: "MOTION" AWAKENING (Frames 0 to 45 | 0.0s to 0.75s) ---
    if frame_idx < 45:
        p = frame_idx / 45.0
        e_p = ease_out_expo(p)
        
        # Opening optical white flash
        if frame_idx < 6:
            flash_alpha = (6 - frame_idx) / 6.0
            flash_overlay = np.full((h, w, 3), 255, dtype=np.uint8)
            frame = cv2.addWeighted(frame, 1.0 - flash_alpha, flash_overlay, flash_alpha, 0)
            pil_img = Image.fromarray(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            draw = ImageDraw.Draw(pil_img)

        # Word "MOTION" with dynamic tracking expansion
        text = "MOTION"
        tracking = int(e_p * 45)
        # Compute letter positions
        char_widths = [draw.textlength(c, font=FONT_HERO) for c in text]
        total_w = sum(char_widths) + tracking * (len(text) - 1)
        start_x = (w - total_w) / 2.0
        cur_x = start_x
        y = (h - 140) / 2.0 - 20
        
        for idx, char in enumerate(text):
            # Letter staggered opacity / vertical spring
            char_prog = np.clip((p - idx * 0.05) / 0.7, 0.0, 1.0)
            char_alpha = int(255 * ease_out_expo(char_prog))
            char_y = y - (1.0 - ease_out_expo(char_prog)) * 60
            
            draw.text((cur_x, char_y), char, font=FONT_HERO, fill=(255, 255, 255, char_alpha))
            cur_x += char_widths[idx] + tracking
            
        # Subtext below
        sub = "D I M E N S I O N A L   S Y S T E M S"
        sw = draw.textlength(sub, font=FONT_SANS)
        draw.text(((w - sw) / 2.0, y + 170), sub, font=FONT_SANS, fill=(0, 240, 255))
        
    # --- PHASE 2: SLICE GLITCH & "HARSH" MASTER REVEAL (Frames 45 to 110 | 0.75s to 1.83s) ---
    elif frame_idx < 110:
        p = (frame_idx - 45) / 65.0
        e_p = ease_out_expo(p)
        
        # Giant hero title: "HARSH"
        title = "HARSH"
        tracking = int((1.0 - e_p * 0.5) * 30)
        char_widths = [draw.textlength(c, font=FONT_HERO) for c in title]
        total_w = sum(char_widths) + tracking * (len(title) - 1)
        start_x = (w - total_w) / 2.0
        cur_x = start_x
        y = 380
        
        for idx, char in enumerate(title):
            # Staggered pop in
            c_p = np.clip((p - idx * 0.06) / 0.5, 0.0, 1.0)
            c_y = y - (1.0 - ease_out_elastic(c_p)) * 40
            draw.text((cur_x, c_y), char, font=FONT_HERO, fill=(255, 255, 255))
            cur_x += char_widths[idx] + tracking
            
        # Role subtitle with neon cyan accent
        role = "CREATIVE DIRECTION  //  COMPUTATIONAL MOTION"
        rw = draw.textlength(role, font=FONT_SANS_BOLD)
        draw.text(((w - rw) / 2.0, y + 160), role, font=FONT_SANS_BOLD, fill=(0, 240, 255))
        
        # Meta line
        meta = "MMXXVI SHOWREEL  •  PROCEDURAL 3D  •  INTERACTIVE SYSTEMS"
        mw = draw.textlength(meta, font=FONT_MONO)
        draw.text(((w - mw) / 2.0, y + 215), meta, font=FONT_MONO, fill=(180, 190, 205))

    # --- PHASE 3: RHYTHMIC KINETIC CUTS & BEZIER MATH (Frames 110 to 180 | 1.83s to 3.0s) ---
    else:
        p = (frame_idx - 110) / 70.0
        e_p = ease_in_out_cubic(p)
        
        # 3 Disciplines flashing to the beat
        active_disc = 0
        if frame_idx >= 135: active_disc = 1
        if frame_idx >= 160: active_disc = 2
        
        disciplines = [
            ("01 // PROCEDURAL 3D", "COMPLEX TOPOLOGY & DYNAMIC SIMULATIONS", (0, 240, 255)),
            ("02 // KINETIC SYSTEMS", "CHOREOGRAPHED TEMPO & SPATIAL PHYSICS", (255, 0, 85)),
            ("03 // GENERATIVE ART", "MATHEMATICAL FORMULAS & ALGORITHMIC FORM", (255, 230, 0))
        ]
        
        # Draw central active discipline card
        disc_num, disc_desc, disc_col = disciplines[active_disc]
        dw = draw.textlength(disc_num, font=FONT_HERO_MED)
        draw.text(((w - dw) / 2.0, 420), disc_num, font=FONT_HERO_MED, fill=(255, 255, 255))
        
        sub_w = draw.textlength(disc_desc, font=FONT_SANS_BOLD)
        draw.text(((w - sub_w) / 2.0, 530), disc_desc, font=FONT_SANS_BOLD, fill=disc_col)
        
        # Draw all 3 mini markers at top
        for i in range(3):
            mx = 660 + i * 210
            is_active = (i == active_disc)
            box_col = disc_col if is_active else (80, 90, 105)
            draw.rectangle([mx, 360, mx + 190, 364], fill=box_col)

    # Convert back to OpenCV BGR
    frame = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

    # --- DYNAMIC VECTOR BEZIER CURVE OVERLAY (Shows motion design math) ---
    if 50 <= frame_idx < 170:
        bz_p = (frame_idx - 50) / 120.0
        # Draw an interactive animated Bezier spline at bottom
        p0 = np.array([200, 880], dtype=np.float32)
        p1 = np.array([550, 750 + int(70 * np.sin(t * 8))], dtype=np.float32)
        p2 = np.array([1370, 980 - int(70 * np.cos(t * 8))], dtype=np.float32)
        p3 = np.array([1720, 850], dtype=np.float32)
        
        # Sample Bezier curve
        ts = np.linspace(0, np.clip(bz_p * 1.3, 0.0, 1.0), 80)
        pts = []
        for b_t in ts:
            pt = (1-b_t)**3 * p0 + 3*(1-b_t)**2 * b_t * p1 + 3*(1-b_t)*b_t**2 * p2 + b_t**3 * p3
            pts.append((int(pt[0]), int(pt[1])))
        
        if len(pts) > 1:
            for k in range(len(pts) - 1):
                cv2.line(frame, pts[k], pts[k+1], CYAN, 2, cv2.LINE_AA)
            # Tangent control arms
            cv2.line(frame, (int(p0[0]), int(p0[1])), (int(p1[0]), int(p1[1])), (80, 120, 150), 1, cv2.LINE_AA)
            cv2.line(frame, (int(p3[0]), int(p3[1])), (int(p2[0]), int(p2[1])), (80, 120, 150), 1, cv2.LINE_AA)
            cv2.circle(frame, (int(p1[0]), int(p1[1])), 5, MAGENTA, -1)
            cv2.circle(frame, (int(p2[0]), int(p2[1])), 5, MAGENTA, -1)
            # Scrubber head
            head = pts[-1]
            cv2.circle(frame, head, 8, (255, 255, 255), -1)
            cv2.circle(frame, head, 14, CYAN, 1, cv2.LINE_AA)
            cv2.putText(frame, "P(t) = CUBIC_BEZIER", (head[0] + 15, head[1] - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.45, SILVER, 1, cv2.LINE_AA)

    # --- GLITCH & CHROMATIC ABERRATION SPIKES ---
    chroma_offset = 0
    if 44 <= frame_idx <= 52:
        # Glitch spike on cut
        chroma_offset = int(12 * (1.0 - (frame_idx - 44) / 8.0))
        # Horizontal slice glitch
        slice_y = 500
        slice_h = 140
        shift = int(25 * np.sin(frame_idx * 3.5))
        frame[slice_y:slice_y+slice_h, :] = np.roll(frame[slice_y:slice_y+slice_h, :], shift, axis=1)
    elif 108 <= frame_idx <= 116:
        chroma_offset = int(10 * (1.0 - (frame_idx - 108) / 8.0))
    elif 170 <= frame_idx <= 179:
        # Transition acceleration into Act 2
        p_trans = (frame_idx - 170) / 9.0
        chroma_offset = int(14 * p_trans)
        
    if chroma_offset > 0:
        frame = apply_chromatic_aberration(frame, offset_x=chroma_offset)

    # Subtle Bloom & Vignette
    frame = apply_bloom(frame, threshold=210, blur_radius=19, intensity=0.4)
    frame = apply_vignette(frame, strength=0.35)
    
    # Precision HUD Framing Corners
    draw_hud_brackets(frame, w, h, margin=60, size=24, color=(90, 80, 70))
    
    # Live HUD Telemetry Tags
    timecode = f"TC: 00:00:{int(t):02d}:{(frame_idx % 60):02d}"
    cv2.putText(frame, timecode, (80, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "STATUS // NOMINAL  |  60.0 FPS", (w - 320, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "ACT 01 // KINETIC SYSTEM", (80, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, CYAN, 1, cv2.LINE_AA)
    cv2.putText(frame, f"F: {frame_idx:04d} / 0900", (w - 200, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)

    return frame
