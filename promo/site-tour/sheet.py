import sys,glob
from PIL import Image
d,step=sys.argv[1],int(sys.argv[2]); fs=sorted(glob.glob(f'frames/{d}/*.jpg'))[::step][:12]
W=480;H=300;cols=3;rows=(len(fs)+cols-1)//cols
s=Image.new('RGB',(W*cols,H*rows),'black')
for i,f in enumerate(fs): s.paste(Image.open(f).resize((W,H)),((i%cols)*W,(i//cols)*H))
s.save(f'qa/sheet-{d}.jpg',quality=85)
