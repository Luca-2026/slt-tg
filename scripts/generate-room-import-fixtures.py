"""Synthetic architectural fixtures; no customer plans. Native dwgwrite required."""
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from PIL import Image,ImageDraw
import subprocess,os
OUT=Path('tests/fixtures/room-import');OUT.mkdir(parents=True,exist_ok=True)
polygons=[[(50,50),(350,50),(350,250),(200,250),(200,400),(50,400)],[(420,50),(670,50),(670,350),(420,350)]]
c=canvas.Canvas(str(OUT/'vector-multi-room.pdf'),pagesize=(720,460))
for page in range(2):
 c.setLineWidth(3)
 for points in polygons if page==0 else [polygons[0]]:
  p=c.beginPath();p.moveTo(*points[0])
  for point in points[1:]:p.lineTo(*point)
  p.close();c.drawPath(p,stroke=1,fill=0)
 c.showPage()
c.save()
im=Image.new('RGB',(720,460),'white');d=ImageDraw.Draw(im)
for points in polygons:d.line(points+[points[0]],fill='black',width=5)
# Intentional small scan noise, with no embedded vectors in the PDF.
for i in range(150):d.point((10+(i*37)%700,10+(i*13)%440),fill=(160,160,160))
c=canvas.Canvas(str(OUT/'scan-multi-room.pdf'),pagesize=(720,460));c.drawImage(ImageReader(im),0,0,width=720,height=460);c.showPage();c.save()
(OUT/'broken.pdf').write_bytes(b'%PDF-1.7\nnot a document')
(OUT/'broken.dwg').write_bytes(b'AC1015'+b'\0'*128)
# Generate genuine DWG, not a renamed DXF. Millimetre units; two closed room polylines.
def pair(code,value):return f'{code}\n{value}\n'
s=pair(0,'SECTION')+pair(2,'HEADER')+pair(9,'$ACADVER')+pair(1,'AC1015')+pair(9,'$INSUNITS')+pair(70,4)+pair(0,'ENDSEC')+pair(0,'SECTION')+pair(2,'ENTITIES')
for points in [[(0,0),(8000,0),(8000,4000),(4000,4000),(4000,8000),(0,8000)],[(10000,0),(16000,0),(16000,6000),(10000,6000)]]:
 s+=pair(0,'LWPOLYLINE')+pair(100,'AcDbEntity')+pair(8,'ROOMS')+pair(100,'AcDbPolyline')+pair(90,len(points))+pair(70,1)
 for x,y in points:s+=pair(10,x)+pair(20,y)
s+=pair(0,'ENDSEC')+pair(0,'EOF')
(OUT/'multi-room-source.dxf').write_text(s)
binary=os.environ.get('DWGWRITE_BINARY','dwgwrite')
subprocess.run([binary,'-y','--as','r2000','-o',str(OUT/'multi-room-r2000.dwg'),str(OUT/'multi-room-source.dxf')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
assert (OUT/'multi-room-r2000.dwg').read_bytes()[:6]==b'AC1015'
print('Synthetic vector PDF (2 pages), scan PDF, genuine R2000 DWG and corrupt files generated')
