"""
ACT 2: 3D Parametric Geometry & Procedural Morphology (Frames 180 to 359)
Duration: 3.0 seconds (3.0s to 6.0s) @ 60 FPS
"""

import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont
import os
from renderer_math import (
    rotate_x, rotate_y, rotate_z, project_3d,
    ease_out_expo, ease_in_out_cubic, ease_out_elastic,
    apply_chromatic_aberration, apply_bloom, apply_vignette,
    draw_hud_brackets, CYAN, MAGENTA, GOLD, WHITE, SILVER, BG_COLOR, DARK_BLUE
)

# Load fonts
FONT_DIR = "/tmp/motion_showreel/fonts"
try:
    FONT_SANS = ImageFont.truetype(os.path.join(FONT_DIR, "SpaceGrotesk.ttf"), 24)
    FONT_MONO = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 16)
    FONT_MONO_SM = ImageFont.truetype(os.path.join(FONT_DIR, "JetBrainsMono.ttf"), 13)
except Exception:
    FONT_SANS = ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", 24)
    FONT_MONO = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 16)
    FONT_MONO_SM = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 13)

# Pre-generate 3D Torus Knot Points
def generate_torus_knot(p=2, q=3, num_points=240, R=220, r=80):
    u = np.linspace(0, 2 * np.pi, num_points, endpoint=False)
    x = (R + r * np.cos(q * u)) * np.cos(p * u)
    y = (R + r * np.cos(q * u)) * np.sin(p * u)
    z = -r * np.sin(q * u)
    return np.column_stack((x, y, z))

# Pre-generate Gimbal Ring Points
def generate_circle_3d(radius, num_points=90, plane='xy'):
    theta = np.linspace(0, 2 * np.pi, num_points, endpoint=False)
    cos_t = radius * np.cos(theta)
    sin_t = radius * np.sin(theta)
    zeros = np.zeros_like(theta)
    if plane == 'xy':
        return np.column_stack((cos_t, sin_t, zeros))
    elif plane == 'xz':
        return np.column_stack((cos_t, zeros, sin_t))
    else: # yz
        return np.column_stack((zeros, cos_t, sin_t))

# Golden ratio for Icosahedron
PHI = (1.0 + np.sqrt(5.0)) / 2.0
ICO_VERTICES_BASE = np.array([
    [-1,  PHI, 0], [ 1,  PHI, 0], [-1, -PHI, 0], [ 1, -PHI, 0],
    [ 0, -1,  PHI], [ 0,  1,  PHI], [ 0, -1, -PHI], [ 0,  1, -PHI],
    [ PHI, 0, -1], [ PHI, 0,  1], [-PHI, 0, -1], [-PHI, 0,  1]
], dtype=np.float32)
# Normalize to radius 260
ICO_VERTICES_BASE = (ICO_VERTICES_BASE / np.linalg.norm(ICO_VERTICES_BASE[0])) * 260.0

ICO_EDGES = [
    (0,1), (0,5), (0,7), (0,10), (0,11),
    (1,5), (1,7), (1,8), (1,9),
    (2,3), (2,4), (2,6), (2,10), (2,11),
    (3,4), (3,6), (3,8), (3,9),
    (4,5), (4,9), (4,11),
    (5,9), (5,11),
    (6,7), (6,8), (6,10),
    (7,8), (7,10),
    (8,9), (10,11)
]

TORUS_KNOT = generate_torus_knot()
RING_OUTER = generate_circle_3d(360, num_points=120, plane='xy')
RING_MID = generate_circle_3d(290, num_points=100, plane='xz')
RING_INNER = generate_circle_3d(220, num_points=80, plane='yz')

def render_act2_frame(frame_idx):
    """
    Renders Act 2: 3D Procedural Geometry & Morphology (Frames 180 to 359)
    """
    local_idx = frame_idx - 180  # 0 to 179
    w, h = 1920, 1080
    frame = np.full((h, w, 3), BG_COLOR, dtype=np.uint8)
    
    t = local_idx / 60.0
    
    # 1. Subtle Radial Background Glow behind 3D object
    center_glow = np.zeros((h, w, 3), dtype=np.uint8)
    cv2.circle(center_glow, (w // 2, h // 2), 480, (40, 20, 10), -1)
    center_glow = cv2.GaussianBlur(center_glow, (151, 151), 0)
    frame = cv2.add(frame, center_glow)
    
    # Grid lines
    for gy in range(120, h - 120, 160):
        cv2.line(frame, (120, gy), (w - 120, gy), (22, 18, 15), 1)
    for gx in range(160, w - 160, 200):
        cv2.line(frame, (gx, 120), (gx, h - 120), (22, 18, 15), 1)

    # 3D Camera Angles with continuous rotational momentum
    rot_y = t * 1.4 + np.sin(t * 0.8) * 0.5
    rot_x = np.sin(t * 1.1) * 0.4 + 0.3
    rot_z = t * 0.5
    
    # Camera distance with dynamic zoom in and out
    cam_z = -750 + np.sin(t * 1.5) * 120
    
    # Morph phase: 0.0 to 1.0 starting at local_idx = 75 (around 4.25s)
    morph_p = np.clip((local_idx - 75) / 55.0, 0.0, 1.0)
    e_morph = ease_in_out_cubic(morph_p)
    
    # --- DRAW 3D PROCEDURAL OBJECT ---
    if morph_p < 1.0:
        # 1. Concentric Gimbal Rings
        # Outer ring rotates on X+Z
        r_outer = rotate_z(rotate_x(rotate_y(RING_OUTER, rot_y * 0.8), rot_x), rot_z * 0.6)
        pts_outer_2d, z_outer = project_3d(r_outer, w, h, fov=850, camera_z=cam_z)
        
        # Mid ring rotates counter
        r_mid = rotate_x(rotate_y(rotate_z(RING_MID, -rot_z * 1.2), -rot_y * 1.1), rot_x * 0.7)
        pts_mid_2d, z_mid = project_3d(r_mid, w, h, fov=850, camera_z=cam_z)
        
        # Inner ring
        r_inner = rotate_y(rotate_x(RING_INNER, rot_x * 1.5), rot_y * 1.6)
        pts_inner_2d, z_inner = project_3d(r_inner, w, h, fov=850, camera_z=cam_z)
        
        # Helper to draw depth-shaded loop
        def draw_depth_loop(pts_2d, z_vals, base_color, alpha_weight=1.0):
            n = len(pts_2d)
            for i in range(n):
                p_a = (int(pts_2d[i][0]), int(pts_2d[i][1]))
                p_b = (int(pts_2d[(i + 1) % n][0]), int(pts_2d[(i + 1) % n][1]))
                # Depth attenuation
                avg_z = (z_vals[i] + z_vals[(i + 1) % n]) / 2.0
                depth_factor = np.clip((1200 - avg_z) / 800.0, 0.2, 1.0)
                col = tuple([int(c * depth_factor * alpha_weight) for c in base_color])
                thick = 2 if depth_factor > 0.7 else 1
                cv2.line(frame, p_a, p_b, col, thick, cv2.LINE_AA)

        ring_alpha = 1.0 - e_morph
        draw_depth_loop(pts_outer_2d, z_outer, CYAN, ring_alpha)
        draw_depth_loop(pts_mid_2d, z_mid, MAGENTA, ring_alpha)
        draw_depth_loop(pts_inner_2d, z_inner, GOLD, ring_alpha)

        # 2. Torus Knot
        r_knot = rotate_z(rotate_x(rotate_y(TORUS_KNOT, rot_y * 1.5), rot_x * 1.2), rot_z)
        
        # If morphing, interpolate Torus Knot points into an expanding sphere/point cloud
        if morph_p > 0.0:
            radii = np.linalg.norm(r_knot, axis=1, keepdims=True)
            sphere_pts = (r_knot / (radii + 1e-5)) * (260.0 + 80.0 * np.sin(local_idx * 0.2))
            r_knot = (1.0 - e_morph) * r_knot + e_morph * sphere_pts

        pts_knot_2d, z_knot = project_3d(r_knot, w, h, fov=850, camera_z=cam_z)
        
        # Draw Torus Knot line segments with glowing vertices
        n_k = len(pts_knot_2d)
        for i in range(n_k):
            p1 = (int(pts_knot_2d[i][0]), int(pts_knot_2d[i][1]))
            p2 = (int(pts_knot_2d[(i + 1) % n_k][0]), int(pts_knot_2d[(i + 1) % n_k][1]))
            avg_z = (z_knot[i] + z_knot[(i + 1) % n_k]) / 2.0
            depth_factor = np.clip((1100 - avg_z) / 700.0, 0.25, 1.0)
            
            # Gradient color between Cyan and White
            col = (
                int(255 * depth_factor),
                int((240 + 15 * depth_factor)),
                int(120 * depth_factor)
            )
            cv2.line(frame, p1, p2, col, 2 if depth_factor > 0.6 else 1, cv2.LINE_AA)
            
            # Pulsing vertices
            if i % 6 == 0 and depth_factor > 0.5:
                cv2.circle(frame, p1, int(3 * depth_factor), WHITE, -1)
                cv2.circle(frame, p1, int(6 * depth_factor), CYAN, 1, cv2.LINE_AA)

    # --- MORPHED GEODESIC ICOSAHEDRON (Frames 240 to 359) ---
    if morph_p > 0.1:
        ico_alpha = ease_out_expo((morph_p - 0.1) / 0.9)
        # Rotate icosahedron
        r_ico = rotate_z(rotate_x(rotate_y(ICO_VERTICES_BASE, rot_y * 1.8), rot_x * 1.4), rot_z * 0.9)
        pts_ico_2d, z_ico = project_3d(r_ico, w, h, fov=850, camera_z=cam_z)
        
        # Draw translucent glowing faces
        # Draw all 30 edges
        for idx1, idx2 in ICO_EDGES:
            p1 = (int(pts_ico_2d[idx1][0]), int(pts_ico_2d[idx1][1]))
            p2 = (int(pts_ico_2d[idx2][0]), int(pts_ico_2d[idx2][1]))
            avg_z = (z_ico[idx1] + z_ico[idx2]) / 2.0
            df = np.clip((1100 - avg_z) / 700.0, 0.2, 1.0) * ico_alpha
            
            edge_col = (int(255 * df), int(100 * df), int(255 * df)) # Violet/Magenta
            cv2.line(frame, p1, p2, edge_col, 2 if df > 0.6 else 1, cv2.LINE_AA)

        # Draw glowing vertex nodes with distance telemetry
        for i in range(12):
            pt = (int(pts_ico_2d[i][0]), int(pts_ico_2d[i][1]))
            df = np.clip((1100 - z_ico[i]) / 700.0, 0.2, 1.0) * ico_alpha
            rad = int(5 * df) + 1
            cv2.circle(frame, pt, rad, WHITE, -1)
            cv2.circle(frame, pt, rad + 4, CYAN, 1, cv2.LINE_AA)
            
        # Draw dynamic telemetry raycast between vertex 0 and vertex 1
        p_v0 = (int(pts_ico_2d[0][0]), int(pts_ico_2d[0][1]))
        p_v1 = (int(pts_ico_2d[1][0]), int(pts_ico_2d[1][1]))
        cv2.line(frame, p_v0, p_v1, GOLD, 1, cv2.LINE_AA)
        mid_x = (p_v0[0] + p_v1[0]) // 2
        mid_y = (p_v0[1] + p_v1[1]) // 2
        cv2.putText(frame, "d = 1.6180 [PHI]", (mid_x + 10, mid_y - 8),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.4, GOLD, 1, cv2.LINE_AA)

    # --- 3D TELEMETRY & MEASUREMENT OVERLAYS ---
    # Floating axis compass in top-right
    compass_center = np.array([w - 180, 220, 0], dtype=np.float32)
    axis_len = 50.0
    axes = np.array([
        [axis_len, 0, 0],
        [0, -axis_len, 0],
        [0, 0, axis_len]
    ])
    r_axes = rotate_z(rotate_x(rotate_y(axes, rot_y), rot_x), rot_z)
    
    cv2.line(frame, (w - 180, 220), (int(w - 180 + r_axes[0, 0]), int(220 + r_axes[0, 1])), (0, 0, 255), 2, cv2.LINE_AA)
    cv2.line(frame, (w - 180, 220), (int(w - 180 + r_axes[1, 0]), int(220 + r_axes[1, 1])), (0, 255, 0), 2, cv2.LINE_AA)
    cv2.line(frame, (w - 180, 220), (int(w - 180 + r_axes[2, 0]), int(220 + r_axes[2, 1])), (255, 200, 0), 2, cv2.LINE_AA)
    cv2.putText(frame, "X", (int(w - 170 + r_axes[0, 0]), int(220 + r_axes[0, 1])), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (100, 100, 255), 1)
    cv2.putText(frame, "Y", (int(w - 170 + r_axes[1, 0]), int(220 + r_axes[1, 1])), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (100, 255, 100), 1)
    cv2.putText(frame, "Z", (int(w - 170 + r_axes[2, 0]), int(220 + r_axes[2, 1])), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (255, 200, 100), 1)
    cv2.putText(frame, "GIMBAL PERSPECTIVE", (w - 240, 290), cv2.FONT_HERSHEY_SIMPLEX, 0.38, SILVER, 1, cv2.LINE_AA)

    # Real-time technical telemetry readouts
    cv2.putText(frame, f"ROT_X: {np.degrees(rot_x)%360:05.1f} deg", (120, 220), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)
    cv2.putText(frame, f"ROT_Y: {np.degrees(rot_y)%360:05.1f} deg", (120, 245), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)
    cv2.putText(frame, f"VERTICES: 1,440", (120, 270), cv2.FONT_HERSHEY_SIMPLEX, 0.42, CYAN, 1, cv2.LINE_AA)
    cv2.putText(frame, f"TOPOLOGY: PARAMETRIC_SURFACE", (120, 295), cv2.FONT_HERSHEY_SIMPLEX, 0.42, SILVER, 1, cv2.LINE_AA)
    
    # Active stage descriptor badge
    stage_text = "PROCEDURAL TORUS KNOT" if morph_p < 0.5 else "GEODESIC ICOSAHEDRON"
    cv2.putText(frame, f"[ {stage_text} ]", (w // 2 - 140, 140), cv2.FONT_HERSHEY_SIMPLEX, 0.5, CYAN, 1, cv2.LINE_AA)

    # Transition warp into Act 3 on frames 350-359
    chroma_offset = 0
    if 348 <= frame_idx <= 359:
        p_out = (frame_idx - 348) / 11.0
        chroma_offset = int(16 * p_out)
    elif 180 <= frame_idx <= 188:
        # Snap in from Act 1
        chroma_offset = int(10 * (1.0 - (frame_idx - 180) / 8.0))
        
    if chroma_offset > 0:
        frame = apply_chromatic_aberration(frame, offset_x=chroma_offset)

    frame = apply_bloom(frame, threshold=200, blur_radius=21, intensity=0.55)
    frame = apply_vignette(frame, strength=0.4)
    draw_hud_brackets(frame, w, h, margin=60, size=24, color=(90, 80, 70))
    
    # Global Frame Telemetry (NO UNICODE TO AVOID ???)
    timecode = f"TC: 00:00:{(frame_idx // 60):02d}:{(frame_idx % 60):02d}"
    cv2.putText(frame, timecode, (80, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "STATUS // NOMINAL  |  60.0 FPS", (w - 320, 95), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)
    cv2.putText(frame, "ACT 02 // PARAMETRIC 3D MORPHOLOGY", (80, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, MAGENTA, 1, cv2.LINE_AA)
    cv2.putText(frame, f"F: {frame_idx:04d} / 0900", (w - 200, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (160, 150, 140), 1, cv2.LINE_AA)

    return frame
