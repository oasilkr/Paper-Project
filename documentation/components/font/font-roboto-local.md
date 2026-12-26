La letra de Paper, Roboto, con sus archivos dentro del paquete: no se pide nada a otro sitio. Trae también Roboto Mono.

## Cuándo usarlo

En cualquier página con Paper. Sin ella los componentes se ven con la letra del sistema.

| Si | Es mejor |
| --- | --- |
| No quiere servir los archivos usted | `font-roboto`, que los pide a Google |
| Ya tiene Roboto en la página | Nada: los componentes la usan |

## Uso básico

Se importa una vez, y ya. Los componentes de Paper la piden solos; para el texto de la página, póngala en su CSS.

```html demo
<p class="con-roboto">El pedido llega el jueves.</p>
<p class="con-mono">PED-1042</p>

<style>
  .con-roboto { font-family: Roboto, sans-serif; }
  .con-mono { font-family: "Roboto Mono", monospace; }
</style>

<script type="module">
  import '@peipers/font-roboto-local';
</script>
```

```js check
await document.fonts.load('16px Roboto');
equal(document.fonts.check('16px Roboto'), true, 'cargada');
equal(document.querySelectorAll('style[data-font-roboto-local]').length, 1, 'una vez');
```

## Entrada y salida

| Letra | Gruesos | Cursiva |
| --- | --- | --- |
| Roboto | 100, 300, 400, 500, 700 y 900 | Todos |
| Roboto Mono | 100, 300, 400, 500 y 700 | Todos |

Los archivos ocupan 3,1 MB, pero el navegador solo baja los gruesos que se usan. Mientras llegan, el texto se ve con otra letra.

## Ejemplos

### Los gruesos

```html demo
<div class="gruesos">
  <span style="font-weight: 300">Fina</span>
  <span>Normal</span>
  <span style="font-weight: 500">Media</span>
  <span style="font-weight: 700">Negrita</span>
  <span style="font-style: italic">Cursiva</span>
</div>

<style>
  .gruesos { display: flex; flex-wrap: wrap; gap: 24px; font: 24px Roboto, sans-serif; }
</style>
```

```js check
await document.fonts.load('300 24px Roboto');
const [fina, normal] = stage.querySelectorAll('span');
equal(getComputedStyle(fina).fontWeight, '300', 'la fina');
equal(getComputedStyle(normal).fontWeight, '400', 'la normal');
```

## Casos límite

- **Se importa dos veces.** Se pone una.
- **Dentro de un shadow DOM.** Vale: las letras son de toda la página.
- **Con un empaquetador.** Vite y webpack encuentran los archivos y los copian.

## Diferencias con Polymer

Hace lo de `@polymer/font-roboto-local` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| El texto no se veía hasta que llegaba la letra | Se ve con otra mientras tanto |

## Limitaciones

- Roboto es de Google, con licencia Apache 2.0. Su texto va con los archivos: no lo quite.
- Los archivos son TTF, que pesan más que WOFF2.
