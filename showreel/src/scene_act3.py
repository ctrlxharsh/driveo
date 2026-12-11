"""
ACT 3: Spatial Product Architecture & Holographic UI Choreography (Frames 360 to 539)
Duration: 3.0 seconds (6.0s to 9.0s) @ 60 FPS
"""

import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
import os
from renderer_math import (
    rotate_x, rotate_y, rotate_z, project_3d,
    ease_out_expo, ease_in_out_cubic, ease_out_elastic, ease_out_back,
    apply_chromatic_aberration, apply_bloom, apply_vignette,
    draw_hud_brackets, CYAN, MAGENTA, GOLD, WHITE, SILVER, BG_COLOR, DARK_BLUE
)

# Load fonts
FONT_DIR = "/tmp/motion_showreel/fonts"
try:
    FONT_HERO = ImageFont.truetype(os.path.join(FONT_DIR, "Syne.ttf"), 64)
    FONT_SANS = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 22)
    FONT_SANS_BOLD = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 26)
    FONT_MONO = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 15)
    FONT_MONO_SM = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 12)
except Exception:
    FONT_HERO = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 64)
    FONT_SANS = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 22)
    FONT_SANS_BOLD = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 26)
    FONT_MONO = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 15)
    FONT_MONO_SM = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 12)

def render_act3_frame(frame_idx):
    """
    Renders Act 3: Spatial UI & Product Choreography (Frames 360 to 539)
    """
    local_idx = frame_idx - 360  # 0 to 179
    w, h = 1920, 1080
    frame = np.full((h, w, 3), BG_COLOR, dtype=np.uint8)
    
    t = local_idx / 60.0
    
    # Grid lines with subtle isometric perspective
    for gy in range(80, h - 80, 120):
        cv2.line(frame, (80, gy), (w - 80, gy), (20, 16, 14), 1)
    for gx in range(100, w - 100, 160):
        cv2.line(frame, (gx, 80), (gx, h - 80), (20, 16, 14), 1)

    # Global entry progress
    p_enter = np.clip(local_idx / 40.0, 0.0, 1.0)
    e_enter = ease_out_back(p_enter, s=1.2)
    
    # 3D Tilt parameters for spatial cards
    tilt_y = np.sin(t * 1.2) * 8.0  # slight floating drift in degrees
    tilt_x = np.cos(t * 0.9) * 4.0

    # --- PANEL 1: AUDIO SPECTRUM EQUALIZER (LEFT) ---
    p1_w, p1_h = 420, 480
    p1_base_x = 140
    p1_base_y = 280
    # Staggered entry from left
    p1_x = int(p1_base_x - (1.0 - e_enter) * 300)
    p1_y = p1_base_y
    
    # Draw glassmorphic card base
    card1_overlay = frame.copy()
    cv2.rectangle(card1_overlay, (p1_x, p1_y), (p1_x + p1_w, p1_y + p1_h), (25, 20, 18), -1)
    frame = cv2.addWeighted(frame, 0.45, card1_overlay, 0.55, 0)
    # Luminous border
    cv2.rectangle(frame, (p1_x, p1_y), (p1_x + p1_w, p1_y + p1_h), (80, 60, 50), 1, cv2.LINE_AA)
    # Top header line in Cyan
    cv2.line(frame, (p1_x, p1_y), (p1_x + p1_w, p1_y), CYAN, 2, cv2.LINE_AA)
    
    # Panel 1 Header
    cv2.putText(frame, "01 // AUDIO SPECTRUM ANALYZER", (p1_x + 20, p1_y + 35),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, WHITE, 1, cv2.LINE_AA)
    cv2.putText(frame, "REALTIME FFT  |  128 BPM", (p1_x + 20, p1_y + 60),
                cv2.FONT_HERSHEY_SIMPLEX, 0.38, CYAN, 1, cv2.LINE_AA)

    # 20 Equalizer Bars
    num_bars = 20
    bar_w = 14
    gap = 5
    eq_start_x = p1_x + 22
    eq_bottom_y = p1_y + p1_h - 40
    max_bar_h = 320
    
    # Seeded pseudo-audio bounce synced to 128 BPM beat
    beat_phase = (t * 2.133) % 1.0  # 128 BPM = 2.133 beats/sec
    beat_intensity = np.exp(-4 * beat_phase)
    
    for b_i in range(num_bars):
        bx = eq_start_x + b_i * (bar_w + gap)
        # Bar height calculation
        freq_weight = np.sin((b_i / num_bars) * np.pi)
        rand_mod = 0.5 + 0.5 * np.sin(t * 12.0 + b_i * 0.8)
        b_val = (0.2 + 0.8 * beat_intensity * freq_weight + 0.3 * rand_mod)
        b_h = int(np.clip(b_val, 0.05, 1.0) * max_bar_h)
        
        # Color gradient: Cyan at bottom, Magenta at top
        col_b = int(255 * (1.0 - b_val * 0.7))
        col_g = int(240 * (1.0 - b_val))
        col_r = int(255 * b_val)
        bar_col = (col_b, col_g, col_r)
        
        cv2.rectangle(frame, (bx, eq_bottom_y - b_h), (bx + bar_w, eq_bottom_y), bar_col, -1)
        # Peak-hold tick
        peak_y = eq_bottom_y - int(b_h * 1.15) - 4
        cv2.line(frame, (bx, peak_y), (bx + bar_w, peak_y), WHITE, 1, cv2.LINE_AA)

    # --- PANEL 2: INTERACTIVE MOTION CURVE EDITOR (CENTER HERO) ---
    p2_w, p2_h = 680, 520
    p2_base_x = 620
    p2_base_y = 260
    p2_y = int(p2_base_y + (1.0 - e_enter) * 150)
    p2_x = p2_base_x
    
    # Glassmorphic base
    card2_overlay = frame.copy()
    cv2.rectangle(card2_overlay, (p2_x, p2_y), (p2_x + p2_w, p2_y + p2_h), (28, 22, 19), -1)
    frame = cv2.addWeighted(frame, 0.40, card2_overlay, 0.60, 0)
    cv2.rectangle(frame, (p2_x, p2_y), (p2_x + p2_w, p2_y + p2_h), (90, 75, 65), 1, cv2.LINE_AA)
    # Magenta top border
    cv2.line(frame, (p2_x, p2_y), (p2_x + p2_w, p2_y), MAGENTA, 2, cv2.LINE_AA)

    # Panel 2 Header
    cv2.putText(frame, "02 // SPATIAL INTERACTION & EASING PHYSICS", (p2_x + 30, p2_y + 40),
                cv2.FONT_HERSHEY_SIMPLEX, 0.52, WHITE, 1, cv2.LINE_AA)
    cv2.putText(frame, "CUBIC-BEZIER CHOREOGRAPHY  |  VELOCITY: 4,820 px/s", (p2_x + 30, p2_y + 68),
                cv2.FONT_HERSHEY_SIMPLEX, 0.40, MAGENTA, 1, cv2.LINE_AA)

    # Grid inside graph
    gx0, gy0 = p2_x + 50, p2_y + 110
    gw, gh = p2_w - 100, p2_h - 180
    cv2.rectangle(frame, (gx0, gy0), (gx0 + gw, gy0 + gh), (45, 38, 32), 1)
    for k in range(1, 5):
        cv2.line(frame, (gx0, gy0 + int(gh * k / 5)), (gx0 + gw, gy0 + int(gh * k / 5)), (32, 28, 24), 1)
        cv2.line(frame, (gx0 + int(gw * k / 5), gy0), (gx0 + int(gw * k / 5), gy0 + gh), (32, 28, 24), 1)

    # Live animating Bezier Curve
    bp0 = np.array([gx0, gy0 + gh], dtype=np.float32)
    bp1 = np.array([gx0 + int(gw * 0.15), gy0 + int(gh * (0.05 + 0.15 * np.sin(t * 4)))], dtype=np.float32)
    bp2 = np.array([gx0 + int(gw * 0.60), gy0 + int(gh * (0.15 + 0.1 * np.cos(t * 3)))], dtype=np.float32)
    bp3 = np.array([gx0 + gw, gy0], dtype=np.float32)

    # Draw curve
    b_pts = []
    fill_pts = [(gx0, gy0 + gh)]
    for s_t in np.linspace(0, 1, 60):
        b_pt = (1-s_t)**3 * bp0 + 3*(1-s_t)**2 * s_t * bp1 + 3*(1-s_t)*s_t**2 * bp2 + s_t**3 * bp3
        b_pts.append((int(b_pt[0]), int(b_pt[1])))
        fill_pts.append((int(b_pt[0]), int(b_pt[1])))
    fill_pts.append((gx0 + gw, gy0 + gh))

    # Curve glow fill
    fill_mask = np.zeros_like(frame)
    cv2.fillPoly(fill_mask, [np.array(fill_pts)], (60, 10, 40))
    frame = cv2.add(frame, fill_mask)

    for i in range(len(b_pts) - 1):
        cv2.line(frame, b_pts[i], b_pts[i+1], CYAN, 2, cv2.LINE_AA)

    # Control tangent lines
    cv2.line(frame, (int(bp0[0]), int(bp0[1])), (int(bp1[0]), int(bp1[1])), SILVER, 1, cv2.LINE_AA)
    cv2.line(frame, (int(bp3[0]), int(bp3[1])), (int(bp2[0]), int(bp2[1])), SILVER, 1, cv2.LINE_AA)
    cv2.circle(frame, (int(bp1[0]), int(bp1[1])), 6, MAGENTA, -1)
    cv2.circle(frame, (int(bp2[0]), int(bp2[1])), 6, MAGENTA, -1)

    # Animated cursor scrubber following curve
    scrub_t = (t * 0.8) % 1.0
    scrub_pt = (1-scrub_t)**3 * bp0 + 3*(1-scrub_t)**2 * scrub_t * bp1 + 3*(1-scrub_t)*scrub_t**2 * bp2 + scrub_t**3 * bp3
    s_x, s_y = int(scrub_pt[0]), int(scrub_pt[1])
    cv2.circle(frame, (s_x, s_y), 8, WHITE, -1)
    cv2.circle(frame, (s_x, s_y), 16, CYAN, 1, cv2.LINE_AA)
    cv2.putText(frame, f"t={scrub_t:.2f} [SPRING]", (s_x + 15, s_y - 8),
                cv2.FONT_HERSHEY_SIMPLEX, 0.42, CYAN, 1, cv2.LINE_AA)

    # Data callouts at bottom of Panel 2
    cv2.putText(frame, "TENSION: 180.0", (p2_x + 50, p2_y + p2_h - 25), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)
    cv2.putText(frame, "FRICTION: 12.5", (p2_x + 240, p2_y + p2_h - 25), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)
    cv2.putText(frame, "MASS: 1.00", (p2_x + 420, p2_y + p2_h - 25), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)

    # --- PANEL 3: TELEMETRY RADAR & PROGRESS DIALS (RIGHT) ---
    p3_w, p3_h = 440, 480
    p3_base_x = 1360
    p3_base_y = 280
    p3_x = int(p3_base_x + (1.0 - e_enter) * 300)
    p3_y = p3_base_y
    
    card3_overlay = frame.copy()
    cv2.rectangle(card3_overlay, (p3_x, p3_y), (p3_x + p3_w, p3_y + p3_h), (25, 20, 18), -1)
    frame = cv2.addWeighted(frame, 0.45, card3_overlay, 0.55, 0)
    cv2.rectangle(frame, (p3_x, p3_y), (p3_x + p3_w, p3_y + p3_h), (80, 60, 50), 1, cv2.LINE_AA)
    cv2.line(frame, (p3_x, p3_y), (p3_x + p3_w, p3_y), GOLD, 2, cv2.LINE_AA)

    # Panel 3 Header
    cv2.putText(frame, "03 // DYNAMIC TELEMETRY RADIAL", (p3_x + 20, p3_y + 35),
                cv2.FONT_HERSHEY_SIMPLEX, 0.45, WHITE, 1, cv2.LINE_AA)
    cv2.putText(frame, "SYSTEM INTEGRITY  |  99.8%", (p3_x + 20, p3_y + 60),
                cv2.FONT_HERSHEY_SIMPLEX, 0.38, GOLD, 1, cv2.LINE_AA)

    # Concentric Rotating Segmented Dials
    dial_cx = p3_x + p3_w // 2
    dial_cy = p3_y + 240
    
    # Outer Arc (Cyan)
    ang_start1 = int((t * 90) % 360)
    cv2.ellipse(frame, (dial_cx, dial_cy), (130, 130), 0, ang_start1, ang_start1 + 240, CYAN, 2, cv2.LINE_AA)
    
    # Middle Arc (Magenta)
    ang_start2 = int((-t * 130) % 360)
    cv2.ellipse(frame, (dial_cx, dial_cy), (105, 105), 0, ang_start2, ang_start2 + 180, MAGENTA, 3, cv2.LINE_AA)
    
    # Inner Segmented Ring (Gold)
    ang_start3 = int((t * 60) % 360)
    for seg in range(12):
        s_ang = np.radians(ang_start3 + seg * 30)
        p_in = (int(dial_cx + 70 * np.cos(s_ang)), int(dial_cy + 70 * np.sin(s_ang)))
        p_out = (int(dial_cx + 85 * np.cos(s_ang)), int(dial_cy + 85 * np.sin(s_ang)))
        cv2.line(frame, p_in, p_out, GOLD, 2, cv2.LINE_AA)

    # Center Numeric Counter
    pct_val = min(99.8, (local_idx / 140.0) * 99.8)
    cv2.putText(frame, f"{pct_val:04.1f}%", (dial_cx - 52, dial_cy + 10),
                cv2.FONT_HERSHEY_SIMPLEX, 0.8, WHITE, 2, cv2.LINE_AA)
    cv2.putText(frame, "THROUGHPUT", (dial_cx - 45, dial_cy + 35),
                cv2.FONT_HERSHEY_SIMPLEX, 0.35, SILVER, 1, cv2.LINE_AA)

    # Bottom status readouts for Panel 3
    cv2.putText(frame, "LATENCY: 0.12ms", (p3_x + 35, p3_y + p3_h - 40), cv2.FONT_HERSHEY_SIMPLEX, 0.42, CYAN, 1, cv2.LINE_AA)
    cv2.putText(frame, "FRAME BUDGET: 16.6ms", (p3_x + 35, p3_y + p3_h - 18), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)

    # --- TOP DISCIPLINE TICKER / BADGES ---
    badges = [
        "CREATIVE DIRECTION", "SPATIAL COMPUTING", "PROCEDURAL 3D", "MICRO-INTERACTIONS"
    ]
    for b_idx, b_text in enumerate(badges):
        bx = 140 + b_idx * 420
        cv2.rectangle(frame, (bx, 150), (bx + 380, 185), (35, 28, 22), -1)
        cv2.rectangle(frame, (bx, 150), (bx + 380, 185), (70, 60, 50), 1)
        # Indicator dot
        cv2.circle(frame, (bx + 16, 167), 4, CYAN, -1)
        cv2.putText(frame, f"// {b_text}", (bx + 30, 172), cv2.FONT_HERSHEY_SIMPLEX, 0.38, WHITE, 1, cv2.LINE_AA)

    # --- TRANSITION ZOOM INTO ACT 4 (SINGULARITY) ---
    chroma_offset = 0
    if local_idx >= 165:
        # Snap zoom into center
        p_warp = (local_idx - 165) / 14.0
        chroma_offset = int(18 * p_warp)
    elif local_idx <= 10:
        chroma_offset = int(12 * (1.0 - local_idx / 10.0))
        
    if chroma_offset > 0:
        frame = apply_chromatic_aberration(frame, offset_x=chroma_offset)

    frame = apply_bloom(frame, threshold=200, blur_radius=21, intensity=0.5)
    frame = apply_vignette(frame, strength=0.38)
    draw_hud_brackets(frame, w, h, margin=60, size=24, color=(90, 80, 70))
    
    # Global Frame Telemetry (NO UNICODE)
    timecode = f"TC: 00:00:{(frame_idx // 60):02d}:{(frame_idx % 60):02d}"
    cv2.putText(frame, timecode, (80, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "STATUS // NOMINAL  |  60.0 FPS", (w - 320, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "ACT 03 // SPATIAL PRODUCT ARCHITECTURE", (80, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, GOLD, 1, cv2.LINE_AA)
    cv2.putText(frame, f"F: {frame_idx:04d} / 0900", (w - 200, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)

    return frame
