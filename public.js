import {db,sections,rows,el,safeLink} from './cv.js';
const main=document.querySelector('main'), nav=document.querySelector('nav');
// Serve the approved CV edition until the owner activates the editable database.
const activation=await db.rpc('cv_is_live');
const initialEdition=activation.error?.code==='PGRST202'
  ? await fetch('cv-edition.json').then(response=>response.json()) : null;
const results=await Promise.allSettled(sections.map(config=>
  initialEdition ? initialEdition[config.id] || [] : rows(config)
));
sections.forEach((c,i)=>{
  const result=results[i];
  let block=document.getElementById(c.id);
  if(result.status==='rejected'){
    if(block)block.querySelector('[role=status]').textContent='Records could not be loaded.';
    return;
  }
  const visible=result.value.filter(r=>r.is_published!==false);
  if(!visible.length){
    if(block)block.querySelector('[role=status]').textContent='No records published yet.';
    return;
  }
  if(!block){
    block=el('section');block.id=c.id;block.className='section-block';
    block.append(el('h3',c.label));main.append(block);
    const link=el('a',c.label);link.href='#'+c.id;nav.append(link);
    link.onclick=()=>document.querySelector('.sidebar').classList.remove('open');
  }
  block.querySelector('[role=status]')?.remove();
  const cards=visible.map(row=>{
    const card=el('article');card.append(el('h4',row[c.fields[0]]));
    for(const field of c.fields.slice(1)){
      const value=row[field];if(value==null||value===''||field==='sort_order')continue;
      if(field.endsWith('url')){
        const link=safeLink(value,field==='cv_url'?'Download CV':field.replaceAll('_',' '));
        if(link)card.append(link);
      }else if(field==='is_current'){if(value)card.append(el('p','Current position'))}
      else card.append(el('p',value));
    }
    return card;
  });
  if(!cards.length)return;
  if(c.table==='publications'){
    const search=el('input');search.type='search';search.placeholder='Search publications';search.setAttribute('aria-label',search.placeholder);
    search.oninput=()=>cards.forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(search.value.toLowerCase()));
    block.append(search);
  }
  block.append(...cards);
});
if(results.some(r=>r.status==='rejected'))main.prepend(el('p','Some CV sections could not be loaded. Please refresh to try again.'));
document.querySelector('.download').onclick=e=>{e.preventDefault();window.print()};
