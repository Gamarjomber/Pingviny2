"""Rebuild the 1.4-second transition from the untouched source GIF.
Requires Pillow and ffmpeg with libvpx-vp9. First/last PNGs remain unchanged.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from PIL import Image
root = Path(__file__).resolve().parents[1]
assets = root / 'assets' / 'intro'
with TemporaryDirectory() as tmp, Image.open(assets / 'original.gif') as im:
    assert im.n_frames == 45
    for i in range(10,45):
        im.seek(i)
        im.convert('RGB').save(Path(tmp) / f'{i-10:03}.png')
    run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','25','-i',str(Path(tmp)/'%03d.png'),'-an','-c:v','libvpx-vp9','-pix_fmt','yuv420p','-crf','19','-b:v','0','-deadline','good','-cpu-used','4','-g','25',str(assets/'intro.webm')],check=True)
