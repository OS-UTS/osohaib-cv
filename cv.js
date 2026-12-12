import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

export const db = createClient('https://ohahlfivdonaupszforf.supabase.co', 'sb_publishable_XfWSaKPsp8pobq2bvkqkLQ_cHcy4A_z');
export const sections = [
  ['Profile & contact','profile','full_name headline bio email phone location photo_url cv_url orcid_url google_scholar_url linkedin_url website_url'],
  ['Publications','publications','title authors venue publication_year publication_type doi url abstract citation_count sort_order'],
  ['Academic employment','employment','title institution start_date end_date is_current description sort_order'],
  ['Education','education','degree institution field start_year end_year description sort_order'],
  ...Object.entries({research:'Research interests',teaching:'Teaching',supervision:'Supervision',awards:'Awards',conferences:'Conferences & presentations',service:'Professional service',skills:'Skills',projects:'Projects & grants',certifications:'Certifications',memberships:'Academic memberships',news:'Media & news'}).map(([key,label])=>[label,'cv_items','title organization item_date description url sort_order',key])
].map(([label,table,fields,section])=>({label,table,fields:fields.split(' '),section,id:section||table}));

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
