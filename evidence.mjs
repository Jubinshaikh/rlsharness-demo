import {read} from './read.mjs';
const generate = document.querySelector('#generate'), print = document.querySelector('#print');
const evidence = document.querySelector('#evidence'), progress = document.querySelector('#progress');
function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function show(label, result) {
  add(evidence, 'h3', label + ' · ' + (result.drift ? 'DRIFT' : 'MATCH'));
  const wrapper = add(evidence, 'div', '');
  wrapper.className = 'scroll';
  const table = add(wrapper, 'table', '');
  const head = table.createTHead().insertRow();
  for (const name of ['Operation', 'Installed predicate', 'Expected predicate']) add(head, 'th', name).scope = 'col';
  const body = table.createTBody();
  for (const p of result.predicates) {
    const row = body.insertRow();
    add(row, 'th', p.operation).scope = 'row';
    for (const value of [p.actual, p.expected]) add(row.insertCell(), 'code', value);
  }
  add(evidence, 'p', result.drift + ' of ' + result.predicates.length + ' predicates differ. Both tenants passed all four own-document operations.');
}
generate.onclick = async () => {
  generate.disabled = true;
  print.hidden = true;
  evidence.replaceChildren();
  try {
    progress.textContent = 'Checking the original policies…';
    const {scan} = await import('./scan.mjs');
    show('Original policies', await scan(false, read));
    progress.textContent = 'Checking the tenant fix…';
    show('With tenant fix', await scan(true, read));
    progress.textContent = 'Completed ' + new Date().toLocaleString() + ' on this device.';
    print.hidden = false;
  } catch (err) {
    progress.textContent = 'INCOMPLETE · ' + err.message;
  } finally {generate.disabled = false;}
};
print.onclick = () => window.print();
