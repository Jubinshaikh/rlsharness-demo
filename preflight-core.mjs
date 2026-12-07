const privileges = ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'];
const flags = ['superuser','bypass_rls','owner_privileges','schema_usage'];
const roles = ['anon','authenticated'];
export const limit = 2 * 1024 * 1024;
function requireValue(ok, message) { if (!ok) throw new Error(message); }
const name = value => typeof value === 'string' && value.trim().length > 0;
function fields(value, keys, where) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key)),
    'Unexpected or missing fields in '+where+'. Use the catalog query linked above.');
}
function names(list, where, allowed) {
  requireValue(Array.isArray(list) && list.every(x => name(x) && (!allowed || allowed.includes(x))) &&
    new Set(list).size === list.length, 'Invalid or duplicate entries in '+where+'.');
  return [...list].sort();
}
function sortedObjects(list, where, validate) {
  requireValue(Array.isArray(list), 'Expected a list of '+where+'.');
  names(list.map(x => x?.name),where);
  return list.map(validate).sort((a,b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}
function policy(p) {
  fields(p,['name','operation','mode','roles','using','check'],'policy');
  requireValue(['ALL','INSERT','UPDATE','DELETE','SELECT'].includes(p.operation) &&
    ['PERMISSIVE','RESTRICTIVE'].includes(p.mode) &&
    [p.using,p.check].every(x=>x === null || name(x)), 'Invalid policy '+p.name+'.');
  const targets = names(p.roles,'policy roles');
  requireValue(targets.length,'Missing policy roles.');
  return {...p,roles:targets};
}
function table(t) {
  fields(t,['name','rls','force_rls','policies','access'],'table');
  requireValue(typeof t.rls === 'boolean' && typeof t.force_rls === 'boolean','Invalid RLS flags.');
  fields(t.access,roles,'client roles');
  const access = {};
  for (const role of roles) {
    const entry = t.access[role];
    if (entry === null) { access[role] = null; continue; }
    fields(entry,[...flags,'table_privileges'],role);
    requireValue(flags.every(k=>typeof entry[k]==='boolean'),'Invalid role flags for '+role+'.');
    access[role] = {...entry,table_privileges:names(entry.table_privileges,role,privileges)};
  }
  return {...t,access,policies:sortedObjects(t.policies,'policies',policy)};
}
// JSON.parse accepts repeated object keys. Reject ambiguous exports before comparing.
function rejectDuplicateKeys(text) {
  const stack = [];
  const tokens = /"(?:\\.|[^"\\])*"|[{}\[\]:]/g;
  let last = '';
  for (const [token] of text.matchAll(tokens)) {
    if (token === '{' || token === '[') stack.push(new Set());
    else if (token === '}' || token === ']') stack.pop();
    else if (token === ':') {
      const key = JSON.parse(last), keys = stack.at(-1);
      requireValue(!keys.has(key),'Duplicate JSON field: '+key);
      keys.add(key);
    }
    last = token;
  }
}
export function parseCatalog(text) {
  requireValue(typeof text === 'string' && new TextEncoder().encode(text).length <= limit,'Use a catalog under 2 MiB.');
  text = text.trim();
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('Invalid JSON. Paste the snapshot value or select its JSON file.'); }
  rejectDuplicateKeys(text);
  // Supabase SQL Editor can export the single result row as an array.
  if (Array.isArray(raw) && raw.length === 1 && Object.hasOwn(raw[0] ?? {},'snapshot')) raw = raw[0].snapshot;
  if(typeof raw === 'string') {rejectDuplicateKeys(raw); raw=JSON.parse(raw);}
  fields(raw,['version','tables'],'catalog');
  requireValue(raw.version === 2,'This page needs a version 2 catalog. Run the supplied query.');
  return {version:2,tables:sortedObjects(raw.tables,'tables',table)};
}
function compare(expected,current) {
  const differences = [];
  const record = (path,before,after) => differences.push({path,expected:before,observed:after});
  function walk(path,left,right) {
    if (Array.isArray(left) && Array.isArray(right)) {
      if (['tables','policies'].includes(path.at(-1))) {
        const old = new Map(left.map(o=>[o.name,o])), now = new Map(right.map(o=>[o.name,o]));
        for(const key of new Set([...old.keys(),...now.keys()])) {
          if(!old.has(key) || !now.has(key)) record([...path,key,'present'],old.has(key),now.has(key));
          else walk([...path,key],old.get(key),now.get(key));
        }
      } else if(JSON.stringify(left)!==JSON.stringify(right)) record(path,left,right);
    } else if(left && right && typeof left==='object' && typeof right==='object') {
      for(const k of Object.keys(left)) walk([...path,k],left[k],right[k]);
    } else if(left !== right) record(path,left,right);
  }
  walk(['tables'],expected.tables,current.tables);
  return differences;
}
export function inspect(current,baseline) {
  if(baseline) requireValue(baseline.tables.length,'The baseline covers no tables.');
  requireValue(current.tables.length || baseline,'No public tables were exported. Check the database and schema.');
  const review=[];
  for(const t of current.tables) {
    const flag = message => review.push({table:t.name,message});
    if(!t.rls) flag('RLS is disabled. Review whether this table should enforce row policies.');
    if(t.rls && !t.policies.length) flag('RLS is enabled with no policies. Confirm default-deny is intentional.');
    for(const role of roles) {
      const a=t.access[role]; if(!a)continue;
      if(a.superuser || a.bypass_rls) flag(role+' has a superuser or BYPASSRLS flag.');
      if(a.owner_privileges && !t.force_rls) flag(role+' has owner privileges and FORCE RLS is off.');
      if(a.table_privileges.includes('TRUNCATE')) flag(role+' has the table-wide TRUNCATE privilege.');
    }
    for(const p of t.policies) {
      if(p.mode !== 'PERMISSIVE') continue;
      for(const field of ['using','check']) {
        if (/^(?:true|auth\.uid\(\)\s+is\s+not\s+null)$/i.test((p[field]||'').replace(/^\((.*)\)$/,'$1').trim()))
          flag(p.name+' ('+p.operation+') has a broad '+field+' expression. Review whether this access is intentional.');
      }
    }
  }
  const changes=baseline?compare(baseline,current):[];
  return {scope:'public tables, version 2 policy and client-role metadata',tables:current.tables.length,
    policies:current.tables.reduce((n,t)=>n+t.policies.length,0),comparison:baseline?(changes.length?'DRIFT':'MATCH'):'NO BASELINE',
    review,changes};
}
