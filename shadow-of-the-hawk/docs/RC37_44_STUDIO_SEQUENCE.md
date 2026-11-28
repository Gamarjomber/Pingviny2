# RC37.44 — Studio Sequence

- Restored the exact original 3.221043-second studio WAV. No audio trimming or processing.
- Automatic unskippable studio sequence: black until 1.57 s (measured second audible onset); logo fades in over 180 ms, holds at full opacity for 1 s, fades to black over 280 ms. After the track ends, the main title fades in over 250 ms.
- Original 960×540 studio image and main title retained. Title waits indefinitely for fresh keyboard/mouse input. Main animation starts only on input and cannot be skipped during its first second. No repeat on returning to menu.
- Browsers may forbid automatic audible playback: the studio visuals still play without skipping; input during the studio can unlock sound if permitted. The audible autoplay test explicitly permits autoplay in Chromium; actual device audio policy and manual audiovisual quality are not verified.
- Combat, camera, and balance unchanged. RC38–RC40 remain cancelled.
- Verification: 1434 passed, 0 failed, 6 historical skips, 0 errors across three simulation profiles. Static analysis passed. Balanced Chromium intro flow passed with autoplay permitted. Other profiles not browser-tested. File URL was blocked in the test environment, so the successful browser check used the same standalone HTML via set_content.
