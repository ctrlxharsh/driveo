"""
ACT 4: Computational Singularity & Particle Supernova (Frames 540 to 719)
Duration: 3.0 seconds (9.0s to 12.0s) @ 60 FPS
Visual and acoustic climax of the showreel!
"""

import numpy as np
import cv2
import os
from renderer_math import (
    ease_out_expo, ease_in_expo, ease_in_out_cubic,
    apply_chromatic_aberration, apply_bloom, apply_vignette,
    draw_hud_brackets, CYAN, MAGENTA, GOLD, WHITE, SILVER, BG_COLOR
)

# Seeded particle system
NUM_PARTICLES = 5000
np.random.seed(42)

# Initial angles and radii for swirling vortex
P_ANGLES = np.random.uniform(0, 2 * np.pi, NUM_PARTICLES).astype(np.float32)
P_RADII = (np.random.power(0.5, NUM_PARTICLES) * 450.0).astype(np.float32)
P_SPEEDS = np.random.uniform(0.8, 2.5, NUM_PARTICLES).astype(np.float32)
P_SIZES = np.random.choice([1, 1, 2, 2, 3], NUM_PARTICLES).astype(np.int32)
# Random blast directions and speeds for explosion
BLAST_ANGLES = P_ANGLES + np.random.normal(0, 0.2, NUM_PARTICLES).astype(np.float32)
BLAST_SPEEDS = np.random.uniform(350, 1100, NUM_PARTICLES).astype(np.float32)
BLAST_TURB = np.random.uniform(-3.0, 3.0, NUM_PARTICLES).astype(np.float32)

def render_act4_frame(frame_idx):
    """
    Renders Act 4: Gravitational Singularity & Supernova Blast (Frames 540 to 719)
    """
    local_idx = frame_idx - 540  # 0 to 179
    w, h = 1920, 1080
    frame = np.full((h, w, 3), BG_COLOR, dtype=np.uint8)
    
    cx, cy = w // 2, h // 2
    t = local_idx / 60.0
    
    # Climax event occurs at local_idx = 92 (10.54s in overall timeline)
    climax_frame = 92
    
    # Camera shake on and after climax
    shake_x, shake_y = 0, 0
    if local_idx >= climax_frame:
        frames_since_blast = local_idx - climax_frame
        decay = np.exp(-frames_since_blast * 0.12)
        shake_x = int(np.random.uniform(-18, 18) * decay)
        shake_y = int(np.random.uniform(-14, 14) * decay)
    
    center_x = cx + shake_x
    center_y = cy + shake_y

    # --- PHASE 1: COMPRESSION INTO SINGULARITY (Frames 0 to 91 | 9.0s to 10.53s) ---
    if local_idx < climax_frame:
        p_comp = local_idx / float(climax_frame)
        e_comp = ease_in_expo(p_comp)
        
        # Exponential spin acceleration
        spin_mult = 1.0 + 12.0 * e_comp
        cur_angles = P_ANGLES + (P_SPEEDS * spin_mult * t * 2.0)
        
        # Inward contraction: radii shrink toward center
        cur_radii = P_RADII * (1.0 - 0.92 * e_comp) + 12.0 * np.sin(cur_angles * 3)
        
        px = center_x + cur_radii * np.cos(cur_angles)
        py = center_y + cur_radii * np.sin(cur_angles)
        
        # Draw central glow increasing in heat
        glow_rad = int(30 + 180 * (1.0 - e_comp))
        glow_col = (
            int(255 * (1.0 - e_comp * 0.5)),
            int(240 * (1.0 - e_comp * 0.3)),
            int(100 + 155 * e_comp)
        )
        cv2.circle(frame, (center_x, center_y), glow_rad, (glow_col[0]//6, glow_col[1]//6, glow_col[2]//6), -1)
        
        # Draw particles with speed-lines / trails
        for i in range(0, NUM_PARTICLES, 2):
            x, y = int(px[i]), int(py[i])
            if 0 <= x < w and 0 <= y < h:
                # Color gradient: Cyan -> Magenta -> White core
                dist = cur_radii[i]
                if dist < 40:
                    col = WHITE
                elif dist < 160:
                    col = CYAN
                else:
                    col = MAGENTA
                cv2.circle(frame, (x, y), P_SIZES[i], col, -1)

        # Telemetry during buildup
        cv2.putText(frame, "COMPRESSING GRAVITATIONAL FIELD", (center_x - 180, center_y - 240),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.48, CYAN, 1, cv2.LINE_AA)
        cv2.putText(frame, f"SINGULARITY DENSITY: {(e_comp * 100):05.1f}%", (center_x - 140, center_y + 260),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, GOLD, 1, cv2.LINE_AA)

    # --- PHASE 2: SUPERNOVA BLAST & SHOCKWAVE (Frames 92 to 179 | 10.54s to 12.0s) ---
    else:
        dt_blast = (local_idx - climax_frame) / 60.0
        p_blast = (local_idx - climax_frame) / float(180 - climax_frame)
        e_blast = ease_out_expo(p_blast)
        
        # 1. Blinding initial flash
        if local_idx - climax_frame < 8:
            flash_intensity = (8 - (local_idx - climax_frame)) / 8.0
            flash = np.full((h, w, 3), int(255 * flash_intensity), dtype=np.uint8)
            frame = cv2.add(frame, flash)

        # 2. Expanding Shockwave Ring
        shock_r = int(e_blast * 1400)
        shock_thickness = max(1, int(18 * (1.0 - e_blast)))
        shock_alpha = np.clip(1.0 - e_blast * 0.85, 0.0, 1.0)
        shock_col = (int(255 * shock_alpha), int(240 * shock_alpha), int(180 * shock_alpha))
        if shock_r > 0:
            cv2.circle(frame, (center_x, center_y), shock_r, shock_col, shock_thickness, cv2.LINE_AA)
            # Secondary inner ring
            if shock_r > 80:
                cv2.circle(frame, (center_x, center_y), int(shock_r * 0.7), (int(85*shock_alpha), int(0*shock_alpha), int(255*shock_alpha)), max(1, shock_thickness // 2), cv2.LINE_AA)

        # 3. Anamorphic Horizontal Lens Streak
        streak_len = int(w * (1.0 - e_blast * 0.6))
        streak_h = max(2, int(8 * (1.0 - e_blast)))
        cv2.line(frame, (center_x - streak_len // 2, center_y), (center_x + streak_len // 2, center_y), (255, 255, 255), streak_h, cv2.LINE_AA)
        cv2.line(frame, (center_x - streak_len // 3, center_y), (center_x + streak_len // 3, center_y), CYAN, streak_h * 2, cv2.LINE_AA)

        # 4. Particles blasted outward with exponential drag and turbulence
        cur_radii = 20.0 + BLAST_SPEEDS * (1.0 - np.exp(-12.0 * dt_blast))
        cur_angles = BLAST_ANGLES + BLAST_TURB * np.sin(dt_blast * 4.0)
        
        px = center_x + cur_radii * np.cos(cur_angles)
        py = center_y + cur_radii * np.sin(cur_angles)
        
        # Color transition after blast
        for i in range(0, NUM_PARTICLES, 2):
            x, y = int(px[i]), int(py[i])
            if 0 <= x < w and 0 <= y < h:
                # Radial color
                d_pct = cur_radii[i] / 1200.0
                if d_pct < 0.2:
                    col = WHITE
                elif d_pct < 0.5:
                    col = CYAN
                elif d_pct < 0.8:
                    col = MAGENTA
                else:
                    col = SILVER
                cv2.circle(frame, (x, y), P_SIZES[i], col, -1)

        # Telemetry callouts
        cv2.putText(frame, "DETONATION // THERMAL RELEASE", (center_x - 170, center_y - 240),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, WHITE, 1, cv2.LINE_AA)
        cv2.putText(frame, f"EXPANSION VELOCITY: {max(0, int((1.0 - e_blast) * 28400)):,d} km/s", (center_x - 180, center_y + 260),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, CYAN, 1, cv2.LINE_AA)

    # --- CHROMATIC ABERRATION SPIKES ---
    chroma_offset = 0
    if local_idx >= climax_frame and (local_idx - climax_frame) < 22:
        # Massive chromatic blast on impact!
        rel_f = (local_idx - climax_frame) / 22.0
        chroma_offset = int(24 * (1.0 - rel_f))
    elif local_idx >= 165:
        # Transition acceleration into Act 5
        p_out = (local_idx - 165) / 14.0
        chroma_offset = int(14 * p_out)
        
    if chroma_offset > 0:
        frame = apply_chromatic_aberration(frame, offset_x=chroma_offset, offset_y=shake_y // 2)

    frame = apply_bloom(frame, threshold=190, blur_radius=27, intensity=0.7)
    frame = apply_vignette(frame, strength=0.35)
    draw_hud_brackets(frame, w, h, margin=60, size=24, color=(90, 80, 70))
    
    # Global Frame Telemetry (NO UNICODE)
    timecode = f"TC: 00:00:{(frame_idx // 60):02d}:{(frame_idx % 60):02d}"
    cv2.putText(frame, timecode, (80, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "STATUS // PEAK ENERGY  |  60.0 FPS", (w - 320, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "ACT 04 // COMPUTATIONAL SINGULARITY", (80, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 120, 255), 1, cv2.LINE_AA)
    cv2.putText(frame, f"F: {frame_idx:04d} / 0900", (w - 200, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)

    return frame
