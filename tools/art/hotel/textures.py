# Materialfamiljen återanvänds från det godkända Home 3.
from pathlib import Path
import runpy, shutil
from PIL import Image,ImageOps
p=Path(__file__).parent
ref=p.parent/'home3'
runpy.run_path(str(ref/'textures.py'),run_name='__main__')
out=p/'textures';out.mkdir(exist_ok=True)
for name in ['wood','wood2','wood3','darkwood','goldwood','linen','rug','rugborder','throw','plaster','cabinet','cabinetshade','counter','foundation2','tile1','terracotta','green1','green2','green3']:
    shutil.copyfile(ref/'textures'/(name+'.jpg'),out/(name+'.jpg'))
# Neutral väv som kan få olika färg i de olika hotellrummen.
im=ImageOps.grayscale(Image.open(ref/'textures'/'linen.jpg'))
im=ImageOps.autocontrast(im,cutoff=1).point(lambda v: int(218+v*.13))
im.convert('RGB').save(out/'HotelTint.jpg',quality=94)
