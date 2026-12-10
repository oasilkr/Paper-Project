/** Pruebas de `font-roboto` en navegador. Se abren con `test/index.html`. Sin pedir nada a Google. */
import { equal, run, test } from '../../test-support/harness.js';

window.polymerSkipLoadingFontRoboto = true;
const { ROBOTO_STYLESHEET, loadRoboto } = await import('../roboto.js');

test('con polymerSkipLoadingFontRoboto no carga nada', async () => {
  equal(document.head.querySelector(`link[href="${ROBOTO_STYLESHEET}"]`), null, 'sin enlace');
});

test('loadRoboto pone el enlace de Google una vez', async () => {
  const other = document.implementation.createHTMLDocument('otro');
  const link = loadRoboto(other);
  equal(`${link.rel} ${link.crossOrigin} ${link.href === ROBOTO_STYLESHEET}`, 'stylesheet anonymous true', 'enlace');
  equal(loadRoboto(other) === link && other.head.querySelectorAll('link').length === 1, true, 'no se repite');
  equal(
    ROBOTO_STYLESHEET.endsWith('Roboto+Mono:400,700|Roboto:400,300,300italic,400italic,500,500italic,700,700italic'),
    true,
    'las caras del original',
  );
});

await run();
