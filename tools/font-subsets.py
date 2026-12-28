"""Rebuild catalog font assets, only needed if replacing the typefaces.
Usage: python tools/font-subsets.py path/to/LiberationSans-Regular.ttf path/to/GentiumPlus-Regular.ttf path/to/LICENSE_LIBERATION path/to/OFL.txt
"""
from pathlib import Path
import base64, zlib, sys, json
from reportlab.pdfbase.ttfonts import TTFont

def subset(path):
    face = TTFont('catalog', path).face
    chars = ' ' + ''.join(chr(i) for i in range(33,127)) + 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяÄÖÜÕŠŽäöüõšž€·×–—≈«»„“”’‘…№°±éÉáèóÁôñćßąčęėįųūāēģīķļņŗ'
    codes=list(dict.fromkeys([ord(c) for c in chars]+list(range(160,384))+list(range(1024,1152))+list(range(8208,8256))+[0x20bd,0x2264,0x2265,0x2192,0x2212,0x2122]))
    codes=[c for c in codes if c in face.charToGlyph and c!=32]
    parts=[]
    for start in range(0,len(codes),222):
        group=[0]*32+[32]+codes[start:start+222]
        ttf=face.makeSubset(group)
        parts.append(dict(name=face.name.decode(),codes=group,
            widths=[round(face.charWidths.get(c,face.defaultWidth),3) for c in group],
            box=[round(q) for q in face.bbox],ascent=round(face.ascent),descent=round(face.descent),
            cap=round(face.capHeight),data=base64.b64encode(zlib.compress(ttf,9)).decode(),length=len(ttf)))
    return parts
fonts=[subset(p) for p in sys.argv[1:3]]
for f in fonts:
    print(f[0]['name'],len(f),[hex(ord(c)) for c in '×№≈€ÕÄЙ' if not any(ord(c) in part['codes'] for part in f)])
licenses='\n\n'.join(Path(p).read_text(encoding='utf-8-sig') for p in sys.argv[3:5])
Path('admin/catalogue-fonts.js').write_text('/*\n'+licenses+'\n*/\nexport const faces='+json.dumps(fonts,separators=(',',':'))+'\n',encoding='utf-8')
