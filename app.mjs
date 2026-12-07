const button=document.querySelector('#run'), result=document.querySelector('#result'), status=document.querySelector('#status');
const fieldset=document.querySelector('fieldset'),report=document.querySelector('.report');
async function read(path){const r=await fetch('./'+path);if(!r.ok)throw new Error('Could not load '+path);return r.text();}
function line(parent,tag,text){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
button.onclick=async()=>{
  button.disabled=fieldset.disabled=true;report.setAttribute('aria-busy','true');
  const fixed=document.querySelector('input:checked').value==='fixed';
  status.textContent='Running';result.replaceChildren();line(result,'p','Starting PostgreSQL and applying the sample migration…');
  try{
    const {scan}=await import('./scan.mjs');const {predicates,drift}=await scan(fixed,read);
    result.replaceChildren();status.textContent=drift?'DRIFT':'MATCH';
    line(result,'p',(fixed?'With tenant fix':'Original policies')+' · '+drift+' of 2 predicates differ');
    for(const p of predicates){
      const block=document.createElement('article');result.append(block);line(block,'b',p.operation+' · public.documents');
      line(block,'code','Installed: '+p.actual);if(p.actual!==p.expected)line(block,'code','Expected: '+p.expected);
    }
    line(result,'p','Own-document checks passed for both tenants.');
  }catch(e){result.replaceChildren();status.textContent='INCOMPLETE';line(result,'p',e.message||'Unable to complete the scan.');}
  finally{button.disabled=fieldset.disabled=false;report.setAttribute('aria-busy','false');}
};
