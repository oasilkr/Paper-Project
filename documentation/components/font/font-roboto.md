La letra de Paper, Roboto, pedida a Google Fonts. Trae también Roboto Mono.

## Cuándo usarlo

| Si | Es mejor |
| --- | --- |
| La página tiene que ir sin conexión, o no debe pedir nada a otros sitios | `font-roboto-local` |
| Ya tiene Roboto en la página | Nada: los componentes la usan |

## Uso básico

Basta con importarlo: `import '@peipers/font-roboto';`. La pide en ese momento.

Para decidir cuándo, por ejemplo después de pedir permiso, se pone antes `polymerSkipLoadingFontRoboto` y se llama a `loadRoboto()`:

```html demo
<paper-button id="pide-letra" raised>Cargar la letra</paper-button>

<script>
  window.polymerSkipLoadingFontRoboto = true;
</script>
<script type="module">
  import { loadRoboto } from '@peipers/font-roboto';
  import '@peipers/paper-button';

  document.getElementById('pide-letra').addEventListener('click', () => loadRoboto());
</script>
```

```js check
await settle(stage.querySelector('paper-button'));
const pedida = document.head.querySelector('link[href*="fonts.googleapis.com"]');
equal(pedida, null, 'no se pide hasta pulsar');
```

## Entrada y salida

| Letra | Gruesos | Cursiva |
| --- | --- | --- |
| Roboto | 300, 400, 500 y 700 | Todos |
| Roboto Mono | 400 y 700 | No |

## Ejemplos

### De dónde viene

`ROBOTO_STYLESHEET` es la dirección que se pide, por si hace falta en una lista de sitios permitidos.

```html demo
<paper-chip id="direccion-letra"></paper-chip>

<script type="module">
  import { ROBOTO_STYLESHEET } from '@peipers/font-roboto';
  import '@peipers/paper-chip';

  const { host } = new URL(ROBOTO_STYLESHEET);
  document.getElementById('direccion-letra').textContent = host;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'fonts.googleapis.com', 'de dónde viene');
```

## Casos límite

- **Sin conexión.** Los componentes se ven con la letra del sistema.
- **Se importa dos veces.** Se pide una.
- **En un `<iframe>`.** Pase su documento: `loadRoboto(marco.contentDocument)`.
- **Una `Content-Security-Policy`.** Tiene que admitir `fonts.googleapis.com` en `style-src` y `fonts.gstatic.com` en `font-src`.

## Diferencias con Polymer

Hace lo de `@polymer/font-roboto` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Solo se cargaba al importarlo | También con `loadRoboto()`, cuando usted diga |

## Limitaciones

- Google recibe la dirección IP de quien visita la página. Según dónde esté su público, puede tener que avisarlo.
- Sin el grueso 900, que sí está en `font-roboto-local`.
