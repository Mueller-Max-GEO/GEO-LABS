#!/usr/bin/env python3
"""Baut aus quelltext/src eine einzige, offline lauffähige HTML-Datei (../index.html).

Voraussetzung (einmalig):  npm install        (lädt three.js r170 und esbuild)
Bauen:                     python3 build.py

Die Skripte in src/ werden in alphabetischer Reihenfolge (a_ … h_) aneinandergehängt und zusammen
mit three.js von esbuild zu einem einzigen Skript gebündelt. Bilder und Texturen entstehen beim Start im Browser.
"""
import json, subprocess, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
parts = sorted(SRC.glob('[a-z]_*.js'))
# Rechenkern noch einmal als eigener Text: läuft im Browser in einem Worker (Hintergrund)
wsrc = ROOT / '.worker.js'
wsrc.write_text('\n'.join((SRC / f).read_text(encoding='utf8') for f in ('a_sim.js', 'b_rec.js')) + '\nworkerMain();\n', encoding='utf8')
wjs = subprocess.run(['npx', '--no-install', 'esbuild', str(wsrc), '--minify', '--format=iife', '--target=es2020', '--log-level=warning'], cwd=ROOT, check=True, capture_output=True, text=True).stdout
wsrc.unlink()
entry = ROOT / '.entry.js'
entry.write_text(
    "import * as THREE from 'three';\n"
    "import {OrbitControls} from 'three/addons/controls/OrbitControls.js';\n"
    "import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';\n"
    + 'const WORKER_SRC=' + json.dumps(wjs) + ';\n'
    + '\n'.join(p.read_text(encoding='utf8') for p in parts), encoding='utf8')
minify = '--dev' not in sys.argv
cmd = ['npx', '--no-install', 'esbuild', str(entry), '--bundle', '--format=iife', '--target=es2020', '--legal-comments=none', '--log-level=warning']
if minify: cmd.append('--minify')
r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr)
js = r.stdout
entry.unlink()
js = js.replace('</script', '<\\/script')
html = ('<!doctype html>\n<html lang="de">\n<head>\n' + (SRC / 'head.html').read_text(encoding='utf8')
        + '<style>\n' + (SRC / 'style.css').read_text(encoding='utf8') + '</style>\n</head>\n<body>\n'
        + (SRC / 'body.html').read_text(encoding='utf8')
        + '<script>\n' + js + '</script>\n</body>\n</html>\n')
out = ROOT.parent / 'index.html'
out.write_text(html, encoding='utf8')
print(f'{out}  {len(html)/1024:.0f} KB  ({len(parts)} Skripte)')
