import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
const read=path=>readFile(path,'utf8')
const image=async path=>(await readFile('src/'+path)).toString('base64')
const [bundle,base,quiz,solo,camera,trick,school,power,art,barlow,dm,...licenses]=await Promise.all([
 build({entryPoints:['src/app.js'],write:false,format:'iife',bundle:true,minify:true,legalComments:'inline',target:['safari16','chrome110']}),
 read('src/style.css'),read('src/quiz.css'),read('src/solo.css'),read('src/camera.css'),read('src/trick.css'),read('src/school.css'),read('src/power.css'),
 image('cover.jpg'),image('barlow-condensed-800-italic.woff2'),image('dm-sans.woff2'),
 read('node_modules/three/LICENSE'),read('src/OFL-Barlow-Condensed.txt'),read('src/OFL-DM-Sans.txt')
])
const style=base.replace('BARLOW_FONT',barlow).replace('DM_FONT',dm).replace('COVER_IMAGE',art)
const code=bundle.outputFiles[0].text
if(/supabase|WebSocket|XMLHttpRequest|friminutt-gp-vert/i.test(code))throw Error('Uventet nettverkskode i spillet')
await writeFile('index.html',`<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#0a1222">
<meta name="description" content="Kjør skolecupen mot elleve robotførere på fire baner i 3D.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230b1424'/%3E%3Cpath stroke='%23ff802a' stroke-width='4' d='M6 25L12 7 M13 25L19 7 M20 25L26 7'/%3E%3C/svg%3E">
<title>Friminutt GP · Enspiller</title>
<style>${style}\n${quiz}\n${solo}\n${camera}\n${trick}\n${school}\n${power}</style>
</head>
<body>
<main id="app"></main>
<noscript>Slå på JavaScript for å spille Friminutt GP.</noscript>
<script>${code}</script>
<!--${licenses.join('\n').replaceAll('--','—')}-->
</body>
</html>\n`)
