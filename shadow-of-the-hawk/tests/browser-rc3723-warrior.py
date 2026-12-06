"""Compatibility launcher for the current warrior art verification."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).with_name('browser-rc3724-warrior.py')),run_name='__main__')
