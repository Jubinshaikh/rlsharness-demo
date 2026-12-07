import {read} from './read.mjs';
const state = document.querySelector('#rows-state');
let db;
try {
  const {PGlite} = await import('./engine/index.js');
  db = await PGlite.create();
  await db.exec(await read('schema.sql'));
  const {rows} = await db.query('SELECT id, tenant_id, title FROM public.documents ORDER BY id');
  for (const row of rows) {
    const tr = document.querySelector('#rows').insertRow();
    for (const value of [row.id, row.tenant_id, row.title]) tr.insertCell().textContent = value;
  }
  state.textContent = rows.length + ' synthetic documents loaded.';
} catch (err) {
  state.textContent = 'Dataset unavailable. ' + err.message;
} finally {
  if (db) await db.close();
}
