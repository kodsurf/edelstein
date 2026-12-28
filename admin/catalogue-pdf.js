/* Pure browser/Node PDF 1.7 writer. Coordinates exposed to the layout are
   points measured from the top left. Embedded fonts are split into 8-bit
   subsets with explicit widths and Unicode maps for selection and search. */
import {faces} from './catalogue-fonts.js'
const utf=new TextEncoder()
const bytes=x=>typeof x==='string'?utf.encode(x):x
const bin=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
function join(parts){
 const arrays=parts.map(bytes)
 const result=new Uint8Array(arrays.reduce((n,a)=>n+a.byteLength,0))
 let start=0
 for(const a of arrays){result.set(a,start);start+=a.length}
 return result
}
const h=(n,len=2)=>n.toString(16).padStart(len,'0')
const n=v=>Number(v.toFixed(3))
const rgb=c=>c.match(/../g).map(x=>n(parseInt(x,16)/255)).join(' ')
const chars=faces.map(face=>new Map(face.flatMap(({codes,widths},i)=>codes.map((cp,j)=>[String.fromCodePoint(cp),{i,j,w:widths[j]}]))))
function glyph(c,face){
 const g=chars[face].get(c)
 if(!g)throw Error('Шрифт не поддерживает символ «'+c+'». Замените его в тексте или выберите краткую карточку.')
 return g
}
export const width=(text,size,face=0,space=0)=>[...text].reduce((a,c)=>a+glyph(c,face).w*size/1000+space,0)
function cmap(codes){
 const text=['/CIDInit /ProcSet findresource begin','12 dict begin','begincmap','/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def','/CMapName /Edelstein def','/CMapType 2 def','1 begincodespacerange','<00> <FF>','endcodespacerange']
 for(let i=0;i<codes.length;i+=100){
  const part=codes.slice(i,i+100)
  text.push(part.length+' beginbfchar',...part.map((c,j)=>'<'+h(i+j)+'> <'+h(c,4)+'>'),'endbfchar')
 }
 return [...text,'endcmap','CMapName currentdict /CMap defineresource pop','end','end'].join('\n')
}
export function produce(pages,photos,lang){
 const objects=[null,null],add=x=>{objects.push(x);return objects.length+' 0 R'}
 const stream=(attrs,data)=>add(join(['<< '+attrs+' /Length '+bytes(data).length+' >>\nstream\n',data,'\nendstream']))
 const fonts=new Map(),images=new Map()
 function fontKey(face,i){
  const key='F'+face+'_'+i
  if(fonts.has(key))return key
  const f=faces[face][i],name='EDL'+String.fromCharCode(65+face,65+i,65)+'+'+f.name
  const file=stream('/Filter /FlateDecode /Length1 '+f.length,bin(f.data))
  const desc=add(`<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${f.box.join(' ')}] /ItalicAngle 0 /Ascent ${f.ascent} /Descent ${f.descent} /CapHeight ${f.cap} /StemV 85 /FontFile2 ${file} >>`)
  const map=stream('',cmap(f.codes))
  fonts.set(key,add(`<< /Type /Font /Subtype /TrueType /BaseFont /${name} /FirstChar 0 /LastChar ${f.codes.length-1} /Widths [${f.widths.join(' ')}] /FontDescriptor ${desc} /ToUnicode ${map} >>`))
  return key
 }
 const pageIds=[]
 for(const page of pages){
  const ops=[],links=[],xobjects=[],used=new Set()
  for(const b of page){
   const {x,y,w,h:height}=b
   const rect=height==null?'':[x,842-y-height,w,height].map(n).join(' ')
   switch(b.kind){
    case 'fill':ops.push(rgb(b.color)+' rg '+rect+' re f');break
    case 'path':ops.push(rgb(b.color)+' RG '+b.stroke+' w '+b.points.map(([a,b],i)=>n(a)+' '+n(842-b)+(i?' l':' m')).join(' ')+' S');break
    case 'image':{
     const source=photos.get(b.path)
     if(!source)throw Error('Нет фотографии '+b.path)
     if(!images.has(b.path)){
      const {width,height,data}=source
      images.set(b.path,stream(`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,data))
     }
     const key='I'+xobjects.length
     xobjects.push('/'+key+' '+images.get(b.path))
     const ratio=Math.max(w/source.width,height/source.height)
     const iw=ratio*source.width,ih=ratio*source.height
     ops.push(`q ${rect} re W n ${n(iw)} 0 0 ${n(ih)} ${n(x+(w-iw)/2)} ${n(842-y-(height+ih)/2)} cm /${key} Do Q`)
     break
    }
    case 'text':{
     const chunks=[]
     for(const c of b.value){
      const {i,j}=glyph(c,b.face)
      const key=fontKey(b.face,i)
      used.add(key)
      if(chunks.at(-1)?.key!==key)chunks.push({key,hex:''})
      chunks.at(-1).hex+=h(j)
     }
     ops.push(`BT ${rgb(b.color)} rg ${b.space} Tc 1 0 0 1 ${n(x)} ${n(842-y)} Tm `+chunks.map(c=>'/'+c.key+' '+b.size+' Tf <'+c.hex+'> Tj').join(' ')+' ET')
     break
    }
    case 'link':{
     if(!/^(https:\/\/|mailto:|tel:)/.test(b.url))throw Error('Некорректная ссылка')
     const uri=Array.from(utf.encode(b.url),c=>h(c)).join('')
     links.push(add(`<< /Type /Annot /Subtype /Link /Rect [${[x,842-y-height,x+w,842-y].map(n).join(' ')}] /Border [0 0 0] /A << /S /URI /URI <${uri}> >> >>`))
    }
   }
  }
  const contents=stream('',ops.join('\n'))
  const resources=[...used].map(k=>'/'+k+' '+fonts.get(k)).join(' ')
  pageIds.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << ${resources} >> /XObject << ${xobjects.join(' ')} >> >> /Contents ${contents} /Annots [${links.join(' ')}] >>`))
 }
 objects[0]='<< /Type /Catalog /Pages 2 0 R /Lang ('+lang+') >>'
 objects[1]=`<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.join(' ')}] >>`
 const chunks=[utf.encode('%PDF-1.7\n%âãÏÓ\n')],xref=['0000000000 65535 f ']
 let offset=chunks[0].length
 objects.forEach((o,i)=>{
  const body=join([i+1+' 0 obj\n',o,'\nendobj\n'])
  xref.push(String(offset).padStart(10,'0')+' 00000 n ')
  chunks.push(body);offset+=body.length
 })
 chunks.push(`xref\n0 ${xref.length}\n${xref.join('\n')}\ntrailer\n<< /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`)
 return join(chunks)
}
