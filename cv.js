import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

export const db = createClient('https://ohahlfivdonaupszforf.supabase.co', 'sb_publishable_XfWSaKPsp8pobq2bvkqkLQ_cHcy4A_z');
export const sections = [
  ['Profile & contact','profile','full_name headline bio email phone location photo_url cv_url orcid_url google_scholar_url linkedin_url website_url'],
  ['Education','education','degree institution field start_year end_year description sort_order'],
  ['Academic employment','employment','title institution start_date end_date is_current description sort_order'],
  ...Object.entries({skills:'Skills',research:'Research interests',teaching:'Teaching',certifications:'Specialization Certifications',supervision:'Research Supervision',awards:'Awards and Recognition',projects:'Funded Grants',service:'Professional service'}).map(([key,label])=>[label,'cv_items','title organization item_date description url sort_order'+(key==='supervision'?' degree_level':''),key]),
  ['Publications','publications','title authors venue publication_year volume issue pages publication_type doi url abstract citation_count ranking sort_order'],
].map(([label,table,fields,section])=>({label,table,fields:fields.split(' '),section,id:section||table}));

export async function customSections(){
  const {data,error}=await db.from('cv_items').select('id,title').eq('section','section_definition').eq('is_published',true).order('sort_order').order('title');
  if(error)throw error;
  return data.map(row=>{
    const id='custom_'+row.id;
    return {id,section:id,label:row.title,table:'cv_items',fields:['title','organization','item_date','description','url','sort_order']};
  });
}

export function el(tag, content) {
  const node = document.createElement(tag);
  if(content != null) node.textContent = content;
  return node;
}
export function safeLink(value,label) {
  try {
    const url = new URL(value);
    if(!['http:','https:'].includes(url.protocol)) return null;
    const link = el('a', label);
    link.href = url.href;
    return link;
  } catch { return null; }
}
export async function rows(config) {
  let query = db.from(config.table).select('*');
  if(config.section) query = query.eq('section',config.section);
  if(config.table !== 'profile') query = query.order('sort_order');
  if(config.table === 'publications') query = query.order('publication_year',{ascending:false,nullsFirst:false});
  const {data,error} = await query.order('id');
  if(error) throw error;
  return data;
}
