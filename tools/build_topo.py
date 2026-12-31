"""Draws img/topo.svg, the contour-map pattern behind the lessons trail. It repeats without a seam.

    pip install contourpy numpy && python3 tools/build_topo.py
"""
import os
import numpy as np
from contourpy import contour_generator

SIZE, GRID = 900, 180
rng = np.random.default_rng(11)
t = np.linspace(0, 2 * np.pi, GRID + 1)
X, Y = np.meshgrid(t, t)
wave = lambda a, b, amp, p: amp * np.sin(a * X + b * Y + p)
z = np.zeros_like(X)
for a in range(-4, 5):                       # whole waves only: that is what makes the edges meet
    for b in range(0, 5):
        r = np.hypot(a, b)
        if 0 < r <= 4.3:
            z += wave(a, b, rng.normal() / r ** 1.5, rng.uniform(0, 2 * np.pi))
z = (z - z.min()) / (z.max() - z.min())
s = np.linspace(0, SIZE, GRID + 1)
gen = contour_generator(s, s, z)


def path(line):
    closed = np.allclose(line[0], line[-1])
    pts = line[:-1:3] if closed else np.vstack([line[:-1:3], line[-1:]])
    if len(pts) < 5:
        return ''
    n = len(pts)
    at = lambda i: pts[i % n] if closed else pts[min(max(i, 0), n - 1)]
    d = 'M%.0f %.0f' % tuple(pts[0])
    for i in range(n if closed else n - 1):   # a smooth curve through the points
        p0, p1, p2, p3 = at(i - 1), at(i), at(i + 1), at(i + 2)
        d += 'C%.1f %.1f %.1f %.1f %.1f %.1f' % (*(p1 + (p2 - p0) / 6), *(p2 - (p3 - p1) / 6), *p2)
    return d + ('Z' if closed else '')


thin, bold = '', ''
for i, level in enumerate(np.linspace(.04, .96, 21)):
    d = ''.join(path(l) for l in gen.lines(level))
    if i % 5 == 2: bold += d                  # every fifth line is heavier, as on a map
    else: thin += d
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 {SIZE} {SIZE}" fill="none" stroke="#000">'
       f'<path stroke-width="1.1" stroke-opacity=".62" d="{thin}"/><path stroke-width="1.9" d="{bold}"/></svg>')
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'img', 'topo.svg')
open(out, 'w').write(svg)
print(len(svg) // 1024, 'KB')
