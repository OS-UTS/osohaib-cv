import {db,sections,el,rows} from './cv.js';
import {level} from './layouts.js';
const $ = id => document.getElementById(id);
const login=$('login'), editor=$('editor'), form=$('fields'), status=$('status');
const section=$('section'), record=$('record');
let records=[], version=0;
const config=()=>sections[section.selectedIndex];
sections.forEach(s=>section.add(new Option(s.label,s.id)));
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
  if(session && !form.childElementCount)setTimeout(()=>load(),0);
  if(!session){version++;records=[];form.replaceChildren()}
});
