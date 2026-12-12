import {el,rows,sections} from './cv.js';
import {presentation} from './presentation.js';
const content=document.querySelector('#content');
const nav=document.querySelector('nav');
const requested=new URLSearchParams(location.search).get('section') || location.hash.slice(1);
const current=sections.find(c=>c.id===requested)||sections[0];
for(const section of sections){
  const link=el('a',section.label);link.href='index.html?section='+section.id;
  if(section===current)link.setAttribute('aria-current','page');
  nav.append(link);
}
document.title=current.label+' · Dr. Osama Sohaib';
document.querySelector('#menu').onclick=e=>{
  e.target.setAttribute('aria-expanded',document.querySelector('aside').classList.toggle('open'));
};
function showRecord(row){
  const view=presentation(current,row);
  const card=el('article'),body=el('div');
  card.className=current.id==='publications'?'publication':current.id==='profile'?'profile':'card';
  if(current.id==='publications'){
    const year=el('span',row.publication_year||'—');year.className='year';card.append(year);
  }
  if(current.id==='profile' && /^https?:\/\//i.test(row.photo_url||'')){
    const img=el('img');img.src=row.photo_url;img.alt=view.title;body.append(img);
  }
  body.append(el('h2',view.title));
  const meta=current.id==='publications'?row.publication_type:view.meta;
  if(meta){const line=el('p',meta);line.className='meta';body.append(line)}
  for(const line of view.detail)body.append(el('p',line));
  if(view.links.length){
    const links=el('div');links.className='links';
    for(const [url,label] of view.links){
      const link=el('a',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';links.append(link);
    }
    body.append(links);
  }
  card.append(body);return card;
}
async function show(){
  const records=(await rows(current)).filter(r=>r.is_published);
  content.replaceChildren(el('h1',current.label));
  if(!records.length){content.append(el('p','No published records yet.'));return}
  const list=el('div');
  const cards=records.map(showRecord);
  if(current.id==='publications'){
    const search=el('input');search.type='search';search.className='search';
    search.placeholder='Search title, author, journal or year';search.setAttribute('aria-label',search.placeholder);
    search.oninput=()=>cards.forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(search.value.trim().toLowerCase()));content.append(search);
  }else list.className='grid';
  list.append(...cards);content.append(list);
}
show().catch(()=>{content.textContent='Unable to load this section. Refresh to try again.'});
document.querySelector('#pdf').onclick=async e=>{
  const button=e.currentTarget;button.disabled=true;button.textContent='Preparing PDF…';
  try{
    const {download}=await import('./download.js');await download();
  }catch{alert('The complete CV could not be downloaded. Please try again.')}
  finally{button.disabled=false;button.textContent='Download current CV · PDF'}
};
