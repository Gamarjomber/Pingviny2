#!/usr/bin/env python3
"""Build a single Windows x64 EXE from a standalone Phaser release. No npm downloads."""
import argparse, gzip, hashlib, os, pathlib, re, shutil, subprocess, tempfile
p=argparse.ArgumentParser();p.add_argument('html',type=pathlib.Path);p.add_argument('--release',required=True);p.add_argument('--output',type=pathlib.Path);a=p.parse_args()
if not re.fullmatch(r'RC[0-9]+(?:\.[0-9]+)*',a.release):p.error('release must look like RC37.54')
output=(a.output or pathlib.Path(f'Shadow-of-the-Hawk-{a.release}-Windows-x64.exe')).resolve();output.parent.mkdir(parents=True,exist_ok=True)
raw=a.html.read_bytes();payload=gzip.compress(raw,compresslevel=6,mtime=0)
with tempfile.TemporaryDirectory() as tmp:
 d=pathlib.Path(tmp);shutil.copyfile(pathlib.Path(__file__).with_name('main.go'),d/'main.go');(d/'game.html.gz').write_bytes(payload)
 env=dict(os.environ,GOOS='windows',GOARCH='amd64',CGO_ENABLED='0',GOTOOLCHAIN='local')
 subprocess.run(['go','build','-trimpath',f'-ldflags=-H windowsgui -s -w -X main.release={a.release}','-o',str(output),'main.go'],cwd=d,env=env,check=True)
assert payload in output.read_bytes(), 'Missing embedded game payload'
print(output,hashlib.sha256(output.read_bytes()).hexdigest())
