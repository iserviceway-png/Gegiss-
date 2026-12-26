#!/usr/bin/env python3
"""Génère les icônes/écrans de démarrage GEGISS (Android + Windows) à partir du logo officiel intégré à index.html (INTRO_LOGO).
Usage : python3 tools/generate_app_icons.py   (nécessite Pillow). Sortie : mobile/resources/android/res/**, desktop/build/*"""
import re,base64,io,os,sys
from PIL import Image,ImageDraw
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(R,'public_html/index.html'),encoding='utf8').read()
m=re.search(r"const INTRO_LOGO='data:image/webp;base64,([^']+)'",s)
if not m: sys.exit('Logo officiel INTRO_LOGO introuvable dans index.html')
logo=Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA')
WHITE=(255,255,255,255)
def canvas(size,frac,bg=WHITE):
    c=Image.new('RGBA',(size,size),bg);d=int(size*frac);l=logo.resize((d,d),Image.LANCZOS);c.alpha_composite(l,((size-d)//2,(size-d)//2));return c
def save(im,path,mode='RGBA'):
    os.makedirs(os.path.dirname(path),exist_ok=True);im.convert(mode).save(path,optimize=True)
res=os.path.join(R,'mobile/resources/android/res')
for dens,sz,fg in [('mdpi',48,108),('hdpi',72,162),('xhdpi',96,216),('xxhdpi',144,324),('xxxhdpi',192,432)]:
    d=os.path.join(res,'mipmap-'+dens)
    save(canvas(sz,0.92),os.path.join(d,'ic_launcher.png'),'RGB')
    r=canvas(sz,0.80);mask=Image.new('L',(sz,sz),0);ImageDraw.Draw(mask).ellipse((0,0,sz-1,sz-1),fill=255)
    rr=Image.new('RGBA',(sz,sz),(0,0,0,0));rr.paste(r,(0,0),mask);save(rr,os.path.join(d,'ic_launcher_round.png'))
    save(canvas(fg,0.62,(0,0,0,0)),os.path.join(d,'ic_launcher_foreground.png'))   # zone sûre adaptative (66 %)
for name,sz in [('splash.png',2732)]:
    for folder in ['drawable','drawable-port-xxhdpi','drawable-land-xxhdpi']:
        save(canvas(sz,0.34),os.path.join(res,folder,name),'RGB')
save(canvas(512,0.92),os.path.join(R,'mobile/resources/play-store-icon-512.png'),'RGB')
save(canvas(1024,0.92),os.path.join(R,'mobile/resources/icon-1024.png'),'RGB')
b=os.path.join(R,'desktop/build');os.makedirs(b,exist_ok=True)
icon=canvas(512,0.94);save(icon,os.path.join(b,'icon.png'))
icon.save(os.path.join(b,'icon.ico'),format='ICO',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
save(canvas(256,0.9),os.path.join(b,'installerIcon.png'))
print('Icônes générées.')
