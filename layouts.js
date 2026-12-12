import {db,sections,rows,customSections} from './cv.js';
import {presentation} from './presentation.js';
import {references} from './references.js';
import {wordRuns} from './word-runs.js';

export const scholarUrl='https://scholar.google.com/citations?user=PB7c9SwAAAAJ&hl=en';
export const defaultMetrics={citations:3247,h:29,i10:63};
export async function getScholarSnapshot(){
  const {data,error}=await db.from('cv_items').select('*').eq('section','scholar_metrics').eq('is_published',true).maybeSingle();
  if(error)throw error;
  const values=data?.metrics??defaultMetrics;
  const day=data?.item_date??'2026-12-12';
  const date=new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  return {values,day,metrics:values.citations.toLocaleString('en-US')+' citations · h-index '+values.h+' · i10-index '+values.i10,date:'All-time metrics · Scholar snapshot, '+date};
}

export async function getPages(){
  const builtin=sections.filter(s=>s.id!=='research').map(s=>s.id==='skills'?{...s,label:'Skills and Research interests'}:s);
  return [...builtin,...await customSections()];
}
export const portrait=value=>/^https?:\/\//i.test(value||'') || /^data:image\/(jpeg|png);base64,/i.test(value||'');
export function level(row){
  if(row.degree_level)return row.degree_level;
  const match=/^9473aaaa-918d-467d-9822-(\d+)$/.exec(row.id||'');
  const n=match?Number(match[1]):0;
  return n>=48&&n<=52?'MS':n>=53&&n<=62?'PhD':'Unclassified';
}
function authorList(value=''){
  if(!value.includes(';'))return value.trim();
  const names=value.split(';').map(s=>s.trim()).filter(Boolean).map(name=>{
    const [surname,given]=name.split(/,\s*/);
    if(!given)return name;
    const initials=given.split(/[\s.-]+/).filter(Boolean).map(s=>s[0].toUpperCase()+'.').join(' ');
    return surname+', '+initials;
  });
  return names.length>1?names.slice(0,-1).join(', ')+(names.length>2?', & ':' & ')+names.at(-1):names[0]||'';
}
export function citation(r){
  const venue=[r.venue,[r.volume,r.issue?'('+r.issue+')':''].filter(Boolean).join(''),r.pages].filter(Boolean).join(', ');
  const sentence=s=>s&&!/[.!?]$/.test(s)?s+'.':s;
  const ref=references[r.id];
  const authors=ref && r.authors===ref.originalAuthors?ref.authors:authorList(r.authors||'');
  const title=ref && r.title===ref.originalTitle?ref.title:r.title;
  const edited=[r.volume,r.issue,r.pages].some((value,i)=>value!=null && value!==ref?.importedDetails[i]);
  const details=ref && r.venue===ref.originalVenue && !edited?ref.details:sentence(venue);
  const link=r.doi?(r.doi.startsWith('http')?r.doi:'https://doi.org/'+r.doi):r.url||ref?.url;
  const ending=details.startsWith('[')?title:sentence(title);
  const source=wordRuns[r.id];
  const useWord=source && !edited && r.title===ref.originalTitle && r.venue===ref.originalVenue
    && r.authors===ref.originalAuthors && source.some(run=>run.text.includes('('+r.publication_year+').'))
    && (!(r.doi||r.url)||source.some(run=>run.link===link));
  const parts=useWord?[...source]:[{text:[authors,'('+(r.publication_year||'n.d.')+').',ending].filter(Boolean).join(' ')},{text:' '+details,italics:true}];
  if(!useWord && /^https?:\/\//i.test(link||''))parts.push({text:' '+link,link});
  if(r.ranking)parts.push({text:' ['+r.ranking.trim().replace(/^\[|\]$/g,'')+']',bold:true});
  return parts;
}
function teachingCards(records){
  const schools=new Map();
  for(const r of records){
    const school=r.organization||r.title;
    if(!schools.has(school))schools.set(school,{title:school,detail:[],courses:[],links:[]});
    const item=schools.get(school);
    const description=(r.description||'').trim();
    // The two imported multi-course lists use commas. UNSW's single course
    // "Data, Insights and Decisions" includes a comma in its official title.
    let courses=description.split(/\n+|;\s*/);
    if(courses.length===1 && description.includes(', and ') && !r.organization)courses=description.split(/, (?:and )?/);
    if(r.organization && r.title!==school)courses=[r.title,...courses];
    item.courses.push(...courses.map(s=>s.trim().replace(/\.$/,'')).filter(Boolean));
    if(r.item_date)item.detail.push(r.item_date);
    if(/^https?:\/\//i.test(r.url||''))item.links.push([r.url,'Course details']);
  }
  return [...schools.values()];
}
function blocks(s,records){
  if(s.id==='teaching')return [{kind:'cards',items:teachingCards(records)}];
  if(s.id==='publications'){
    const years=[...new Set(records.map(r=>r.publication_year))].sort((a,b)=>(b||0)-(a||0));
    return years.map(year=>({kind:'citations',label:String(year||'Undated'),items:records.filter(r=>r.publication_year===year).map(citation)}));
  }
  if(s.id==='supervision'){
    return ['MS','PhD','Unclassified'].map(degree=>({kind:'table',label:degree+' students',headers:['Student','Institution and thesis details','Role'],items:records.filter(r=>level(r)===degree).map(r=>{
      const [details,...role]=(r.description||'').split(' · ');
      return [r.title,[r.organization,r.item_date,details,r.url].filter(Boolean).join('\n'),role.join(' · ')];
    })})).filter(b=>b.items.length);
  }
  const kind=s.id==='employment'?'list':'cards';
  return [{kind,label:['skills','research'].includes(s.id)?s.label:'',items:records.map(r=>({...presentation(s,r),photo:s.id==='profile'&&portrait(r.photo_url)?r.photo_url:null}))}];
}
export async function loadPage(page){
  const sources=page.id==='skills'?sections.filter(s=>['skills','research'].includes(s.id)):[page];
  return (await Promise.all(sources.map(async s=>blocks(s,(await rows(s)).filter(r=>r.is_published))))).flat().filter(b=>b.items.length);
}
