"""
Math, 3D Projection, Easing, and Image Processing Utilities
Optimized for 60 FPS 1080p Motion Graphics Rendering
"""

import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

# --- EASING FUNCTIONS ---
def ease_in_out_cubic(t):
    t = np.clip(t, 0.0, 1.0)
    return 4 * t * t * t if t < 0.5 else 1 - np.power(-2 * t + 2, 3) / 2

def ease_out_expo(t):
    t = np.clip(t, 0.0, 1.0)
    return 1.0 if t >= 1.0 else 1.0 - np.power(2, -10 * t)

def ease_in_expo(t):
    t = np.clip(t, 0.0, 1.0)
    return 0.0 if t <= 0.0 else np.power(2, 10 * t - 10)

def ease_out_back(t, s=1.70158):
    t = np.clip(t, 0.0, 1.0) - 1.0
    return t * t * ((s + 1) * t + s) + 1.0

def ease_out_elastic(t):
    t = np.clip(t, 0.0, 1.0)
    if t == 0: return 0.0
    if t == 1: return 1.0
    p = 0.3
    s = p / 4.0
    return np.power(2, -10 * t) * np.sin((t - s) * (2 * np.pi) / p) + 1.0

# --- COLOR DEFINITIONS (BGR FOR OPENCV) ---
BG_COLOR = (9, 7, 6)          # #060709 Deep Obsidian
CYAN = (255, 240, 0)          # #00F0FF Neon Cyan (BGR)
MAGENTA = (85, 0, 255)        # #FF0055 Neon Pink/Magenta (BGR)
GOLD = (0, 230, 255)          # #FFE600 Solar Amber/Gold (BGR)
WHITE = (255, 255, 255)
SILVER = (173, 153, 138)      # #8A99AD Tech Silver (BGR)
DARK_BLUE = (61, 45, 36)      # #242D3D Wireframe blue
GRID_DOT = (35, 28, 24)       # Subtle grid dot

# --- 3D TRANSFORMATIONS & PROJECTIONS ---
def rotate_x(points, angle):
    c, s = np.cos(angle), np.sin(angle)
    R = np.array([
        [1,  0,  0],
        [0,  c, -s],
        [0,  s,  c]
    ])
    return points @ R.T

def rotate_y(points, angle):
    c, s = np.cos(angle), np.sin(angle)
    R = np.array([
        [ c, 0, s],
        [ 0, 1, 0],
        [-s, 0, c]
    ])
    return points @ R.T

def rotate_z(points, angle):
    c, s = np.cos(angle), np.sin(angle)
    R = np.array([
        [c, -s, 0],
        [s,  c, 0],
        [0,  0, 1]
    ])
    return points @ R.T

def project_3d(points, width=1920, height=1080, fov=900, camera_z=-600):
    """
    Project 3D points (N, 3) to 2D screen coordinates (N, 2) and return depth z
    """
    z = points[:, 2] - camera_z
    # Avoid division by zero
    z = np.maximum(z, 1.0)
    factor = fov / z
    x2d = points[:, 0] * factor + (width / 2.0)
    y2d = points[:, 1] * factor + (height / 2.0)
    return np.column_stack((x2d, y2d)), z

# --- OPTICAL POST-PROCESSING FX ---
def apply_chromatic_aberration(img, offset_x=4, offset_y=0):
    """
    Simulates high-speed optical lens chromatic dispersion by splitting R and B channels
    img is BGR format uint8
    """
    if offset_x == 0 and offset_y == 0:
        return img
    h, w = img.shape[:2]
    b, g, r = cv2.split(img)
    
    # Shift Blue channel
    M_b = np.float32([[1, 0, offset_x], [0, 1, offset_y]])
    b_shifted = cv2.warpAffine(b, M_b, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    
    # Shift Red channel in opposite direction
    M_r = np.float32([[1, 0, -offset_x], [0, 1, -offset_y]])
    r_shifted = cv2.warpAffine(r, M_r, (w, h), borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    
    return cv2.merge([b_shifted, g, r_shifted])

def apply_bloom(img, threshold=180, blur_radius=25, intensity=0.6):
    """
    Extracts brightest highlights, applies gaussian blur, and additively blends back
    """
    # Convert to grayscale to mask bright pixels
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, mask = cv2.threshold(gray, threshold, 255, cv2.THRESH_BINARY)
    
    highlights = cv2.bitwise_and(img, img, mask=mask)
    # Downscale and blur for fast bloom
    h, w = img.shape[:2]
    small = cv2.resize(highlights, (w // 4, h // 4))
    blurred = cv2.GaussianBlur(small, (blur_radius | 1, blur_radius | 1), 0)
    bloom = cv2.resize(blurred, (w, h))
    
    # Additive blend with clipping
    out = cv2.addWeighted(img, 1.0, bloom, intensity, 0)
    return out

def apply_vignette(img, strength=0.45):
    """
    Adds a cinematic vignette darkening toward corners
    """
    h, w = img.shape[:2]
    # Fast vignette using radial distance
    y, x = np.ogrid[:h, :w]
    cx, cy = w / 2, h / 2
    r_sq = (x - cx)**2 + (y - cy)**2
    max_r_sq = cx**2 + cy**2
    vignette = 1.0 - strength * (r_sq / max_r_sq)
    vignette = np.clip(vignette, 0.0, 1.0)[:, :, np.newaxis]
    return (img * vignette).astype(np.uint8)

def draw_hud_brackets(img, w=1920, h=1080, margin=50, size=30, color=(140, 120, 100)):
    """
    Draws minimalist 16:9 framing corners
    """
    # Top-Left
    cv2.line(img, (margin, margin), (margin + size, margin), color, 1, cv2.LINE_AA)
    cv2.line(img, (margin, margin), (margin, margin + size), color, 1, cv2.LINE_AA)
    # Top-Right
    cv2.line(img, (w - margin, margin), (w - margin - size, margin), color, 1, cv2.LINE_AA)
    cv2.line(img, (w - margin, margin), (w - margin, margin + size), color, 1, cv2.LINE_AA)
    # Bottom-Left
    cv2.line(img, (margin, h - margin), (margin + size, h - margin), color, 1, cv2.LINE_AA)
    cv2.line(img, (margin, h - margin), (margin, h - margin - size), color, 1, cv2.LINE_AA)
    # Bottom-Right
    cv2.line(img, (w - margin, h - margin), (w - margin - size, h - margin), color, 1, cv2.LINE_AA)
    cv2.line(img, (w - margin, h - margin), (w - margin, h - margin - size), color, 1, cv2.LINE_AA)
