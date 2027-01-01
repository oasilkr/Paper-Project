Diez movimientos listos para usar: un botón que se convierte en panel, una onda que descubre otra vista, tarjetas que se juntan en una. Cada uno es una etiqueta que envuelve lo que usted ya tiene.

## Demostración

Pulse el botón redondo. Se cierra con «Cancelar» o con Escape.

```html playground duration no-escape
<paper-card heading="Martes 18" style="width: 320px">
  <xenon-reveal>
    <paper-fab slot="trigger" icon="add" aria-label="Añadir una alarma"></paper-fab>
    <paper-listbox style="padding-top: 24px" aria-label="Alarmas">
      <paper-item>06:30</paper-item>
      <paper-item>09:30</paper-item>
      <paper-item>15:30</paper-item>
    </paper-listbox>
    <div slot="panel" style="padding: 16px">
      <h3>Nueva alarma</h3>
      <paper-button reveal-dismiss>Cancelar</paper-button>
    </div>
  </xenon-reveal>
</paper-card>
```

## Cuándo usarlo

Cuando el movimiento cuenta algo: de dónde sale lo que se abre, o qué ha sido de lo que había. Uno por pantalla suele bastar.

| Para | Use |
| --- | --- |
| Que un botón redondo se convierta en el panel que abre | `xenon-reveal` |
| Cambiar de vista con una onda desde donde se pulsa | `xenon-burst` |
| Cambiar de vista y que lo común viaje de una a otra | `xenon-assemble` |
| Que una fila o un botón crezca hasta ser su ficha | `xenon-morph` |
| Que un botón suelte otros | `xenon-fan` |
| Enseñar que algo se está enviando | `xenon-send` |
| Que las filas de una lista caigan al verse | `xenon-cascade` |
| Que cada tarjeta se enderece al bajar hasta ella | `xenon-settle` |
| Ensanchar una columna entre varias | `xenon-widen` |
| Juntar varias tarjetas en una | `xenon-merge` |

| Si | Es mejor |
| --- | --- |
| Se pasa de una página a otra con un fundido o un deslizamiento | `neon-animation` |
| Hay que parar a la persona hasta que responda | `paper-dialog` |
| Se abre y se cierra un trozo de la página | `iron-collapse` |
| La lista tiene miles de filas | `iron-list`, sin animarla |

## Uso básico

`trigger` es el botón y `panel`, en lo que se convierte. Lo demás es lo que se ve cerrado. Un botón con `reveal-dismiss` lo cierra.

```html demo
<xenon-reveal style="margin-top: 32px">
  <paper-fab slot="trigger" icon="add" aria-label="Nota nueva"></paper-fab>
  <p style="margin: 0; padding: 32px 16px">No hay notas.</p>
  <div slot="panel" style="padding: 16px">
    <p>Nota nueva</p>
    <paper-button reveal-dismiss>Cerrar</paper-button>
  </div>
</xenon-reveal>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/iron-icons';
  import '@peipers/paper-button';
  import '@peipers/paper-fab';
</script>
```

```js check
const nota = stage.querySelector('xenon-reveal');
const se_ve = (una) => una.checkVisibility({ visibilityProperty: true });
stage.querySelector('paper-fab').click();
await until(() => nota.opened && !nota.hasAttribute('moving'), 'se abre');
equal(se_ve(stage.querySelector('paper-button')), true, 'el panel');
stage.querySelector('paper-button').click();
await until(() => !nota.opened && !nota.hasAttribute('moving'), 'se cierra');
equal(se_ve(stage.querySelector('p')), true, 'como estaba');
```

`@peipers/xenon-animation` trae los diez. Cada uno se puede importar suelto: `@peipers/xenon-animation/xenon-reveal.js`.

## Ejemplos

### Una onda que descubre otra vista

`burst-to` lleva a la vista de ese número, contando desde 0. El foco va a lo que lleve `burst-focus`.

```html demo
<paper-card style="width: 320px">
  <xenon-burst>
    <div style="padding: 16px">
      <p>Tiene tres mensajes.</p>
      <paper-button raised burst-to="1">Responder</paper-button>
    </div>
    <div style="padding: 16px">
      <paper-input label="Su respuesta" burst-focus></paper-input>
      <paper-button burst-to="0">Volver</paper-button>
    </div>
  </xenon-burst>
</paper-card>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-button';
  import '@peipers/paper-card';
  import '@peipers/paper-input';
</script>
```

```js check
const onda = stage.querySelector('xenon-burst');
stage.querySelector('[burst-to="1"]').click();
await until(() => onda.children[1].checkVisibility({ visibilityProperty: true }), 'la otra vista');
equal(onda.selected, 1, 'elegida');
```

### Piezas que se van y otras que llegan

Dos elementos con el mismo `shared`, uno en cada vista, son la misma pieza: viaja de un sitio al otro. `enter` dice cómo llega cada una de las demás.

```html demo
<paper-card style="width: 320px">
  <xenon-assemble>
    <div style="padding: 16px">
      <paper-avatar shared="ana" name="Ana Mora"></paper-avatar>
      <p enter="slide-left">Ana Mora, de Lugo</p>
      <paper-button raised enter="up" assemble-to="1">Ver su perfil</paper-button>
    </div>
    <div style="padding: 16px; text-align: center">
      <paper-avatar shared="ana" name="Ana Mora" size="96"></paper-avatar>
      <p enter="pop">127 historias</p>
      <paper-button enter="up" assemble-to="0">Volver</paper-button>
    </div>
  </xenon-assemble>
</paper-card>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-avatar';
  import '@peipers/paper-button';
  import '@peipers/paper-card';
</script>
```

```js check
const piezas = stage.querySelector('xenon-assemble');
stage.querySelector('[assemble-to="1"]').click();
await settle(piezas);
await until(() => piezas.selected === 1 && !piezas.querySelector('[leaving]'), 'llegan');
const se_ven = [...piezas.children].map((una) => una.checkVisibility({ visibilityProperty: true }));
equal(se_ven.join(), 'false,true', 'la segunda');
```

### Una fila que crece hasta ser su ficha

`morph-to` lleva el `id` de la vista que abre. Desde una vista se puede abrir otra, y `morph-dismiss` vuelve a la anterior.

```html demo
<paper-card style="width: 320px">
  <xenon-morph style="height: 240px">
    <paper-listbox aria-label="Correos">
      <paper-item morph-to="comida">Comida del domingo</paper-item>
      <paper-item morph-to="fotos">Las fotos del viaje</paper-item>
    </paper-listbox>
    <div slot="view" id="comida" style="padding: 16px">
      <p>Llevo el postre.</p>
      <paper-button morph-dismiss>Volver</paper-button>
    </div>
    <div slot="view" id="fotos" style="padding: 16px">
      <p>Son cuarenta.</p>
      <paper-button morph-dismiss>Volver</paper-button>
    </div>
  </xenon-morph>
</paper-card>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-button';
  import '@peipers/paper-card';
  import '@peipers/paper-item';
  import '@peipers/paper-listbox';
</script>
```

```js check
const correo = stage.querySelector('xenon-morph');
stage.querySelectorAll('paper-item')[1].click();
await until(() => correo.selected === 'fotos' && !correo.hasAttribute('moving'), 'se abre');
stage.querySelector('#fotos paper-button').click();
await until(() => correo.selected === '' && !correo.hasAttribute('moving'), 'vuelve');
equal(stage.querySelector('#fotos').checkVisibility({ visibilityProperty: true }), false, 'cerrada');
```

### Un botón que suelta otros

Salen del ángulo `from` al `to`, en grados y al revés que un reloj: 0 es a la derecha, 90 arriba y 180 a la izquierda.

```html demo
<div style="padding: 88px 16px 16px 120px">
  <xenon-fan distance="72">
    <paper-fab slot="trigger" icon="social:share" aria-label="Compartir"></paper-fab>
    <paper-fab mini icon="mail" aria-label="Por correo"></paper-fab>
    <paper-fab mini icon="link" aria-label="Copiar el enlace"></paper-fab>
    <paper-fab mini icon="print" aria-label="Imprimir"></paper-fab>
  </xenon-fan>
</div>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/iron-icons';
  import '@peipers/iron-icons/social-icons.js';
  import '@peipers/paper-fab';
</script>
```

```js check
const abanico = stage.querySelector('xenon-fan');
const botones = stage.querySelectorAll('paper-fab');
botones[0].click();
await until(() => abanico.opened && !abanico.hasAttribute('moving'), 'se sueltan');
botones[2].click();
await until(() => !abanico.opened && !abanico.hasAttribute('moving'), 'y vuelven al elegir');
equal(botones[2].checkVisibility({ visibilityProperty: true }), false, 'recogidos');
```

### Enviar y esperar la respuesta

Por sí solo, el avión da una vuelta y termina. Con `preventDefault()` en `send` sigue volando hasta que se pone `sent`: así dura lo que tarde su servidor.

```html demo
<xenon-send id="envio" sent-label="Foto enviada"
  style="height: 160px; --xenon-send-trigger-top: 88px">
  <paper-fab slot="trigger" icon="mail" aria-label="Enviar la foto"></paper-fab>
</xenon-send>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/iron-icons';
  import '@peipers/paper-fab';

  const envio = document.getElementById('envio');
  envio.addEventListener('send', async (event) => {
    event.preventDefault();
    await new Promise((listo) => setTimeout(listo, 1500)); // aquí, su petición
    envio.sent = true;
  });
</script>
```

```js check
const envio = stage.querySelector('xenon-send');
stage.querySelector('paper-fab').click();
await until(() => envio.sending, 'vuela');
await until(() => envio.sent && !envio.sending, 'llega');
await until(() => envio.shadowRoot.querySelector('[role=status]').textContent === 'Foto enviada', 'y lo dice');
```

### Una lista que cae

Empieza sola la primera vez que se ve. `play()` la repite.

```html demo
<div style="width: 320px">
  <xenon-cascade id="secciones">
    <paper-listbox aria-label="Secciones">
      <paper-item>Informática</paper-item>
      <paper-item>Papelería</paper-item>
      <paper-item>Jardín</paper-item>
    </paper-listbox>
  </xenon-cascade>
  <paper-button id="otra-vez" raised>Repetir</paper-button>
</div>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-button';
  import '@peipers/paper-item';
  import '@peipers/paper-listbox';

  document.getElementById('otra-vez').addEventListener('click', () => {
    document.getElementById('secciones').play();
  });
</script>
```

```js check
const lista = stage.querySelector('xenon-cascade');
const acaba = count(lista, 'cascade-end');
stage.querySelector('paper-button').click();
await until(() => acaba() >= 1, 'se posa la última');
equal(getComputedStyle(stage.querySelector('paper-item')).opacity, '1', 'a la vista');
```

### Tarjetas que se enderezan al bajar

Cada hijo espera sin verse hasta que se llega a él. Con `repeat` lo hace cada vez que se vuelve a bajar.

```html demo
<div id="historia" tabindex="0" role="region" aria-label="Historia"
  style="height: 200px; overflow: auto">
  <xenon-settle repeat angle="6">
    <paper-card heading="1800" style="width: 60%; margin: 16px">
      <div class="card-content">La pila</div>
    </paper-card>
    <paper-card heading="1827" style="width: 60%; margin: 16px 16px 16px 35%">
      <div class="card-content">La resistencia</div>
    </paper-card>
    <paper-card heading="1831" style="width: 60%; margin: 16px">
      <div class="card-content">La inducción</div>
    </paper-card>
  </xenon-settle>
</div>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-card';
</script>
```

```js check
const historia = stage.querySelector('#historia');
const [primera, , ultima] = stage.querySelectorAll('paper-card');
historia.scrollIntoView({ block: 'center' });
await until(() => primera.hasAttribute('settled'), 'la primera');
equal(ultima.hasAttribute('settled'), false, 'la última espera');
historia.scrollTop = historia.scrollHeight;
await until(() => ultima.hasAttribute('settled'), 'y llega');
```

### Una columna que se ensancha

`widen-toggle` ensancha la columna en la que está. `widen-detail` solo se ve en la ancha, y `widen-scale` dice cuánto crece un texto.

```html demo
<xenon-widen>
  <paper-card style="padding: 8px">
    <paper-button widen-toggle>Lunes</paper-button>
    <div widen-scale="1.5">19°</div>
    <div widen-detail>Lluvia por la tarde</div>
  </paper-card>
  <paper-card style="padding: 8px">
    <paper-button widen-toggle>Martes</paper-button>
    <div widen-scale="1.5">24°</div>
    <div widen-detail>Sol todo el día</div>
  </paper-card>
  <paper-card style="padding: 8px">
    <paper-button widen-toggle>Jueves</paper-button>
    <div widen-scale="1.5">21°</div>
    <div widen-detail>Nubes y viento</div>
  </paper-card>
</xenon-widen>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-button';
  import '@peipers/paper-card';
</script>
```

```js check
const dias = stage.querySelector('xenon-widen');
stage.querySelectorAll('paper-button')[1].click();
await until(() => dias.children[1].offsetWidth > dias.children[0].offsetWidth * 2, 'más del doble');
equal(dias.selected, 1, 'el martes');
```

### Varias tarjetas en una

`merge-toggle`, en una tarjeta o en la hoja, las junta y las separa.

```html demo
<div style="width: 320px">
  <xenon-merge>
    <paper-card style="padding: 8px">
      <paper-button merge-toggle>Juntar</paper-button>
    </paper-card>
    <paper-card style="padding: 16px">Sábado, 22°</paper-card>
    <paper-card style="padding: 16px">Domingo, 21°</paper-card>
    <div slot="result" style="padding: 16px">
      <p>Un fin de semana suave, sin lluvia.</p>
      <paper-button merge-toggle>Por días</paper-button>
    </div>
  </xenon-merge>
</div>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-button';
  import '@peipers/paper-card';
</script>
```

```js check
const tiempo = stage.querySelector('xenon-merge');
const [junta, separa] = stage.querySelectorAll('paper-button');
junta.click();
await until(() => tiempo.merged && !tiempo.hasAttribute('moving'), 'se juntan');
equal(separa.checkVisibility({ visibilityProperty: true }), true, 'la hoja');
```

## Animación

### Cuánto dura cada una

Todas tienen `duration`, en milisegundos. Con más, van más despacio.

| Etiqueta | `duration` de serie | Qué mide |
| --- | --- | --- |
| `xenon-widen` | 320 | Todo el movimiento |
| `xenon-morph` | 380 | Todo el movimiento |
| `xenon-fan` | 420 | Todo el movimiento |
| `xenon-reveal` | 520 | Todo el movimiento |
| `xenon-cascade` | 520 | Lo que tarda cada fila; entre una y otra, `delay` |
| `xenon-settle` | 600 | Lo que tarda cada pieza |
| `xenon-burst` | 700 | La onda, hasta que se desvanece |
| `xenon-assemble` | 1000 | Las que se van y las que llegan |
| `xenon-merge` | 1500 | Juntarse y descubrir la hoja |
| `xenon-send` | 2600 | Una vuelta del avión |

### Los valores de `enter`

Cómo llega una pieza de `xenon-assemble`. Al irse hace lo mismo al revés, salvo donde se dice.

| Valor | La pieza |
| --- | --- |
| `fade` | Aparece. Es lo de serie |
| `left`, `right` | Entra por ese lado y se estira |
| `up` | Sube desde abajo |
| `pop` | Brota de un punto |
| `slide-left`, `slide-right` | Entra y sale entera por ese lado |
| `drop` | Un telón: al irse cae, con una hoja detrás; al volver, sube |
| `fold` | Se pliega hasta quedar en el `shared` que lleva dentro, si la otra vista también lo tiene; si no, hace lo que `up` |
| `unroll` | Se desenrolla desde su borde izquierdo |

### Si se cambia de idea a medias

- `xenon-reveal`, `xenon-morph`, `xenon-fan`, `xenon-widen` y `xenon-merge` vuelven desde donde estén.
- `xenon-burst` y `xenon-assemble` empiezan hacia la última vista elegida.

### De principio a fin

El evento de cambio (`opened-changed`, `selected-changed`, `merged-changed`) sale al empezar, no al acabar. Lo que nace abierto, con el atributo ya puesto, sale abierto: ni se mueve ni avisa. Avisan al acabar `xenon-send`, con `sent-changed`; `xenon-cascade`, con `cascade-end`, y `xenon-settle`, con `settle`, una vez por pieza.

### Menos movimiento

Si la persona pide menos movimiento, todo cambia de golpe: nada viaja, crece ni gira. Los eventos salen igual. No hay que hacer nada.

## Personalización

Los colores de la onda, del velo y de las hojas tienen su variable, y cambian solos con el tema oscuro. El panel de `xenon-reveal` toma los del botón.

```html demo
<paper-card style="width: 320px">
  <xenon-burst duration="1200" style="--xenon-burst-color: #80cbc4">
    <div style="padding: 16px">
      <paper-button raised burst-to="1">Abrir</paper-button>
    </div>
    <div style="padding: 16px">
      <paper-button burst-to="0">Volver</paper-button>
    </div>
  </xenon-burst>
</paper-card>

<script type="module">
  import '@peipers/xenon-animation';
  import '@peipers/paper-button';
  import '@peipers/paper-card';
</script>
```

```js check
const onda = stage.querySelector('xenon-burst').shadowRoot.querySelector('#wave');
equal(getComputedStyle(onda).backgroundColor, 'rgb(128, 203, 196)', 'su color');
```

## Accesibilidad

- **Papel.** Ninguno propio: son envoltorios. `xenon-reveal`, `xenon-fan` y `xenon-widen` ponen `aria-expanded` en su botón. `xenon-send` anuncia `sent-label` al terminar.
- **Teclado.** Todo se abre con el teclado si lo que se pulsa es un botón. Escape vuelve en `xenon-reveal`, `xenon-burst`, `xenon-morph`, `xenon-fan`, `xenon-widen` y `xenon-merge`; con `no-escape`, no. Si dentro hay un menú o un diálogo abierto, el primer Escape es suyo.
- **Foco.** Pasa a lo que se abre y, al volver, a lo que lo abrió. A lo que no se ve no se llega con el tabulador.
- **Movimiento.** Respeta la preferencia del sistema.

## Encaja con

- Unos dentro de otros: cada botón y cada Escape son del suyo. <!-- prueba: uno dentro de otro: cada botón y cada Escape son del suyo -->
- `paper-dropdown-menu`: su Escape cierra el menú, y la vista sigue. <!-- prueba: un menú abierto dentro se cierra con su Escape, y la vista sigue -->
- `paper-listbox`: con una sola lista dentro, `xenon-cascade` mueve sus filas. <!-- prueba: xenon-cascade: empieza al verse, mueve las filas de su lista y play() la repite -->

## Dependencias

- `iron-icon`: el avión y el visto de `xenon-send`.
- `iron-icons`: registrar esos dos dibujos.

## Limitaciones

- `xenon-burst`, `xenon-assemble`, `xenon-reveal` y `xenon-merge` miden siempre lo que su vista más grande, aunque se vea otra.
- `xenon-burst` recorta lo que se sale de él. Dentro de `app-header`, eso alcanza a la lista de un `paper-search`: póngale `overflow: visible`.
- `xenon-morph` no crece con sus vistas: déle el alto que necesiten.
- Dentro del panel de `xenon-reveal`, los campos siguen con los colores de la página, no con los del botón. Si no se leen, póngales los suyos.
- El panel lleva el rosa de serie de `paper-fab`, y un texto pequeño en blanco se lee justo sobre él: 3,3 de contraste. Con texto largo, ponga al botón un fondo más oscuro con `--paper-fab-background`.
- Sin JavaScript, lo que va dentro de `xenon-cascade` y de `xenon-settle` se ve normal, sin animar.
- Con `repeat`, si se salta de golpe al principio de la página, alguna tarjeta puede no repetirse.
