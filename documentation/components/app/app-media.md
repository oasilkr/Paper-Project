La cámara y el micrófono en piezas que se unen con `from`: elegir el aparato, encenderlo, verlo, dibujar el sonido, grabar y hacer fotos.

## Demostración

Marque `active`. El navegador le pedirá permiso; nada sale de esta página.

```html playground active video audio --app-media-video-background --app-media-waveform-background-color --app-media-waveform-foreground-color --app-media-waveform-stroke-width
<app-media-stream id="camara" video audio></app-media-stream>
<app-media-audio id="sonido" from="camara"></app-media-audio>
<div class="visor">
  <app-media-video from="camara" autoplay muted mirror></app-media-video>
</div>
<app-media-waveform from="sonido" active></app-media-waveform>

<style>
  .visor { height: 200px; }
</style>
```

Con la cámara encendida, cambie cómo se ve:

```html playground contain mirror
<div class="visor">
  <app-media-video from="camara" autoplay muted></app-media-video>
</div>
```

## Cuándo usarlo

| Pieza | Para |
| --- | --- |
| `app-media-stream` | Encender la cámara, el micrófono o los dos |
| `app-media-devices` | Saber cuáles hay y elegir uno |
| `app-media-video` | Ver la cámara, o lo grabado |
| `app-media-audio` y `app-media-waveform` | Dibujar el sonido |
| `app-media-recorder` | Grabar |
| `app-media-image-capture` | Hacer una foto |

| Si hace falta | Es mejor |
| --- | --- |
| Un vídeo con sus mandos | `<video controls>` |
| Que la persona suba una foto ya hecha | `<input type="file" accept="image/*">` |
| Mostrar una imagen | `iron-image` |

## Uso básico

`active` enciende y apaga. Póngalo cuando la persona lo pida, no al cargar la página: así entiende por qué se le pide permiso.

```html demo
<app-media-stream id="basica" video></app-media-stream>
<div class="cuadro">
  <app-media-video from="basica" autoplay muted mirror></app-media-video>
</div>
<paper-toggle-button id="enciende">Cámara</paper-toggle-button>

<style>
  .cuadro { height: 180px; margin-bottom: 16px; }
</style>

<script type="module">
  import '@peipers/app-media';
  import '@peipers/paper-toggle-button';

  const camara = document.getElementById('basica');
  document.getElementById('enciende').addEventListener('change', (event) => {
    camara.active = event.target.checked;
  });
</script>
```

```js check
const { mediaDevices } = navigator;
const lienzo = document.createElement('canvas');
lienzo.getContext('2d').fillRect(0, 0, 10, 10);
mediaDevices.getUserMedia = async () => lienzo.captureStream(20);
const camara = stage.querySelector('app-media-stream');
const boton = stage.querySelector('paper-toggle-button');
boton.click();
await until(() => camara.stream, 'encendida');
const [pista] = camara.stream.getTracks();
const visor = stage.querySelector('app-media-video');
equal(visor.source, camara.stream, 'se ve');
boton.click();
await until(() => !camara.stream, 'apagada');
equal(pista.readyState, 'ended', 'de verdad');
delete mediaDevices.getUserMedia;
```

Con `mirror` la persona se ve como en un espejo. Quítelo con la cámara de atrás.

## Ejemplos

### Elegir la cámara

`app-media-devices` elige la primera. Cambiarla no apaga nada: el flujo pasa a la otra.

```html demo
<app-media-devices id="lista-camaras" kind="videoinput"></app-media-devices>
<app-media-stream id="elegida" from="lista-camaras"></app-media-stream>
<paper-button id="otra-camara" raised>Otra cámara</paper-button>

<script type="module">
  import '@peipers/app-media';
  import '@peipers/paper-button';

  document.getElementById('otra-camara').addEventListener('click', () => {
    document.getElementById('lista-camaras').selectNextDevice();
  });
</script>
```

```js check
const { mediaDevices } = navigator;
const aparatos = ['delante', 'detras'].map((deviceId) => {
  return { deviceId, kind: 'videoinput', label: deviceId };
});
mediaDevices.enumerateDevices = async () => aparatos;
const lista = stage.querySelector('app-media-devices');
await lista.refresh();
const flujo = stage.querySelector('app-media-stream');
await until(() => flujo.videoDevice === aparatos[0], 'la primera');
stage.querySelector('paper-button').click();
await until(() => flujo.videoDevice === aparatos[1], 'la otra');
delete mediaDevices.enumerateDevices;
```

El nombre de cada aparato (`label`) está vacío hasta que hay permiso. Llame a `refresh()` cuando llegue el primer flujo.

### Grabar y ver lo grabado

`duration` para sola. El vídeo toma la grabación al acabar.

```html demo
<app-media-stream id="toma" video audio></app-media-stream>
<app-media-recorder id="grabadora" from="toma" duration="3000"></app-media-recorder>
<div class="cuadro">
  <app-media-video id="grabado" from="grabadora" autoplay loop muted></app-media-video>
</div>
<paper-button id="graba" raised>Grabar 3 segundos</paper-button>

<script type="module">
  import '@peipers/app-media';
  import '@peipers/paper-button';

  const toma = document.getElementById('toma');
  const grabadora = document.getElementById('grabadora');
  document.getElementById('graba').addEventListener('click', () => {
    toma.active = true;
  });
  grabadora.addEventListener('recorder-changed', () => grabadora.start());
  grabadora.addEventListener('app-media-recorder-stopped', () => {
    toma.active = false;
  });
</script>
```

```js check
const { mediaDevices } = navigator;
const lienzo = document.createElement('canvas');
const pincel = lienzo.getContext('2d');
const pinta = setInterval(() => pincel.fillRect(0, 0, Math.random() * 99, 9), 30);
mediaDevices.getUserMedia = async () => lienzo.captureStream(20);
const grabadora = stage.querySelector('app-media-recorder');
grabadora.duration = 200;
stage.querySelector('paper-button').click();
await until(() => grabadora.data?.size, 'grabado', 15000);
clearInterval(pinta);
equal(stage.querySelector('app-media-video').source, grabadora.data, 'y a la vista');
await until(() => !stage.querySelector('app-media-stream').active, 'apagada');
delete mediaDevices.getUserMedia;
```

Para enviarlo según se graba, sin esperar al final, escuche `app-media-recorder-chunk` y ponga `disable-blob-cache`.

### Hacer una foto

`for` pone la foto en una imagen.

```html demo
<app-media-stream id="retrato" video></app-media-stream>
<app-media-image-capture id="disparador" from="retrato" for="foto">
</app-media-image-capture>
<iron-image id="foto" class="foto" sizing="contain" alt="Su foto"></iron-image>
<paper-button id="dispara" raised>Hacer una foto</paper-button>

<style>
  .foto { display: block; width: 100%; height: 160px; background: #eee; }
</style>

<script type="module">
  import '@peipers/app-media';
  import '@peipers/iron-image';
  import '@peipers/paper-button';

  const retrato = document.getElementById('retrato');
  const disparador = document.getElementById('disparador');
  document.getElementById('dispara').addEventListener('click', () => {
    retrato.active = true;
  });
  disparador.addEventListener('image-capture-changed', async () => {
    if (!disparador.imageCapture) return;
    await disparador.takePhoto();
    retrato.active = false;
  });
</script>
```

```js check
const { mediaDevices } = navigator;
const lienzo = document.createElement('canvas');
const pincel = lienzo.getContext('2d');
const pinta = setInterval(() => pincel.fillRect(0, 0, Math.random() * 99, 9), 30);
mediaDevices.getUserMedia = async () => lienzo.captureStream(20);
stage.querySelector('paper-button').click();
const foto = stage.querySelector('iron-image');
await until(() => foto.src?.startsWith('blob:'), 'la foto', 15000);
clearInterval(pinta);
await until(() => !stage.querySelector('app-media-stream').active, 'apagada');
delete mediaDevices.getUserMedia;
```

### Si no hay permiso

La persona puede negarse, o no tener cámara. Dígaselo y ofrezca otro camino.

```html demo
<app-media-stream id="negada" video></app-media-stream>
<paper-button id="prueba-permiso" raised>Usar la cámara</paper-button>
<paper-toast id="sin-camara" text="Sin cámara. Puede subir una foto."></paper-toast>

<script type="module">
  import '@peipers/app-media';
  import '@peipers/paper-button';
  import '@peipers/paper-toast';

  const negada = document.getElementById('negada');
  document.getElementById('prueba-permiso').addEventListener('click', () => {
    negada.active = true;
  });
  negada.addEventListener('media-stream-error', () => {
    negada.active = false;
    document.getElementById('sin-camara').open();
  });
</script>
```

```js check
const { mediaDevices } = navigator;
mediaDevices.getUserMedia = async () => {
  throw new DOMException('No', 'NotAllowedError');
};
const aviso = document.getElementById('sin-camara');
stage.querySelector('paper-button').click();
await until(() => aviso.opened, 'se dice');
equal(stage.querySelector('app-media-stream').active, false, 'y queda apagada');
aviso.close();
await until(() => !aviso.offsetHeight, 'cerrado');
delete mediaDevices.getUserMedia;
```

### El sonido de una canción

`source` admite también un `<audio>` o un `<video>`. Se sigue oyendo.

```html demo
<audio id="cancion" controls></audio>
<app-media-audio id="escucha"></app-media-audio>
<app-media-waveform from="escucha" active></app-media-waveform>

<script type="module">
  import '@peipers/app-media';

  document.getElementById('escucha').source = document.getElementById('cancion');
</script>
```

```js check
const escucha = stage.querySelector('app-media-audio');
await until(() => escucha.sourceNode, 'conectado');
equal(stage.querySelector('app-media-waveform').analyser, escucha.analyser, 'dibuja');
```

## Anatomía

```html anatomy
<app-media-waveform style="width: 240px; height: 80px" active></app-media-waveform>
```

```js anatomy
const onda = document.querySelector('app-media-waveform');
onda.analyser = {
  frequencyBinCount: 120,
  getByteTimeDomainData: (datos) => {
    datos.forEach((_, i) => (datos[i] = 128 + 70 * Math.sin(i / 6)));
  },
};
```

1. **Fondo** (`:host`, izquierda): de 32 px de alto como poco. El color es `--app-media-waveform-background-color`.
2. **Onda** (`path`, abajo): el sonido de cada instante, de lado a lado.

De las otras piezas solo se ve `app-media-video`, que es un vídeo recortado a su caja.

## Estructura interna

```html structure app-media-video
<video id="videoElement" part="video"></video>
```

```html structure app-media-waveform
<svg id="svg"><path id="path" part="path"></path></svg>
```

`app-media-stream`, `app-media-devices`, `app-media-audio`, `app-media-recorder` y `app-media-image-capture` no se ven ni tienen nada dentro.

## Estilos internos

El vídeo llena su caja. Déle alto a la caja, o al elemento:

<!-- css app-media-video :host -->

<!-- css app-media-waveform path -->

## Personalización

Los colores son variables. La caja, CSS corriente.

```html demo
<app-media-waveform class="nocturna"></app-media-waveform>

<style>
  .nocturna {
    height: 64px;
    border-radius: 2px;
    --app-media-waveform-background-color: #263238;
    --app-media-waveform-foreground-color: #80cbc4;
    --app-media-waveform-stroke-width: 3px;
  }
</style>
```

```js check
const onda = stage.querySelector('app-media-waveform');
await settle(onda);
equal(getComputedStyle(onda).backgroundColor, 'rgb(38, 50, 56)', 'el fondo');
const linea = getComputedStyle(onda.shadowRoot.querySelector('path'));
equal(linea.strokeWidth, '3px', 'el grosor');
```

## Estados

| Estado | Qué lo activa | Qué cambia a la vista | Propiedades y eventos | Qué se anuncia |
| --- | --- | --- | --- | --- |
| Apagado | Quitar `active` | El fondo del vídeo, negro | `stream` es `null`, `stream-changed` | Nada |
| Encendido | `active`, con permiso | La imagen; el navegador pone su señal | `stream`, `stream-changed` | Nada |
| Sin permiso | La persona se niega, o no hay aparato | Nada | `media-stream-error` | Nada: dígalo usted |
| Grabando | `recording` o `start()` | Nada | `recording`, `elapsed`, `recording-changed` | Nada: dígalo usted |
| Grabado | `stop()` o `duration` | El vídeo unido con `from` | `data`, `data-changed` | Nada |

## Accesibilidad

- **Mandos.** Las piezas no traen ninguno. Póngalos con `paper-button`, `paper-icon-button` o `paper-toggle-button`, que ya se manejan con el teclado.
- **Avisos.** Que se está grabando debe verse y oírse: use `paper-toast` o `iron-a11y-announcer`.
- **La onda es un adorno.** No se anuncia. Si dice algo, dígalo también con texto.
- **Vídeos.** Lo grabado no lleva subtítulos. Si lo va a publicar, añádalos.
- **Movimiento.** No ponga `autoplay` con `loop` sin una manera de pararlo.

## Encaja con

- `iron-image`: enseña la foto con `for`. <!-- prueba: app-media-image-capture: foto y fotograma, y la foto en una imagen -->
- Sus propias piezas: el vídeo toma la cámara o la grabación. <!-- prueba: app-media-recorder: graba, para sola con duration y deja un Blob -->
- `app-media-waveform`: dibuja lo que pasa por `app-media-audio`. <!-- prueba: app-media-audio y app-media-waveform: el sonido se dibuja -->

## Dependencias

- `iron-behaviors`: unir unas piezas con otras por su `id`.
- `iron-resizable-behavior`: volver a medir el vídeo y la onda.

## Diferencias con Polymer

Hace lo de `@polymer/app-media` 3. Cambia esto:

| En Polymer | Aquí |
| --- | --- |
| Al quitar `active` la cámara seguía encendida | Se apaga |
| Las piezas se unían con enlaces de datos | Con `from` y `for` |
| Un `<audio>` conectado a `app-media-audio` quedaba mudo | Se sigue oyendo |
| Dos piezas no podían escuchar el mismo `<audio>` | Pueden |
| Volver a empezar una grabación dejaba vacía la nueva | Cada una guarda lo suyo |
| La lista de aparatos no se enteraba de los nuevos | Se rehace sola |
| Sin la API Image Capture no hacía fotos | Copia el fotograma |

## Limitaciones

- El navegador solo da la cámara en páginas `https` o en `localhost`.
- El formato de la grabación es `video/webm` o `audio/webm`. Donde no se admita, el navegador usa el suyo y `mimeType` no lo dice.
- Un `<audio>` de otro sitio, sin permiso CORS, se conecta pero no suena.
- Los ajustes de la cámara, como `zoom`, dependen del aparato: lo que no admite no se aplica.
