import {el} from './cv.js';
import {pages,loadPage,scholarUrl} from './layouts.js';
const content=document.querySelector('#content');
const nav=document.querySelector('nav');
const requested=new URLSearchParams(location.search).get('section') || location.hash.slice(1);
const current=pages.find(c=>c.id===(requested==='research'?'skills':requested))||pages[0];
for(const section of pages){
  const link=el('a',section.label);link.href='index.html?section='+section.id;
  if(section===current)link.setAttribute('aria-current','page');
  nav.append(link);
}
document.title=current.label+' · Dr. Osama Sohaib';
document.querySelector('#menu').onclick=e=>e.target.setAttribute('aria-expanded',document.querySelector('aside').classList.toggle('open'));
function link(url,label){
  const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function render(block){
  const group=el('section');group.className='group';
  if(block.label)group.append(el('h2',block.label));
  if(block.kind==='table'){
    const scroll=el('div');scroll.className='table-wrap';const table=el('table');
    const head=table.createTHead().insertRow();
    block.headers.forEach(h=>head.append(el('th',h)));
    const body=table.createTBody();
    for(const values of block.items){const row=body.insertRow();values.forEach(v=>row.append(el('td',v)))}
    scroll.append(table);group.append(scroll);
  }else if(block.kind==='citations'){
    for(const c of block.items){
      const p=el('p');p.className='citation';p.append(c.lead+' ',el('i',c.venue));
      if(c.url)p.append(' ',link(c.url,c.url));
      if(c.rank)p.append(' ',el('strong',c.rank));group.append(p);
    }
  }else{
    const list=el('div');list.className=block.kind==='cards'?'grid':'ruled';
    for(const item of block.items){
      const entry=el('article');entry.className=block.kind==='cards'?'card':'entry';
      if(item.photo){const img=el('img');img.className='portrait';img.src=item.photo;img.alt=item.title;entry.append(img)}
      entry.append(el('h2',item.title));if(item.meta){const p=el('p',item.meta);p.className='meta';entry.append(p)}
      item.detail.forEach(line=>entry.append(el('p',line)));
      const links=el('div');links.className='links';item.links.forEach(([url,label])=>links.append(link(url,label)));
      if(links.childElementCount)entry.append(links);list.append(entry);
    }
    group.append(list);
  }
  return group;
}
async function show(){
  const groups=await loadPage(current);
  content.replaceChildren(el('h1',current.label));
  if(!groups.length)content.append(el('p','No published records yet.'));
  if(current.id==='publications'){
    const summary=el('div');summary.className='scholar-summary';
    summary.append(link(scholarUrl,'Google Scholar profile ↗'),el('p','3,247 citations · h-index 29 · i10-index 63'),el('small','All-time metrics · Scholar snapshot, 12 December 2026'));
    content.append(summary);
    const input=el('input');input.type='search';input.className='search';input.placeholder='Search publications';input.setAttribute('aria-label',input.placeholder);
    const years=el('select');years.setAttribute('aria-label','Filter by year');years.add(new Option('All years',''));
    groups.forEach(g=>years.add(new Option(g.label,g.label)));
    const message=el('p');message.setAttribute('role','status');
    const filter=()=>{
      content.querySelectorAll('.group').forEach(group=>{
      group.querySelectorAll('.citation').forEach(p=>p.hidden=!p.textContent.toLowerCase().includes(input.value.toLowerCase().trim()));
      group.hidden=Boolean(years.value && years.value!==group.firstChild.textContent)||!group.querySelector('.citation:not([hidden])');
      });
      message.textContent=content.querySelector('.group:not([hidden])')?'':'No matching publications.';
    };
    years.onchange=filter;input.oninput=filter;
    const controls=el('div');controls.className='filters';controls.append(input,years);content.append(controls,message);
  }
  groups.forEach(group=>content.append(render(group)));
}
show().catch(()=>content.textContent='Unable to load records. Please refresh.');
document.querySelector('#pdf').onclick=async e=>{
  const button=e.currentTarget;button.disabled=true;button.textContent='Preparing PDF…';
  try{const {download}=await import('./download.js');await download()}
  catch{alert('The complete CV could not be downloaded. Please try again.')}
  finally{button.disabled=false;button.textContent='Download current CV · PDF'}
};
