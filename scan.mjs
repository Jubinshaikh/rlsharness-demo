import {PGlite} from './engine/index.js';
export async function scan(fixed,read){
  const db=await PGlite.create();
  try {
    await db.exec(await read('schema.sql'));
    if(fixed) await db.exec(await read('fix.sql'));
    await db.exec(await read('own-access.sql'));
    const catalog=(await db.query(await read('catalog.sql'))).rows[0].snapshot;
    const contract=JSON.parse(await read('contract.json'));
    const table=doc=>doc.tables.find(t=>t.name==='documents');
    const predicates=['documents_read','documents_edit'].map(name=>{
      const rule=doc=>table(doc).policies.find(p=>p.name===name);
      const expected=rule(contract), actual=rule(catalog);
      if(!expected || !actual) throw new Error('A required sample policy is missing.');
      return {name,operation:actual.operation,expected:expected.using,actual:actual.using};
    });
    return {predicates,drift:predicates.filter(p=>p.expected!==p.actual).length};
  } finally {await db.close();}
}
