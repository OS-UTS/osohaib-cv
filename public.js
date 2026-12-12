import {sections,rows,el,safeLink} from './cv.js';
const main=document.querySelector('main'), nav=document.querySelector('nav');
const results=await Promise.allSettled(sections.map(rows));
const blocks=[];
sections.forEach((c,i)=>{
  const result=results[i];if(result.status!=='fulfilled'||!result.value.length)return;
  const block=el('section');block.id=c.id;block.className='section-block';
  block.append(el('h3',c.label));
  const cards=result.value.filter(r=>r.is_published!==false).map(row=>{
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
  block.append(...cards);blocks.push(block);
});
if(blocks.length){
  main.replaceChildren(...blocks);nav.replaceChildren();
  blocks.forEach(block=>{
    const link=el('a',block.firstChild.textContent);link.href='#'+block.id;
    link.onclick=()=>document.querySelector('.sidebar').classList.remove('open');nav.append(link);
    new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting) [...nav.children].forEach(a=>a.classList.toggle('active',a===link));
    },{rootMargin:'-10% 0px -60%'}).observe(block);
  });
}
if(results.some(r=>r.status==='rejected'))main.prepend(el('p','Some CV sections could not be loaded. Please refresh to try again.'));
document.querySelector('.download').onclick=e=>{e.preventDefault();window.print()};
