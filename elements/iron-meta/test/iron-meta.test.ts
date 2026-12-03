import { IronMeta, type IronMetaElement } from '../iron-meta.js';
import { equal, fixture, mountElement, run, settle, test } from '../../test-support/harness.js';

const mount = (markup: string) => mountElement<IronMetaElement>('iron-meta', markup);

test('registra desde el marcado y se lee desde la clase', async () => {
  const element = await mount('<iron-meta key="info" value="foo/bar"></iron-meta>');
  equal(new IronMeta({ key: 'info' }).value, 'foo/bar', 'valor');
  equal(element.hidden, true, 'oculto');
  equal(getComputedStyle(element).display, 'none', 'display');
});

test('queda registrado nada más montarlo', async () => {
  fixture.innerHTML = '<iron-meta type="ya" key="a" value="1"></iron-meta>';
  equal(new IronMeta({ type: 'ya' }).byKey('a'), '1', 'sin esperar');
});

test('sin value lee lo registrado; los tipos no se mezclan', async () => {
  new IronMeta({ type: 't1', key: 'a', value: 'uno' });
  new IronMeta({ type: 't2', key: 'a', value: 'dos' });
  const element = await mount('<iron-meta type="t1" key="a"></iron-meta>');
  equal(element.value, 'uno', 'leído');
  equal(element.byKey('a'), 'uno', 'byKey');
  new IronMeta({ type: 't1', key: 'b', value: 'tres' });
  equal(element.list.join(), 'uno,tres', 'lista');
  equal(new IronMeta({ type: 'nada' }).list.length, 0, 'tipo vacío');
});

test('cambiar la clave de un lector no copia el valor', async () => {
  new IronMeta({ type: 'lector', key: 'a', value: 'A' });
  const element = await mount('<iron-meta type="lector" key="a"></iron-meta>');
  element.key = 'b';
  await settle(element);
  equal(element.value, undefined, 'valor');
  equal(new IronMeta({ type: 'lector' }).list.join(), 'A', 'registro intacto');
});

test('cambiar value actualiza el registro; null lo borra', async () => {
  const element = await mount('<iron-meta type="w" key="a" value="1"></iron-meta>');
  const seen: unknown[] = [];
  element.addEventListener('value-changed', (event) => seen.push((event as CustomEvent).detail.value));
  element.value = '2';
  await settle(element);
  equal(new IronMeta({ type: 'w' }).byKey('a'), '2', 'actualizado');
  element.value = null;
  await settle(element);
  equal(new IronMeta({ type: 'w' }).list.length, 0, 'borrado');
  equal(seen.join(), '2,', 'eventos');
});

test('self registra el propio elemento', async () => {
  const element = await mount('<iron-meta type="s" key="yo" self></iron-meta>');
  equal(new IronMeta({ type: 's' }).byKey('yo'), element, 'elemento');
});

test('la clase sin clave no registra nada', async () => {
  const meta = new IronMeta({ type: 'sin' });
  meta.value = 'x';
  equal(meta.value, undefined, 'valor');
  equal(meta.list.length, 0, 'lista');
});

await run();
