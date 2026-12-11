"""
Master Render Orchestrator for 15-Second Motion Design Showreel
Renders 900 frames (1920x1080 @ 60 FPS) and pipes directly into FFmpeg H.264
Then muxes with 48kHz synthesized stereo soundtrack.
"""

import sys
import os
import time
import subprocess
import cv2
import numpy as np

# Add src to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from scene_act1 import render_act1_frame
from scene_act2 import render_act2_frame
from scene_act3 import render_act3_frame
from scene_act4 import render_act4_frame
from scene_act5 import render_act5_frame
from create_soundtrack import synthesize_showreel_soundtrack

def main():
    print("=" * 70)
    print("STARTING 15-SECOND MOTION DESIGN SHOWREEL PRODUCTION")
    print("=" * 70)

    work_dir = "/tmp/motion_showreel"
    out_dir = os.path.join(work_dir, "output")
    os.makedirs(out_dir, exist_ok=True)
    
    video_raw_path = os.path.join(out_dir, "showreel_video_raw.mp4")
    wav_path = os.path.join(out_dir, "soundtrack.wav")
    final_mp4_path = os.path.join(out_dir, "showreel_1080p.mp4")
    
    # 1. Synthesize Audio Soundtrack if not present
    if not os.path.exists(wav_path):
        print("\n[STEP 1/3] Synthesizing 15-second 48kHz audio track...")
        synthesize_showreel_soundtrack(wav_path)
    else:
        print("\n[STEP 1/3] Audio track already synthesized.")

    # 2. Pre-cache representative frames from Acts 1-4 for Act 5's subliminal flash cuts
    print("\n[STEP 2/3] Caching flash frames for subliminal montage...")
    flash_cache = {
        0: render_act1_frame(60),
        1: render_act2_frame(240),
        2: render_act3_frame(420),
        3: render_act4_frame(640)
    }

    # 3. Setup FFmpeg pipe for 1920x1080 60 FPS
    print("\n[STEP 3/3] Rendering 900 frames @ 60 FPS (1920x1080)...")
    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", "1920x1080",
        "-pix_fmt", "bgr24",
        "-r", "60",
        "-i", "-",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "17",
        "-pix_fmt", "yuv420p",
        video_raw_path
    ]

    pipe = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)

    t_start = time.time()
    total_frames = 900

    for f_idx in range(total_frames):
        # Route to respective scene
        if f_idx < 180:
            frame = render_act1_frame(f_idx)
        elif f_idx < 360:
            frame = render_act2_frame(f_idx)
        elif f_idx < 540:
            frame = render_act3_frame(f_idx)
        elif f_idx < 720:
            frame = render_act4_frame(f_idx)
        else:
            frame = render_act5_frame(f_idx, act_frames_cache=flash_cache)

        # Write raw bytes to FFmpeg stdin
        pipe.stdin.write(frame.tobytes())

        # Progress reporting every 90 frames (1.5 seconds of video)
        if (f_idx + 1) % 90 == 0 or f_idx == total_frames - 1:
            elapsed = time.time() - t_start
            fps_render = (f_idx + 1) / max(elapsed, 0.001)
            percent = ((f_idx + 1) / total_frames) * 100.0
            eta = (total_frames - (f_idx + 1)) / max(fps_render, 0.001)
            print(f" -> Frame {f_idx + 1:03d}/{total_frames} ({percent:5.1f}%) | Speed: {fps_render:5.1f} fps | Elapsed: {elapsed:4.1f}s | ETA: {eta:4.1f}s")

    pipe.stdin.close()
    pipe.wait()

    render_dur = time.time() - t_start
    print(f"\nVideo stream rendering complete in {render_dur:.2f}s ({total_frames/render_dur:.1f} fps average)")

    # 4. Mux Video + Audio with FFmpeg
    print(f"\n[FINAL MUX] Combining 60 FPS video + 48kHz audio into master MP4...")
    mux_cmd = [
        "ffmpeg", "-y",
        "-i", video_raw_path,
        "-i", wav_path,
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "320k",
        "-shortest",
        final_mp4_path
    ]
    subprocess.run(mux_cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    file_size_mb = os.path.getsize(final_mp4_path) / (1024 * 1024)
    print("=" * 70)
    print(f"MASTER SHOWREEL CREATED SUCCESSFULLY!")
    print(f"File: {final_mp4_path}")
    print(f"Size: {file_size_mb:.2f} MB")
    print(f"Resolution: 1920x1080 | Framerate: 60.0 FPS | Duration: 15.00s")
    print("=" * 70)

if __name__ == "__main__":
    main()
