#!/usr/bin/env python3
"""Run before each release: gives game.js and its modules a fresh ?v= so browsers never mix old and new files."""
import re, time, pathlib
d = pathlib.Path(__file__).parent; V = time.strftime('%y%m%d%H%M')
h = d / 'index.html'; h.write_text(re.sub(r"var BUILD = '\w+';", "var BUILD = '" + V + "';", re.sub(r'game\.js\?v=\w+', 'game.js?v=' + V, h.read_text())))
(d / 'version.json').write_text('{"v": "' + V + '"}\n')
g = d / 'game.js'; g.write_text(re.sub(r"(from '\./\w+\.js)\?v=\w+'", r"\1?v=" + V + "'", g.read_text()))
print('stamped', V)
