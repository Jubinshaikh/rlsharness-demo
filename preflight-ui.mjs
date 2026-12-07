import {inspect,parseCatalog,limit} from './preflight-core.mjs';
import {sampleCurrent,sampleBaseline} from './sample-exports.mjs';
const el=id=>document.getElementById(id);
const add=(parent,tag,text)=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node};
let last=null, pending=0;
const revisions={current:0,baseline:0};
function invalidate(message='Inputs changed. Run review again.') {
  last=null;el('download').hidden=el('save').hidden=true;el('output').replaceChildren();el('status-line').textContent=message;
}
for(const id of ['current','baseline']) {
  const fileInput=el(id+'-file');
  el(id).oninput=()=>{revisions[id]++;fileInput.value='';invalidate()};
  fileInput.onchange=async()=>{
    const file=fileInput.files[0], revision=++revisions[id];
    el(id).value='';invalidate();if(!file)return;
    pending++;el('review').disabled=true;
    try {
      if(file.size>limit)throw new Error('Use a catalog under 2 MiB.');
      const text=await file.text();
      if(revisions[id]===revision){el(id).value=text;invalidate('File loaded. Run review when ready.');}
    }catch(e){if(revisions[id]===revision)invalidate('INCOMPLETE · '+e.message);}
    finally{pending--;el('review').disabled=!!pending;}
  };
}
function setInputs(current,baseline) {
  for(const id of ['current','baseline']){revisions[id]++;el(id+'-file').value='';}
  el('current').value=current;el('baseline').value=baseline;
}
el('clear').onclick=()=>{setInputs('','');invalidate('Waiting for a catalog.');};
el('sample').onclick=()=>{setInputs(JSON.stringify(sampleCurrent,null,2),JSON.stringify(sampleBaseline,null,2));invalidate('Synthetic sample loaded. Run review to compare the two exports.');};
function list(parent,title,entries,format) {
  add(parent,'h3',title+' ('+entries.length+')');
  if(!entries.length)return;
  const ul=add(parent,'ul','');
  for(const entry of entries.slice(0,100))add(ul,'li',format(entry));
  if(entries.length>100)add(parent,'p','Showing 100 entries. The JSON report includes every entry.');
}
el('review').onclick=()=>{
  invalidate();
  try {
    const current=parseCatalog(el('current').value), text=el('baseline').value.trim();
    const baseline=text?parseCatalog(text):null;
    const report=inspect(current,baseline);
    el('status-line').textContent=report.comparison+' · '+report.tables+' tables · '+report.policies+' policies · '+report.review.length+' review items';
    const out=el('output');
    if(!baseline)add(out,'p','First review. Confirm each policy and grant with the person responsible for access before approving a baseline.');
    if(baseline)list(out,'Baseline differences',report.changes,c=>c.path.join(' / ')+': expected '+JSON.stringify(c.expected)+', observed '+JSON.stringify(c.observed));
    list(out,'Items to review',report.review,r=>r.table+' — '+r.message);
    const inventory=add(out,'details','');add(inventory,'summary','Inspect current tables, policies and privileges');
    const raw=add(inventory,'pre','');
    inventory.ontoggle=()=>{raw.textContent=inventory.open?JSON.stringify(current,null,2):'';};
    last={current,report:{...report,checked_at:new Date().toISOString()}};
    el('download').hidden=el('save').hidden=false;
  }catch(e){invalidate('INCOMPLETE · '+e.message);}
};
function download(filename,value) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
el('download').onclick=()=>{if(last)download('rlsharness-review.json',last.report);};
el('save').onclick=()=>{if(last)download('current-catalog.json',last.current);};
