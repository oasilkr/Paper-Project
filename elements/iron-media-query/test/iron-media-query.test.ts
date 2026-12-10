/** Pruebas de `iron-media-query` en navegador. Se abren con `test/index.html`. */
import '../iron-media-query.js';
import type { IronMediaQuery } from '../iron-media-query.js';
import { count, equal, mountElement, run, settle, test } from '../../test-support/harness.js';

const wide = window.innerWidth;

test('dice si la página cumple la consulta, con o sin paréntesis', async () => {
  const query = await mountElement<IronMediaQuery>('iron-media-query', `<iron-media-query query="min-width: ${wide - 10}px"></iron-media-query>`);
  equal(`${query.queryMatches} ${query.hasAttribute('query-matches')}`, 'true true', 'se cumple');
  query.query = `(min-width: ${wide + 10}px)`;
  await settle(query);
  equal(`${query.queryMatches} ${query.hasAttribute('query-matches')}`, 'false false', 'ya no');
  equal(getComputedStyle(query).display, 'none', 'invisible');
});

test('full: la consulta completa', async () => {
  const query = await mountElement<IronMediaQuery>('iron-media-query', '<iron-media-query full query="screen and (min-width: 1px)"></iron-media-query>');
  equal(query.queryMatches, true, 'screen and…');
});

test('avisa al cambiar, y no avisa si no cambia', async () => {
  const query = await mountElement<IronMediaQuery>('iron-media-query', `<iron-media-query query="min-width: ${wide + 10}px"></iron-media-query>`);
  const changes = count(query, 'query-matches-changed');
  query.query = `min-width: ${wide + 20}px`;
  await settle(query);
  equal(changes(), 0, 'sigue sin cumplirse');
  query.query = 'min-width: 1px';
  await settle(query);
  equal(changes(), 1, 'ahora sí');
});

test('al salir de la página deja de escuchar; al volver, consulta de nuevo', async () => {
  const query = await mountElement<IronMediaQuery>('iron-media-query', '<iron-media-query query="min-width: 1px"></iron-media-query>');
  const parent = query.parentElement!;
  query.remove();
  query.query = `min-width: ${wide + 10}px`;
  await settle(query);
  equal(query.queryMatches, true, 'fuera no consulta');
  parent.append(query);
  await settle(query);
  equal(query.queryMatches, false, 'dentro sí');
});

await run();
