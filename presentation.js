export const uaeu='https://research.uaeu.ac.ae/en/persons/osama-sohaib/';
export function presentation(c,r){
  const profile=c.id==='profile';
  const title=profile?'Dr. '+r.full_name.replace(/^Dr\.?\s+/i,''):r.degree||r.title;
  const dates=[r.start_date||r.start_year,r.end_date||r.end_year||(r.is_current?'Present':'')].filter(Boolean).join(' – ');
  const links=profile?[[uaeu,'UAEU profile'],[r.google_scholar_url,'Google Scholar'],[r.orcid_url||'https://orcid.org/0000-0001-9287-5995','ORCID'],[r.linkedin_url,'LinkedIn'],[r.website_url,'Website']]:[[r.url,'Open record'],[r.doi && (r.doi.startsWith('http')?r.doi:'https://doi.org/'+r.doi),'DOI']];
  return {title,meta:[r.headline,r.institution,r.field,r.organization,dates,r.item_date,r.publication_year,r.publication_type].filter(Boolean).join(' · '),
    detail:[r.authors,r.venue,r.bio,r.description,r.abstract,r.citation_count!=null?'Citations: '+r.citation_count:'',r.email,r.phone,r.location].filter(Boolean),
    links:links.filter(([url])=>/^https?:\/\//i.test(url||''))};
}
