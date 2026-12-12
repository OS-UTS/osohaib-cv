import {rows,sections} from './cv.js';
import {presentation} from './presentation.js';
function script(src){
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');tag.src=src;tag.onload=resolve;tag.onerror=reject;document.head.append(tag);
  });
}
export async function download(){
  if(!window.pdfMake)await script('https://cdn.jsdelivr.net/npm/pdfmake@0.2.18/build/pdfmake.min.js');
  if(!window.pdfMake.vfs)await script('https://cdn.jsdelivr.net/npm/pdfmake@0.2.18/build/vfs_fonts.js');
  const groups=await Promise.all(sections.map(rows));
  const content=[{text:'Dr. Osama Sohaib',fontSize:26,bold:true,color:'#15343a'},{text:'Curriculum vitae',fontSize:13,margin:[0,2,0,10]}];
  sections.forEach((section,i)=>{
    const records=groups[i].filter(r=>r.is_published);
    records.forEach((record,j)=>{
      const item=presentation(section,record);
      const stack=[];
      if(j===0)stack.push({text:section.label,style:'section'});
      stack.push({text:item.title,style:'title'});
      if(item.meta)stack.push({text:item.meta,color:'#40645d'});
      stack.push(...item.detail.map(text=>({text})),...item.links.map(([link,text])=>({text,link,color:'#185e64',decoration:'underline'})));
      // Keep headings with the record start while allowing long descriptions to flow.
      content.push({stack:stack.splice(0,j===0?2:1),unbreakable:true,margin:[0,8,0,2]},...stack);
    });
  });
  const doc={pageSize:'A4',pageMargins:[48,42,48,46],info:{title:'Dr. Osama Sohaib — Curriculum vitae'},defaultStyle:{fontSize:10,lineHeight:1.18},styles:{section:{bold:true,fontSize:16,color:'#15545a',margin:[0,8,0,5]},title:{bold:true,fontSize:11}},content,
    footer:(page,total)=>({text:'Dr. Osama Sohaib   ·   '+page+' / '+total,alignment:'right',fontSize:9,margin:[0,12,48,0]})};
  await new Promise(resolve=>window.pdfMake.createPdf(doc).download('Dr-Osama-Sohaib-CV.pdf',resolve));
}
