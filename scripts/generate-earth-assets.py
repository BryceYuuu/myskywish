"""Build local NASA Blue Marble textures and the matching no-WebGL Earth preview.
Requires Pillow and NumPy. Downloads run only during maintenance, never in the app.
The maps are historical composites, not current weather; no night-city lights are used.
"""
from pathlib import Path
import base64, hashlib, json, math, urllib.request
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/assets'
CACHE=Path('/tmp/inspiration-nasa'); CACHE.mkdir(exist_ok=True)
SOURCES={
 'day.jpg': 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography/july/world.topo.200407.3x5400x2700.jpg',
 'clouds.jpg': 'https://assets.science.nasa.gov/content/dam/science/esd/eo/content-feature/bluemarble/images/cloud_combined_2048.jpg',
}
records=[]
for name,url in SOURCES.items():
 path=CACHE/name
 if not path.exists(): urllib.request.urlretrieve(url,path)
 records.append({'source':url,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size})
day=Image.open(CACHE/'day.jpg').convert('RGB')
clouds=Image.open(CACHE/'clouds.jpg').convert('L')
for width in [2048,4096]:day.resize((width,width//2),Image.Resampling.LANCZOS).save(OUT/f'earth-natural-{width//1024}k.webp',quality=92,method=6)
# Clouds are soft, so quality 70 halves the 2k file with no visible loss.
for width in [1024,2048]:clouds.resize((width,width//2),Image.Resampling.LANCZOS).save(OUT/f'earth-clouds-{width//1024}k.webp',quality=70,method=6)
# Perspective projection matches the R3F camera: 22N/105E, distance 6.1, FOV 40deg.
S=900;R=1.8;distance=6.1
lat,lng=np.radians([22,105]);zaxis=np.array([np.cos(lat)*np.cos(lng),np.sin(lat),-np.cos(lat)*np.sin(lng)])
right=np.cross([0,1,0],zaxis);right/=np.linalg.norm(right);up=np.cross(zaxis,right)
y,x=np.mgrid[:S,:S];scale=S/(2*np.tan(np.radians(20)))
ray=-zaxis+((x-S/2)/scale)[...,None]*right+((S/2-y)/scale)[...,None]*up
ray/=np.linalg.norm(ray,axis=-1)[...,None]
origin=zaxis*distance;b=np.sum(ray*origin,axis=-1);disc=b*b-distance*distance+R*R;inside=disc>=0
t=-b-np.sqrt(np.maximum(disc,0));position=origin+ray*t[...,None];normal=position/R
view=origin-position;view/=np.linalg.norm(view,axis=-1)[...,None]
u=(np.arctan2(-normal[...,2],normal[...,0])+np.pi)/(2*np.pi);v=(np.pi/2-np.arcsin(np.clip(normal[...,1],-1,1)))/np.pi

def sample(image,du=0):
 data=np.asarray(image,dtype=float)/255;h,w=data.shape[:2]
 xx=((u+du)%1)*(w-1);yy=np.clip(v,0,1)*(h-1);x0=np.floor(xx).astype(int);y0=np.floor(yy).astype(int)
 x1=(x0+1)%w;y1=np.minimum(y0+1,h-1);fx=xx-x0;fy=yy-y0
 if data.ndim==3:fx=fx[...,None];fy=fy[...,None]
 return data[y0,x0]*(1-fx)*(1-fy)+data[y0,x1]*fx*(1-fy)+data[y1,x0]*(1-fx)*fy+data[y1,x1]*fx*fy

def smoothstep(a,b,value):
 p=np.clip((value-a)/(b-a),0,1);return p*p*(3-2*p)
def to_linear(rgb):return np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
def to_srgb(rgb):return np.where(rgb<=.0031308,rgb*12.92,1.055*np.maximum(rgb,0)**(1/2.4)-.055)
base=to_linear(sample(day));ocean=1-sample(Image.open(OUT/'earth-land-mask.png').convert('L'))
base=base*(1-ocean[...,None])+np.maximum(base,[.006,.025,.073])*ocean[...,None]
slat,slng=np.radians([38,68]);sun=np.array([np.cos(slat)*np.cos(slng),np.sin(slat),-np.cos(slat)*np.sin(slng)])
solar=np.sum(normal*sun,axis=-1);daylight=smoothstep(-.14,.18,solar)
shadow=sample(clouds,.002);cloud=sample(clouds)
illumination=.045+daylight*(.27+.88*np.maximum(solar,0))
color=base*(illumination*1.26*(1-shadow*.18))[...,None]
halfway=sun+view;halfway/=np.linalg.norm(halfway,axis=-1)[...,None]
glint=np.maximum(np.sum(normal*halfway,axis=-1),0)**72
color+=np.array([.56,.70,.82])*(glint*ocean*.23*daylight*(1-shadow))[...,None]
rim=(1-np.clip(np.sum(normal*view,axis=-1),0,1))**3.8
color+=np.array([.035,.14,.30])*(rim*daylight*.34)[...,None]
cloud_color=np.array([.88,.93,1])*(.08+daylight*(.36+.62*np.maximum(solar,0)))[...,None]
alpha=cloud**1.12*.68
# Match the transparent WebGL cloud shell, which blends after output conversion.
color=to_srgb(color)*(1-alpha[...,None])+to_srgb(cloud_color)*alpha[...,None]
edge=(1-np.clip(np.sum(normal*view,axis=-1),0,1))**4.6
color+=np.array([.16,.39,.69])*(edge*(.09+smoothstep(-.22,.65,solar)*.38))[...,None]
rgba=np.zeros((S,S,4),dtype=np.uint8);rgba[...,:3]=np.clip(color*255,0,255).astype(np.uint8);rgba[...,3]=inside.astype(np.uint8)*255;rgba[~inside,:3]=0
Image.fromarray(rgba).save(OUT/'earth-preview.webp',quality=95,method=6)
# The home page's loading picture is now a capture of the live globe: scripts/capture-earth-first-frame.mjs
manifest={'retrieved':'2026-10-10','credit':'NASA/Goddard Space Flight Center; Reto Stöckli (land surface/clouds), Robert Simmon (compositing); Blue Marble Next Generation July 2004 and Blue Marble 2002 cloud composite.','license':'NASA Images and Media Usage Guidelines: NASA material generally not subject to US copyright; factual web/graphical simulation use with attribution, no NASA endorsement implied. No NASA logos or identifiable persons.','licenseUrl':'https://www.nasa.gov/nasa-brand-center/images-and-media/','pages':['https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/','https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/'],'sources':records,'processing':'Resized and WebP compressed without desaturating land. Natural Earth land mask controls a minimum blue ocean reflectance. Local independent cloud opacity map; composed daylight and glint in shader. Historical composite, not current weather. No geographic nightlights.','implementationReferences':[{'url':'https://github.com/vasturiano/react-globe.gl/tree/master/example/day-night-cycle','license':'MIT','use':'Reference for separate illumination/texture uniforms; shader implementation authored for this scene.'},{'url':'https://github.com/vasturiano/react-globe.gl/tree/master/example/clouds','license':'MIT','use':'Reference for independent transparent cloud sphere; no code/asset copied from this repository.'}]}
(OUT/'earth-natural-sources.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
for name in ['earth-natural-2k.webp','earth-natural-4k.webp','earth-clouds-1k.webp','earth-clouds-2k.webp','earth-preview.webp']:print(name,(OUT/name).stat().st_size)
