# Shadow of the Hawk — Windows desktop target

Release policy: one Windows x64 GUI executable, built from the current Balanced Phaser game. HTML remains a development intermediate, not a required player-facing file. No Node.js, Electron download or separate HTML needed by players. Microsoft Edge WebView2 Evergreen Runtime x64 must be installed (normally present on Windows 11 and many Windows 10 machines).

The EXE embeds the complete gzip-compressed game and serves it only on local loopback `127.0.0.1:38457`. The native window hosts WebView2; it does not launch an external browser. F11 toggles fullscreen. A second copy will report the occupied local port. Game data and WebView2 profile reside under `%LOCALAPPDATA%\VUPLINE STUDIO\Shadow of the Hawk`; startup diagnostics: `desktop.log`. Keep the same local origin/profile for future releases to retain application storage; existing browser/Electron saves are not migrated automatically.

## Developer build
Requires Python 3 and Go 1.23 or later on the build machine only. No external Go packages. Run existing Phaser `node build.cjs dist` in the game source tree, then:

```
python desktop/build-desktop.py dist/Shadow-alpha-0.01-RC37.55-procedural-forest-balanced.html --release RC37.55 --output release/Shadow-of-the-Hawk-RC37.55-Windows-x64.exe
```

The host prefers an SDK WebView2Loader.dll placed beside the EXE if present. Otherwise it locates the installed x64 Evergreen Runtime and uses its documented internal environment factory (Microsoft warns this entry point could change in the future). For a production signed release, adopt the official SDK loader and packaging/signing flow. No native Windows runtime testing was available for RC37.54; cross-compilation and embedded payload checks are not a Windows playtest. Unsigned builds may show SmartScreen. See https://learn.microsoft.com/microsoft-edge/webview2/reference/win32/webview2-idl and https://developer.microsoft.com/microsoft-edge/webview2/.
