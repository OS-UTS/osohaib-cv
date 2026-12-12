import {getPages,loadPage,scholarUrl,getScholarSnapshot} from './layouts.js';

function script(src){
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');tag.src=src;tag.onload=resolve;tag.onerror=reject;document.head.append(tag);
  });
}
const navy='#15343a',teal='#215955';
function entry(item){
  const stack=[{text:item.title,bold:true,fontSize:12,color:navy}];
  if(item.photo?.startsWith('data:image/'))stack.unshift({image:item.photo,fit:[75,85],margin:[0,0,0,6]});
  if(item.meta)stack.push({text:item.meta,color:teal,margin:[0,2,0,3]});
  stack.push(...item.detail.map(text=>({text})));
  if(item.courses?.length)stack.push({ul:item.courses,margin:[4,4,0,2]});
  if(item.links.length)stack.push({text:item.links.map(([link,text])=>({text:text+'   ',link,color:teal,decoration:'underline'})),margin:[0,4,0,0]});
  return {stack,margin:[4,5,4,5]};
}
function render(block){
  if(block.kind==='table'){
    return [{table:{headerRows:1,widths:['22%','*','18%'],body:[block.headers.map(text=>({text,bold:true,color:'white',fillColor:navy})),...block.items]},layout:{fillColor:i=>i%2===0?'#eff4f0':null,hLineWidth:()=>0.4,vLineWidth:()=>0,hLineColor:()=>'#c6d4ce',paddingTop:()=>5,paddingBottom:()=>5}}];
  }
  if(block.kind==='citations')return block.items.map(parts=>({
    text:parts.map(({highlight,link,...run})=>({...run,...(highlight?{background:'#fff19c'}:{}),...(link?{link,color:teal,decoration:'underline'}:{})})),
    margin:[12,3,0,4],leadingIndent:-12
  }));
  if(block.kind==='list')return block.items.map(item=>({table:{widths:['*'],body:[[entry(item)]]},layout:'headerLineOnly',margin:[0,0,0,4]}));
  const result=[];
  for(let i=0;i<block.items.length;i+=2){
    const pair=block.items.slice(i,i+2);
    result.push({columns:pair.map(item=>({width:'*',table:{widths:['*'],body:[[{...entry(item),fillColor:'#f0f4f0'}]]},layout:'noBorders'})),columnGap:8,margin:[0,2,0,5]});
  }
  return result;
}
export async function download(){
  if(!window.pdfMake)await script('https://cdn.jsdelivr.net/npm/pdfmake@0.2.18/build/pdfmake.min.js');
  if(!window.pdfMake.vfs)await script('https://cdn.jsdelivr.net/npm/pdfmake@0.2.18/build/vfs_fonts.js');
  const [pages,scholarSnapshot]=await Promise.all([getPages(),getScholarSnapshot()]);
  const groups=await Promise.all(pages.map(loadPage));
  const content=[{text:'Dr. Osama Sohaib',fontSize:26,bold:true,color:navy},{text:'Curriculum vitae',color:teal}];
  pages.forEach((page,i)=>{
    if(!groups[i].length)return;
    content.push({text:page.label,headlineLevel:1,bold:true,color:navy,fontSize:18,margin:[0,15,0,6]});
    if(page.id==='publications')content.push({text:'Google Scholar profile',link:scholarUrl,color:teal,decoration:'underline'},{text:scholarSnapshot.metrics,bold:true},{text:scholarSnapshot.date,fontSize:8});
    for(const block of groups[i]){
      if(block.label)content.push({text:block.label,headlineLevel:2,bold:true,fontSize:13,color:teal,margin:[0,7,0,4]});
      content.push(...render(block));
    }
  });
  const doc={pageSize:'A4',pageMargins:[40,38,40,42],defaultStyle:{fontSize:9.5,lineHeight:1.15},content,
    pageBreakBefore:(node,next)=>Boolean(node.headlineLevel&&!next.length),
    footer:(n,total)=>({text:'Dr. Osama Sohaib   ·   '+n+' / '+total,alignment:'right',fontSize:9,margin:[0,12,40,0]})};
  await new Promise(resolve=>window.pdfMake.createPdf(doc).download('Dr-Osama-Sohaib-CV.pdf',resolve));
}
