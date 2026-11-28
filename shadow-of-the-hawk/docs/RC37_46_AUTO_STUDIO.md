# RC37.46 — Auto Studio

- Removed the pre-intro start-sound gate and gesture listeners. The studio ident starts automatically on entering MainMenu and cannot be skipped. No user input is required until the static game title.
- Original WAV and 45% reveal timing preserved: 180 ms fade-in, one-second hold, 280 ms fade-out, 250 ms title fade after the track ends. When audible autoplay succeeds the visuals follow actual media time.
- On autoplay denial, audio failure, or 1.2 s playback stall, continue the visual ident automatically on a monotonic clock from the current media position without displaying a prompt. Audible autoplay is subject to the browser's policy; no attempt to bypass it. No audio processing.
- Main title waits for input, first second of main animation cannot be skipped; no replay on returning to menu. Combat, camera and other systems unchanged. RC38–RC40 remain cancelled.
- Verification: 1434 regression checks passed, 0 failed, 6 historical skips, 0 runner errors. Static check passed. All three builds reproduced byte-for-byte with frozen inputs unchanged. Balanced Chromium full flow passed both with audible autoplay permitted and with simulated autoplay rejection. No real restrictive-policy or manual audiovisual check for this release; Horde and Tactical not browser-tested.
