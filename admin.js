import {db,sections,el,rows,customSections} from './cv.js';
import {level,getScholarSnapshot} from './layouts.js';
const $ = id => document.getElementById(id);
const login=$('login'), editor=$('editor'), form=$('fields'), status=$('status');
const section=$('section'), record=$('record');
let records=[], version=0;
let catalog=[...sections];
const config=()=>catalog[section.selectedIndex];
async function refreshCatalog(selected){
  catalog=[...sections,...await customSections()];
  section.replaceChildren(...catalog.map(s=>new Option(s.label,s.id)));
  if(selected)section.value=selected;
}
async function initialize(){
  editor.inert=true;
  try{
    await refreshCatalog();
    await load();
    const snapshot=await getScholarSnapshot();
    for(const [key,value] of Object.entries(snapshot.values))$('metrics').elements[key].value=value;
    $('metrics').elements.day.value=snapshot.day;
  }catch(e){status.textContent=e.message}finally{editor.inert=false}
}
function explain(error){
  if(['23514','PGRST204','42703'].includes(error.code))return 'Run supabase/admin-tools.sql in Supabase SQL Editor once, then try again.';
  if(error.code==='23505')return 'A section with that name already exists.';
  return error.message;
}
$('refresh-scholar').onclick=async()=>{
  editor.inert=true;status.textContent='Reading the public Google Scholar profile…';
  try{
    const {data,error}=await db.rpc('refresh_cv_scholar');
    if(error)throw error;
    for(const key of ['citations','h','i10','day'])$('metrics').elements[key].value=data[key];
    status.textContent='Latest Scholar metrics published.';
  }catch(e){status.textContent=e.code==='PGRST202'?'Run supabase/admin-tools.sql in Supabase SQL Editor to enable refresh.':'Could not refresh Scholar. Enter the All values below to publish manually.'}
  finally{editor.inert=false}
};
$('metrics').onsubmit=async event=>{
  event.preventDefault();
  const metricsForm=event.currentTarget;
  const values=Object.fromEntries(['citations','h','i10'].map(key=>[key,Number(metricsForm.elements[key].value)]));
  editor.inert=true;
  try{
    const {error}=await db.from('cv_items').upsert({id:'f10cba9c-7454-4e11-8db3-0af7bf2236a8',section:'scholar_metrics',
      title:'Google Scholar',metrics:values,item_date:metricsForm.elements.day.value,is_published:true}).select('id').single();
    if(error)throw error;
    status.textContent='Metrics published to Publications, PDF and Word.';
  }catch(e){status.textContent=explain(e)}finally{editor.inert=false}
};
$('add-section').onsubmit=async event=>{
  event.preventDefault();
  const name=event.currentTarget.elements.label.value.trim();
  if(!name||catalog.some(s=>s.label.toLowerCase()===name.toLowerCase())||name.toLowerCase()==='skills and research interests'){
    status.textContent='Choose a unique section name.';return;
  }
  editor.inert=true;
  try{
    const {data,error}=await db.from('cv_items').insert({section:'section_definition',title:name,is_published:true,
      sort_order:catalog.filter(s=>s.id.startsWith('custom_')).length+1}).select('id').single();
    if(error)throw error;
    await refreshCatalog('custom_'+data.id);await load();
    $('add-section').reset();status.textContent=name+' created. Add your first record below.';
  }catch(e){status.textContent=explain(e)}finally{editor.inert=false}
};
$('word').onclick=async event=>{
  const button=event.currentTarget;button.disabled=true;status.textContent='Preparing Word document…';
  try{const {downloadWord}=await import('./word-export.js');await downloadWord();status.textContent='Word CV downloaded.'}
  catch(e){status.textContent='Word download failed: '+e.message}finally{button.disabled=false}
};
function draw(){
  form.replaceChildren();
  const row=records.find(r=>r.id===record.value);
  for(const key of config().fields){
    const label=el('label',key==='sort_order'?'Display order (lower numbers appear first)':key.replaceAll('_',' '));
    const input=el(['bio','description','abstract'].includes(key)?'textarea':'input');
    input.name=key;
    if(input.tagName==='INPUT') input.type=key==='is_current'?'checkbox':/year|count|sort_order/.test(key)?'number':key.endsWith('_date')&&key!=='item_date'?'date':key.endsWith('url')?'url':key==='email'?'email':'text';
    input.required=['full_name','institution','degree','title'].includes(key);
    if(key==='photo_url')input.type='text';
    if(input.type==='checkbox') input.checked=!!row?.[key];
    else input.value=row?.[key]??(key==='sort_order'?Math.max(0,...records.map(r=>r.sort_order))+1:'');
    if(key==='degree_level'){
      const select=el('select');select.name=key;
      ['', 'MS','PhD'].forEach(v=>select.add(new Option(v||'Choose degree level',v)));
      select.value=row?level(row):'';label.textContent='Student degree level';label.append(select);
    }else label.append(input);
    form.append(label);
    if(key==='photo_url'){
      const upload=el('input');upload.type='file';upload.accept='image/jpeg,image/png,image/webp';
      const holder=el('label','Upload profile portrait');holder.append(upload);form.append(holder);
      upload.onchange=async()=>{
        const file=upload.files[0];if(!file)return;
        form.inert=true;
        try{
          const bitmap=await createImageBitmap(file);
          const scale=Math.min(1,480/Math.max(bitmap.width,bitmap.height));
          const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
          const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
          input.value=canvas.toDataURL('image/jpeg',0.85);status.textContent='Portrait ready. Save changes to apply it.';
        }catch{status.textContent='Could not open this image. Choose a JPEG, PNG or WebP file.'}finally{form.inert=false}
      };
    }
  }
  {
    const label=el('label','Published');const input=el('input');
    input.type='checkbox';input.name='is_published';input.checked=row?.is_published??true;
    label.append(input);form.append(label);
  }
  form.append(el('button',row?'Save changes':'Add record'));
  if(row){
    const remove=el('button','Delete record');remove.type='button';
    remove.onclick=()=>{if(confirm('Delete this record permanently?')) save(true)};
    form.append(remove);
  }
}
async function load(selected=''){
  const ticket=++version;
  form.replaceChildren();record.replaceChildren();
  try{
    const data=await rows(config());if(ticket!==version)return;
    records=data;record.add(new Option('New record',''));
    records.forEach(r=>record.add(new Option((r.sort_order!=null?r.sort_order+' · ':'')+r[config().fields[0]],r.id)));
    record.value=selected;draw();
  }catch(e){if(ticket===version)status.textContent=e.message}
}
async function save(remove=false){
  const c=config(), id=record.value;
  const values={};
  for(const input of form.elements){
    if(input.name)values[input.name]=input.type==='checkbox'?input.checked:input.type==='number'&&input.value!==''?Number(input.value):input.value.trim()||null;
  }
  if(c.section)values.section=c.section;
  for(const key of ['volume','issue','pages','ranking','degree_level']){
    if(values[key]===null && !records.some(r=>key in r))delete values[key];
  }
  const table=db.from(c.table);
  editor.inert=true;
  try{
    const query=remove?table.delete().eq('id',id):id?table.update(values).eq('id',id):table.insert(values);
    const {data,error}=await query.select('id').single();if(error)throw error;
    status.textContent=remove?'Record deleted.':'Record saved.';
    await load(remove?'':data.id);
  }catch(e){status.textContent=e.message}finally{editor.inert=false}
}
form.onsubmit=e=>{e.preventDefault();save()};
section.onchange=()=>load();record.onchange=draw;
login.onsubmit=async e=>{
  e.preventDefault();
  const {error}=await db.auth.signInWithPassword(Object.fromEntries(new FormData(login)));
  status.textContent=error?.message||'';if(!error)login.reset();
};
$('logout').onclick=async()=>{const {error}=await db.auth.signOut();status.textContent=error?.message||''};
db.auth.onAuthStateChange((_event,session)=>{
  login.hidden=!!session;editor.hidden=!session;
  if(session && !form.childElementCount)setTimeout(initialize,0);
  if(!session){version++;records=[];form.replaceChildren()}
});
