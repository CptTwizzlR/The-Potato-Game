from PIL import Image,ImageFilter
import numpy as np
from pathlib import Path
p=Path(__file__).parent/'textures';p.mkdir(exist_ok=True)
N=256
rng=np.random.default_rng(413)
u,v=np.meshgrid(np.linspace(0,1,N,endpoint=False),np.linspace(0,1,N,endpoint=False))
def tex(name,hex,kind):
 c=np.array([int(hex[i:i+2],16) for i in [0,2,4]],dtype=float)
 coarse=np.asarray(Image.fromarray(rng.integers(30,225,(16,16),dtype=np.uint8)).resize((N,N),Image.Resampling.BICUBIC))/255-.5
 fine=rng.normal(0,1,(N,N))
 if kind=='wood':
  # Långa, icke-periodiska fibrer och spridda oregelbundna kvistar.
  stretched=np.asarray(Image.fromarray(rng.integers(30,225,(7,78),dtype=np.uint8)).resize((N,N),Image.Resampling.BICUBIC))/255-.5
  warp=.026*np.sin(v*2*np.pi)+.009*np.sin(v*5.7*np.pi)
  grain=np.sin((u+warp)*2*np.pi*11+.5*np.sin(u*19))+0.55*np.sin((u+warp)*2*np.pi*28+.6*np.cos(u*29))
  r=np.sqrt(((u-.31)*3.1)**2+((v-.62)*1.3)**2)
  knot=np.cos(r*91)*np.exp(-r*17)
  f=.016*grain+.075*stretched+.033*coarse+.065*knot+.005*fine
 elif kind=='cloth':
  f=.014*np.sin(u*2*np.pi*45)+.014*np.sin(v*2*np.pi*47)+coarse*.031+fine*.007
 elif kind=='slate':
  f=.065*coarse+.008*fine+.004*np.sin((u+v*.54)*2*np.pi*31)
 elif kind=='paint':
  f=.025*coarse+.005*fine+.005*np.sin((v*46+.07*np.sin(u*6))*2*np.pi)
 elif kind=='stone':
  f=.16*coarse+.02*fine
 else:f=.013*coarse+.003*fine
 arr=np.clip(c[None,None,:]*(1+f[:,:,None]),0,255).astype('uint8');Image.fromarray(arr).save(p/(name+'.jpg'),quality=92,optimize=True,subsampling=0)
mat={
 'clapboard':('72909d','paint'),'clapboard2':('7895a0','paint'),'clapboard3':('688692','paint'),'clapboard4':('8199a2','paint'),
 'garage':('7e8e91','paint'),'garage2':('829699','paint'),'cream':('f0dfc1','paint'),'creamshade':('d9c9ad','paint'),
 'darkwood':('684a32','wood'),'wood':('b68454','wood'),'wood2':('bd915f','wood'),'wood3':('9f7349','wood'),'goldwood':('c79765','wood'),
 'slate1':('4b565f','slate'),'slate2':('56626a','slate'),'slate3':('606b72','slate'),'slate4':('4e5e68','slate'),
 'foundation1':('9b9485','stone'),'foundation2':('aaa292','stone'),'foundation3':('8c867b','stone'),
 'brick1':('a37055','stone'),'brick2':('b17c5c','stone'),'brick3':('93644e','stone'),
 'door':('446b60','paint'),'door2':('3b5f55','paint'),'shutter':('57786b','paint'),'shutter2':('4c6c5e','paint'),
 'plaster':('e8dfcb','plain'),'accentwall':('c8d6cc','paint'),'garagewall':('c3c0ac','plain'),
 'floor1':('c29a6c','wood'),'floor2':('b98e62','wood'),'floor3':('cda67b','wood'),'floor4':('b4875f','wood'),
 'sofa':('557a90','cloth'),'sofalight':('6b8da0','cloth'),'pillow':('d4ba91','cloth'),'throw':('a6b0a0','cloth'),
 'rug':('9caeb2','cloth'),'rugborder':('e4d5b9','cloth'),'duvet':('728e9e','cloth'),'linen':('eee7d7','cloth'),
 'counter':('8d8980','stone'),'cabinet':('e5dfce','paint'),'cabinetshade':('c3c1b2','paint'),
 'tile1':('c8d6cc','plain'),'tile2':('e8e4d3','plain'),'tile3':('b8bdba','plain'),
 'terracotta':('b56f4c','stone'),'soil':('665442','stone'),'green1':('67864e','plain'),'green2':('829853','plain'),'green3':('517442','plain'),
 'petal1':('bb9ec7','plain'),'petal2':('d5b1c0','plain'),'petal3':('e9d9b2','plain'),
}
for name,(c,k) in mat.items():tex(name,c,k)
