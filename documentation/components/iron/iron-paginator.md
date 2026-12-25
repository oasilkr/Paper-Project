Lleva la cuenta de en qué página se está y trae la que toca, desde JavaScript. Es el motor de `iron-paginate`.

## Cuándo usarlo

En un módulo, para paginar algo que no se dibuja con estos elementos, o para hacer otro control.

| Si hace falta | Es mejor |
| --- | --- |
| Paginar una lista con marcado | `iron-paginate` |
| Los controles ya dibujados | `paper-paginator` |
| Una página de un arreglo, una vez | `paginate()`, de este mismo paquete |

## Uso básico

`paginate()` da una página de una lista y todo lo que se puede decir de ella.

```html demo
<paper-chip id="segunda"></paper-chip>

<script type="module">
  import { paginate } from '@peipers/iron-paginator';
  import '@peipers/paper-chip';

  const { items, info } = paginate(['Faro', 'Puerto', 'Playa', 'Museo', 'Parque'], 2, 2);
  const texto = `${items.join(' y ')}: ${info.from} a ${info.to} de ${info.total}`;
  document.getElementById('segunda').textContent = texto;
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, 'Playa y Museo: 3 a 4 de 5', 'la segunda página');
```

## Configuración

`new Paginator(fuente, opciones)` va de una página a otra. La fuente dice de dónde salen los datos:

| Fuente | Para |
| --- | --- |
| `arraySource(lista)` | Una lista que ya está |
| `fetchSource({ url })` | Un servidor que responde JSON |
| `iterableSource(iterable)` | Un generador, también asíncrono |
| Una función | Cualquier otra cosa: recibe `page`, `pageSize`, `offset`, `cursor` y `signal` |

| Opción | Qué hace |
| --- | --- |
| `pageSize` | Cuántos por página: 10 |
| `cursor` | Va por cursores, en vez de por números |
| `append` | `loadMore()` suma en vez de cambiar |
| `cache` | Recuerda las que ya trajo: sí |
| `prefetch` | Trae la siguiente por adelantado |
| `siblings`, `boundaries` | Cuántos números hay en `pages` |

## Entrada y salida

Una fuente devuelve los elementos, o un objeto con `items` y, si se sabe, `total`, `nextCursor` o `hasNext`. Puede ser una promesa.

`subscribe()` avisa de cada cambio con `items` e `info`. En `info` están `page`, `pageCount`, `total`, `from`, `to`, `hasNext`, `hasPrevious`, `loading`, `error` y `pages`.

## Ejemplos

### Ir y volver

```html demo
<paper-button id="atras">Anterior</paper-button>
<paper-chip id="pagina-actual"></paper-chip>
<paper-button id="adelante">Siguiente</paper-button>

<script type="module">
  import { Paginator, arraySource } from '@peipers/iron-paginator';
  import '@peipers/paper-button';

  const atras = document.getElementById('atras');
  const adelante = document.getElementById('adelante');
  const lista = new Paginator(arraySource(['Ana', 'Bruno', 'Carla']), { pageSize: 1 });
  lista.subscribe(({ items, info }) => {
    document.getElementById('pagina-actual').textContent = items.join();
    atras.disabled = !info.hasPrevious;
    adelante.disabled = !info.hasNext;
  });
  atras.addEventListener('click', () => lista.previous());
  adelante.addEventListener('click', () => lista.next());
  lista.goTo(1);
</script>
```

```js check
const actual = () => stage.querySelector('paper-chip').textContent;
const [atras, adelante] = stage.querySelectorAll('paper-button');
equal(actual(), 'Ana', 'la primera');
adelante.click();
adelante.click();
equal(actual(), 'Carla', 'la última');
equal(adelante.disabled, true, 'no hay más');
atras.click();
equal(actual(), 'Bruno', 'y vuelve');
```

### Una fuente propia

```html demo
<paper-chip id="dias"></paper-chip>

<script type="module">
  import { Paginator } from '@peipers/iron-paginator';

  const semanas = async ({ offset, limit }) => ({
    items: Array.from({ length: limit }, (_, n) => offset + n + 1),
    hasNext: true,
  });
  const lista = new Paginator(semanas, { pageSize: 7 });
  lista.subscribe(({ items, info }) => {
    if (info.loading) return;
    document.getElementById('dias').textContent = `Días ${items.at(0)} a ${items.at(-1)}`;
  });
  lista.goTo(3);
</script>
```

```js check
await until(() => stage.querySelector('paper-chip').textContent === 'Días 15 a 21', 'la tercera semana');
```

### Los números de los botones

`pageWindow()` dice cuáles enseñar. Un `null` es un hueco.

```html demo
<paper-chip id="numeros"></paper-chip>

<script type="module">
  import { pageWindow } from '@peipers/iron-paginator';

  const numeros = pageWindow(7, 20).map((n) => n ?? '…');
  document.getElementById('numeros').textContent = numeros.join(' ');
</script>
```

```js check
equal(stage.querySelector('paper-chip').textContent, '1 … 6 7 8 … 20', 'con dos huecos');
```

## Casos límite

- **Dos cambios seguidos.** El segundo cancela la petición del primero.
- **No se sabe el total.** `total` y `pageCount` son `null`. Una página que llega incompleta es la última.
- **Una página que no existe.** Va a la última, si se sabe cuál es.
- **Cambia `pageSize`.** Sigue a la vista el primero que se veía.

## Errores

Si la fuente falla se queda lo que había, y el error está en `info.error`. Con cursores no se puede saltar a una página suelta: `goTo()` rechaza la promesa.

## Complejidad

Con una lista, cada página copia solo los suyos. Con un servidor, una petición por página. Las que ya trajo quedan en memoria hasta `reset()` o `setSource()`, o con `cache: false`.

## Limitaciones

- No dibuja nada ni escucha botones.
- `fetchSource()` solo entiende JSON.
