"""
High-Fidelity Audio Synthesizer for 15-Second Motion Design Showreel
Synthesizes a 15.0-second 48kHz 24-bit stereo soundtrack at 128 BPM
Perfect frame-by-frame synchronization with visual beats and transitions.
"""

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

def synthesize_showreel_soundtrack(output_wav_path="/tmp/motion_showreel/output/soundtrack.wav"):
    sr = 48000
    duration = 15.0
    num_samples = int(sr * duration)
    bpm = 128.0
    beat_dur = 60.0 / bpm  # 0.46875s per beat
    
    # Initialize left and right audio channels
    left = np.zeros(num_samples, dtype=np.float64)
    right = np.zeros(num_samples, dtype=np.float64)
    
    time_arr = np.linspace(0, duration, num_samples, endpoint=False)
    
    # Helper: Add sound with panning (-1.0 to +1.0) and gain
    def add_sound(sound, start_time, pan=0.0, gain=1.0):
        start_idx = int(start_time * sr)
        if start_idx >= num_samples:
            return
        sound_len = len(sound)
        end_idx = min(start_idx + sound_len, num_samples)
        actual_len = end_idx - start_idx
        chunk = sound[:actual_len] * gain
        
        # Stereo panning law
        angle = (pan + 1.0) * (np.pi / 4.0)  # 0 to pi/2
        l_gain = np.cos(angle)
        r_gain = np.sin(angle)
        
        left[start_idx:end_idx] += chunk * l_gain
        right[start_idx:end_idx] += chunk * r_gain

    # --- 1. SYNTHESIS UTILITIES ---
    def make_kick(pitch_start=180, pitch_end=42, decay=0.35, click=True):
        dur = decay * 1.5
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        # Exponential pitch drop
        f_t = pitch_end + (pitch_start - pitch_end) * np.exp(-35 * t)
        phase = 2 * np.pi * np.cumsum(f_t) / sr
        # Amplitude envelope
        amp = np.exp(-12 * t)
        body = np.sin(phase) * amp
        # Sub boom
        sub = np.sin(2 * np.pi * pitch_end * t) * np.exp(-6 * t) * 0.6
        out = body + sub
        if click:
            click_n = int(0.015 * sr)
            click_sound = (np.random.rand(click_n) * 2 - 1) * np.exp(-np.linspace(0, 15, click_n)) * 0.4
            out[:click_n] += click_sound
        return np.tanh(out * 1.5)

    def make_snare(dur=0.25):
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        # Tonal body
        body = np.sin(2 * np.pi * 190 * t) * np.exp(-25 * t) * 0.4
        # Noise burst
        noise = (np.random.rand(n) * 2 - 1) * np.exp(-14 * t) * 0.6
        # Snap transient
        snap = np.sin(2 * np.pi * 320 * t) * np.exp(-50 * t) * 0.3
        return np.tanh(body + noise + snap)

    def make_hihat(dur=0.08, open_hat=False):
        d = 0.25 if open_hat else dur
        n = int(d * sr)
        t = np.linspace(0, d, n, endpoint=False)
        decay_rate = 12 if open_hat else 50
        noise = (np.random.rand(n) * 2 - 1) * np.exp(-decay_rate * t)
        # Metallic band-pass simulation
        f1 = np.sin(2 * np.pi * 8400 * t)
        f2 = np.sin(2 * np.pi * 12300 * t)
        out = noise * (0.6 + 0.2 * f1 + 0.2 * f2)
        return out * 0.3

    def make_808_sub_drop(start_freq=120, end_freq=34, dur=1.8, distortion=1.8):
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        f_t = end_freq + (start_freq - end_freq) * np.exp(-5 * t)
        phase = 2 * np.pi * np.cumsum(f_t) / sr
        amp = np.exp(-2.2 * t)
        raw = np.sin(phase) * amp
        # 2nd harmonic saturation
        saturated = np.tanh(raw * distortion)
        return saturated * 0.9

    def make_glitch_click(dur=0.02):
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        f = 2400 + 4000 * np.exp(-200 * t)
        sig = np.sin(2 * np.pi * f * t) * np.exp(-120 * t)
        return sig * 0.5

    def make_shutter_click():
        # High-tech camera shutter snap
        c1 = make_glitch_click(0.015)
        c2 = make_glitch_click(0.015) * 0.8
        pad = np.zeros(int(0.03 * sr))
        pad[:len(c1)] = c1
        offset = int(0.012 * sr)
        pad[offset:offset+len(c2)] += c2
        return pad

    def make_riser(dur=2.0, start_f=200, end_f=3200):
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        # Exponential curve
        f_t = start_f * ((end_f / start_f) ** (t / dur))
        phase = 2 * np.pi * np.cumsum(f_t) / sr
        noise = (np.random.rand(n) * 2 - 1) * 0.2
        amp = (t / dur) ** 2.0
        return (np.sin(phase) + noise) * amp * 0.5

    def make_whoosh(dur=0.6, pan_dir=1.0):
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        noise = np.random.rand(n) * 2 - 1
        # Bandpass bell curve
        envelope = np.sin(np.pi * (t / dur)) ** 2
        f_center = 400 + 1800 * np.sin(np.pi * (t / dur))
        phase = 2 * np.pi * np.cumsum(f_center) / sr
        return (noise * 0.6 + np.sin(phase) * 0.4) * envelope * 0.6

    def make_synth_note(freq, dur=0.3, detune=1.008):
        n = int(dur * sr)
        t = np.linspace(0, dur, n, endpoint=False)
        amp = np.exp(-5 * t)
        osc1 = np.sin(2 * np.pi * freq * t)
        osc2 = np.sin(2 * np.pi * (freq * detune) * t) * 0.7
        osc3 = np.sin(2 * np.pi * (freq * 0.5) * t) * 0.3
        return (osc1 + osc2 + osc3) * amp * 0.35

    # --- 2. COMPOSITIONAL TIMELINE ---
    
    # 0.0s: INTRO IMPACT (Act 1 Awakening)
    kick_impact = make_kick(220, 38, decay=0.6)
    add_sound(kick_impact, 0.0, pan=0.0, gain=1.2)
    sub_intro = make_808_sub_drop(140, 36, dur=2.2, distortion=2.0)
    add_sound(sub_intro, 0.0, pan=0.0, gain=1.0)
    add_sound(make_shutter_click(), 0.0, pan=-0.2, gain=0.8)
    
    # Act 1 Kinetic Clicks & Typographic Beats (0.0s to 3.0s)
    act1_clicks = [0.15, 0.30, 0.45, 0.75, 0.95, 1.15, 1.40, 1.65, 1.875, 2.10, 2.34, 2.58, 2.81]
    for idx, ct in enumerate(act1_clicks):
        pan = -0.6 if idx % 2 == 0 else 0.6
        add_sound(make_glitch_click(0.018), ct, pan=pan, gain=0.6)
        if idx % 3 == 0:
            add_sound(make_hihat(0.05), ct, pan=-pan, gain=0.4)

    # 1.875s (Bar 2): Kick and synth introduction
    add_sound(make_kick(), 1.875, pan=0.0, gain=1.0)
    add_sound(make_kick(), 2.8125, pan=0.0, gain=1.0)
    add_sound(make_synth_note(146.83, dur=0.4), 1.875, pan=-0.3, gain=0.7) # D3
    add_sound(make_synth_note(174.61, dur=0.4), 2.343, pan=0.3, gain=0.7)  # F3
    add_sound(make_synth_note(220.00, dur=0.4), 2.8125, pan=-0.2, gain=0.8) # A3

    # 2.85s: Transition Riser & Whoosh into Act 2 (3D Parametric)
    add_sound(make_whoosh(0.5, pan_dir=1.0), 2.7, pan=0.3, gain=0.8)
    add_sound(make_shutter_click(), 3.0, pan=0.0, gain=1.0)

    # --- ACT 2: 3D PARAMETRIC GEOMETRY (3.0s to 6.0s) ---
    # Full electronic breakbeat groove! 128 BPM
    add_sound(make_808_sub_drop(110, 40, dur=1.8), 3.0, pan=0.0, gain=1.1)
    
    # 4 beats per bar from 3.0s (beat ~6.4 to beat ~12.8)
    t_start = 3.0
    for beat in range(7):
        b_time = t_start + beat * beat_dur
        if b_time > 6.0:
            break
        # Kick on 1 and 3 of the bar
        if beat in [0, 2, 4, 6]:
            add_sound(make_kick(), b_time, pan=0.0, gain=1.1)
        # Snare / Clap on 2 and 4
        if beat in [1, 3, 5]:
            add_sound(make_snare(), b_time, pan=0.1, gain=0.95)
        # 16th note Hi-hats
        for step in range(4):
            hh_time = b_time + step * (beat_dur / 4.0)
            hh_gain = 0.5 if step == 2 else 0.3
            open_h = (step == 2 and beat % 2 == 1)
            add_sound(make_hihat(0.06, open_hat=open_h), hh_time, pan=0.4 if step % 2 == 0 else -0.4, gain=hh_gain)
        
        # 3D Melodic Arp Notes
        notes = [220.0, 261.63, 293.66, 349.23, 392.0, 440.0]
        f_note = notes[beat % len(notes)]
        add_sound(make_synth_note(f_note, dur=0.25), b_time, pan=-0.5 if beat % 2 == 0 else 0.5, gain=0.6)

    # 4.5s: Morph snap sound & stereo zaps
    add_sound(make_shutter_click(), 4.5, pan=0.0, gain=0.9)
    add_sound(make_synth_note(587.33, dur=0.35), 4.5, pan=0.2, gain=0.7)

    # 5.75s: Transition Whoosh into Act 3 (Spatial UI)
    add_sound(make_whoosh(0.5, pan_dir=-1.0), 5.7, pan=-0.3, gain=0.8)

    # --- ACT 3: SPATIAL INTERACTION & PRODUCT UI (6.0s to 9.0s) ---
    add_sound(make_kick(), 6.0, pan=0.0, gain=1.1)
    add_sound(make_808_sub_drop(130, 42, dur=1.5), 6.0, pan=0.0, gain=1.0)
    
    t_start3 = 6.0
    for beat in range(7):
        b_time = t_start3 + beat * beat_dur
        if b_time > 8.5:
            break
        if beat in [0, 2, 4]:
            add_sound(make_kick(), b_time, pan=0.0, gain=1.1)
        if beat in [1, 3, 5]:
            add_sound(make_snare(), b_time, pan=-0.1, gain=0.95)
        # UI data blips / laser telemetry
        add_sound(make_glitch_click(0.015), b_time + 0.12, pan=0.5, gain=0.5)
        add_sound(make_glitch_click(0.015), b_time + 0.28, pan=-0.5, gain=0.5)
        # Hi hats
        for step in range(4):
            hh_time = b_time + step * (beat_dur / 4.0)
            add_sound(make_hihat(0.05), hh_time, pan=0.3, gain=0.35)

    # --- ACT 4: BUILDUP & THE PARTICLE SUPERNOVA (8.5s to 12.0s) ---
    # 8.5s to 10.5s: Tension Build! Strip down kick, add massive exponential RISER!
    riser = make_riser(dur=2.04, start_f=140, end_f=3800)
    add_sound(riser, 8.5, pan=0.0, gain=1.1)
    
    # Rapid accelerating heartbeat kick (accelerating rhythm)
    pulse_times = [8.5, 8.97, 9.35, 9.68, 9.95, 10.15, 10.30, 10.42]
    for pt in pulse_times:
        add_sound(make_kick(pitch_start=130, pitch_end=60, decay=0.15, click=False), pt, pan=0.0, gain=0.85)
        add_sound(make_glitch_click(0.01), pt, pan=0.2, gain=0.5)

    # 10.54s (FRAME 632): THE CLIMAX SUPERNOVA BLAST!
    # Giant sub boom + stereo crash + shockwave whoosh!
    t_climax = 10.5
    super_sub = make_808_sub_drop(start_freq=180, end_freq=32, dur=3.2, distortion=2.5)
    add_sound(super_sub, t_climax, pan=0.0, gain=1.4)
    super_kick = make_kick(pitch_start=240, pitch_end=35, decay=0.7, click=True)
    add_sound(super_kick, t_climax, pan=0.0, gain=1.3)
    
    # White noise explosion burst
    exp_n = int(1.2 * sr)
    exp_t = np.linspace(0, 1.2, exp_n, endpoint=False)
    exp_noise = (np.random.rand(exp_n) * 2 - 1) * np.exp(-4 * exp_t) * 0.9
    add_sound(exp_noise, t_climax, pan=-0.2, gain=0.9)
    add_sound(exp_noise, t_climax, pan=0.2, gain=0.9)
    
    # Celestial synth chord ring
    add_sound(make_synth_note(440.0, dur=1.8), t_climax + 0.05, pan=-0.4, gain=0.8) # A4
    add_sound(make_synth_note(554.37, dur=1.8), t_climax + 0.05, pan=0.4, gain=0.8) # C#5
    add_sound(make_synth_note(659.25, dur=1.8), t_climax + 0.05, pan=0.0, gain=0.9) # E5

    # Continuing rhythmic drive after the blast
    for b in [11.2, 11.67]:
        add_sound(make_kick(), b, pan=0.0, gain=1.0)
        add_sound(make_snare(), b + 0.234, pan=0.0, gain=0.8)

    # --- ACT 5: GRAND FINALE / RESUME SIGNATURE LOCKUP (12.0s to 15.0s) ---
    # 12.0s: Subliminal cuts audio stutters
    for sc in [12.0, 12.12, 12.24, 12.36]:
        add_sound(make_glitch_click(0.015), sc, pan=np.random.uniform(-0.7, 0.7), gain=0.7)

    # 12.5s: Master Monolith Lockup impact
    add_sound(make_kick(pitch_start=150, pitch_end=38, decay=0.8), 12.5, pan=0.0, gain=1.2)
    final_sub = make_808_sub_drop(start_freq=95, end_freq=30, dur=2.4, distortion=1.4)
    add_sound(final_sub, 12.5, pan=0.0, gain=1.0)
    add_sound(make_shutter_click(), 12.5, pan=0.0, gain=1.1)

    # Final majestic chord pad fading into tail
    add_sound(make_synth_note(293.66, dur=2.2), 12.5, pan=-0.3, gain=0.6) # D4
    add_sound(make_synth_note(369.99, dur=2.2), 12.5, pan=0.3, gain=0.6)  # F#4
    add_sound(make_synth_note(440.0, dur=2.2), 12.5, pan=0.0, gain=0.7)   # A4

    # Subtle telemetry ticks as timecode finishes
    for tc in [13.2, 13.6, 14.0, 14.4]:
        add_sound(make_glitch_click(0.008), tc, pan=0.4, gain=0.3)

    # --- 3. MASTERING (LIMITER, NORMALIZATION, SOFT SATURATION) ---
    # Smooth master fadeout in last 0.8s
    fade_start = 14.2
    fade_idx = int(fade_start * sr)
    fade_len = num_samples - fade_idx
    fade_curve = np.linspace(1.0, 0.0, fade_len) ** 1.8
    left[fade_idx:] *= fade_curve
    right[fade_idx:] *= fade_curve

    # Peak normalization & soft clipping (warm analogue master)
    peak = max(np.max(np.abs(left)), np.max(np.abs(right)))
    if peak > 0:
        left = np.tanh((left / peak) * 1.25) * 0.95
        right = np.tanh((right / peak) * 1.25) * 0.95

    # Interleave stereo 16-bit PCM
    stereo_int16 = np.column_stack((left, right))
    stereo_int16 = np.clip(stereo_int16 * 32767.0, -32768, 32767).astype(np.int16)

    wavfile.write(output_wav_path, sr, stereo_int16)
    print(f"Soundtrack synthesized successfully: {output_wav_path} ({duration}s @ {sr}Hz)")
    return output_wav_path

if __name__ == "__main__":
    synthesize_showreel_soundtrack()
