import {getPages,loadPage,scholarUrl,getScholarSnapshot} from './layouts.js';

export async function downloadWord(){
  const [d,pages,snapshot]=await Promise.all([
    import('https://cdn.jsdelivr.net/npm/docx@9.5.1/+esm'),getPages(),getScholarSnapshot()
  ]);
  const groups=await Promise.all(pages.map(loadPage));
  const navy='15343A',teal='215955';
  const paragraph=(text,options={})=>new d.Paragraph({text,...options});
  const heading=(text,level)=>paragraph(text,{heading:level,keepNext:true});
  const span=part=>{
    const run=new d.TextRun({text:part.text,bold:part.bold,italics:part.italics,
      highlight:part.highlight?'yellow':undefined,color:part.link?teal:undefined,
      underline:part.link?{type:d.UnderlineType.SINGLE}:undefined});
    return part.link?new d.ExternalHyperlink({link:part.link,children:[run]}):run;
  };
  const rich=(parts,opts={})=>new d.Paragraph({...opts,children:parts.map(span)});
  const width=10300;
  function table(rows,widths){
    return new d.Table({width:{size:width,type:d.WidthType.DXA},columnWidths:widths,
      layout:d.TableLayoutType.FIXED,rows});
  }
  function cell(children,size,fill,columnSpan=1){
    return new d.TableCell({children,columnSpan,width:{size,type:d.WidthType.DXA},shading:{fill},
      margins:{left:95,right:95,top:60,bottom:60}});
  }
  async function itemBody(item){
    const body=[];
    if(item.photo?.startsWith('data:image/')){
      const blob=await (await fetch(item.photo)).blob();
      const bitmap=await createImageBitmap(blob);
      const ratio=Math.min(80/bitmap.width,95/bitmap.height);
      const image=new d.ImageRun({data:new Uint8Array(await blob.arrayBuffer()),type:blob.type==='image/png'?'png':'jpg',
        transformation:{width:Math.round(bitmap.width*ratio),height:Math.round(bitmap.height*ratio)}});
      bitmap.close();body.push(new d.Paragraph({children:[image]}));
    }
    body.push(rich([{text:item.title,bold:true}]));
    if(item.meta)body.push(paragraph(item.meta));
    item.detail.forEach(text=>body.push(paragraph(text)));
    item.courses?.forEach(text=>body.push(paragraph(text,{bullet:{level:0}})));
    item.links.forEach(([link,text])=>body.push(rich([{link,text}])));
    return body;
  }
  const children=[heading('Dr. Osama Sohaib',d.HeadingLevel.TITLE),paragraph('Curriculum vitae')];
  for(const [i,page] of pages.entries()){
    if(!groups[i].length)continue;
    children.push(heading(page.label,d.HeadingLevel.HEADING_1));
    if(page.id==='publications')children.push(rich([{text:'Google Scholar profile',link:scholarUrl}]),paragraph(snapshot.metrics),paragraph(snapshot.date));
    for(const block of groups[i]){
      if(block.label)children.push(heading(block.label,d.HeadingLevel.HEADING_2));
      if(block.kind==='citations'){
        for(const parts of block.items)children.push(rich(parts,{indent:{left:240,hanging:240},spacing:{after:90}}));
      }else if(block.kind==='table'){
        const widths=[2200,6300,1800];
        children.push(table([block.headers,...block.items].map((values,j)=>new d.TableRow({
          tableHeader:j===0,children:values.map((value,k)=>cell([new d.Paragraph({children:[new d.TextRun({
            text:value,bold:j===0,color:j===0?'FFFFFF':navy})]})],widths[k],j===0?navy:j%2?'FFFFFF':'EFF4F0'))
        })),widths));
      }else if(block.kind==='cards'){
        const rows=[];
        for(let j=0;j<block.items.length;j+=2){
          const pair=await Promise.all(block.items.slice(j,j+2).map(itemBody));
          rows.push(new d.TableRow({children:pair.map(body=>cell(body,width/pair.length,'F0F4F0',pair.length===1?2:1))}));
        }
        children.push(table(rows,[width/2,width/2]));
      }else for(const item of block.items)children.push(...await itemBody(item));
    }
  }
  const document=new d.Document({title:'Dr. Osama Sohaib — Curriculum vitae',
    styles:{default:{document:{run:{font:'Calibri',size:20,color:navy},paragraph:{spacing:{after:65}}}}},
    sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:800,bottom:800,left:803,right:803}}},
      footers:{default:new d.Footer({children:[new d.Paragraph({alignment:d.AlignmentType.RIGHT,
        children:[new d.TextRun('Dr. Osama Sohaib   ·   '),new d.TextRun({children:[d.PageNumber.CURRENT]})]})]})},children}]});
  const blob=await d.Packer.toBlob(document);
  const url=URL.createObjectURL(blob),a=window.document.createElement('a');
  a.href=url;a.download='Dr-Osama-Sohaib-CV.docx';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
