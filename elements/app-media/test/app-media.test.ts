/** Pruebas de `app-media` en navegador, con cámara y micrófono falsos. Se abren con `test/index.html`. */
import { LitElement } from 'lit';
import '../app-media.js';
import '../../iron-image/iron-image.js';
import type {
  AppMediaAudio,
  AppMediaDevices,
  AppMediaImageCapture,
  AppMediaRecorder,
  AppMediaStream,
  AppMediaVideo,
  AppMediaWaveform,
} from '../app-media.js';
import { count, equal, fixture, run, settle, test, until, wait } from '../../test-support/harness.js';

const byId = <T extends HTMLElement>(id: string) => fixture.querySelector<T>(`#${id}`)!;

async function mount(markup: string): Promise<void> {
  fixture.innerHTML = markup;
  for (const element of fixture.querySelectorAll('*')) if (element instanceof LitElement) await settle(element);
}

// Cámara: un canvas que cambia de color. Micrófono: un oscilador.
const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 180 });
const paint = canvas.getContext('2d')!;
let hue = 0;
setInterval(() => {
  paint.fillStyle = `hsl(${(hue += 7) % 360} 70% 50%)`;
  paint.fillRect(0, 0, 320, 180);
}, 30);
const audio = new AudioContext();
const oscillator = audio.createOscillator();
const destination = audio.createMediaStreamDestination();
oscillator.connect(destination);
oscillator.start();

const requests: MediaStreamConstraints[] = [];
let refuse = false;
const media = navigator.mediaDevices;
media.getUserMedia = async (constraints?: MediaStreamConstraints) => {
  requests.push(constraints ?? {});
  if (refuse) throw new DOMException('Permiso denegado', 'NotAllowedError');
  const stream = canvas.captureStream(20);
  if (constraints?.audio) destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track.clone()));
  return stream;
};
const device = (deviceId: string, kind: MediaDeviceKind) => ({ deviceId, kind, label: deviceId, groupId: 'g', toJSON: () => ({}) }) as MediaDeviceInfo;
let devices = [device('cam1', 'videoinput'), device('cam2', 'videoinput'), device('mic1', 'audioinput'), device('alt1', 'audiooutput')];
media.enumerateDevices = async () => devices;

test('app-media-devices: filtra por tipo y elige', async () => {
  await mount('<app-media-devices id="d" kind="videoinput"></app-media-devices>');
  const d = byId<AppMediaDevices>('d');
  await until(() => d.devices.length === 2, 'lista');
  equal(`${d.selectedDevice?.deviceId} ${d.selectedDeviceIndex}`, 'cam1 0', 'el primero');
  d.selectNextDevice();
  equal(d.selectedDevice?.deviceId, 'cam2', 'siguiente');
  d.selectNextDevice();
  equal(d.selectedDevice?.deviceId, 'cam1', 'vuelve al principio');
  d.selectPreviousDevice();
  equal(d.selectedDevice?.deviceId, 'cam2', 'anterior');
  devices = [device('cam0', 'videoinput'), ...devices];
  media.dispatchEvent(new Event('devicechange'));
  await until(() => d.devices.length === 3, 'aparato nuevo');
  equal(d.selectedDevice?.deviceId, 'cam2', 'sigue el mismo');
  devices = devices.slice(1);
  d.kind = 'audio';
  await until(() => d.devices.length === 2, 'otro tipo');
  equal(d.selectedDevice?.deviceId, 'mic1', 'otro tipo: el primero');
});

test('app-media-stream: pide con los aparatos de from y apaga al desactivar', async () => {
  requests.length = 0;
  await mount(`
    <app-media-devices id="c" kind="videoinput"></app-media-devices>
    <app-media-devices id="m" kind="audioinput"></app-media-devices>
    <app-media-stream id="s" from="c m" video-constraints='{"width": 320}'></app-media-stream>`);
  const s = byId<AppMediaStream>('s');
  await until(() => !!s.videoDevice && !!s.audioDevice, 'aparatos');
  await settle(s);
  equal(JSON.stringify(s.constraints), '{"audio":{"deviceId":{"exact":"mic1"}},"video":{"width":320,"deviceId":{"exact":"cam1"}}}', 'restricciones');
  equal(`${requests.length} ${s.stream}`, '0 null', 'sin active no pide');
  const changes = count(s, 'stream-changed');
  s.active = true;
  await until(() => !!s.stream, 'flujo');
  const tracks = s.stream!.getTracks();
  equal(`${tracks.length} ${changes()}`, '2 1', 'imagen y sonido');
  s.active = false;
  await settle(s);
  equal(`${s.stream} ${tracks.every((track) => track.readyState === 'ended')}`, 'null true', 'apagado');
});

test('app-media-stream: video y audio sin aparatos; error sin permiso', async () => {
  requests.length = 0;
  await mount('<app-media-stream id="s" video active></app-media-stream>');
  const s = byId<AppMediaStream>('s');
  await until(() => !!s.stream, 'flujo');
  equal(JSON.stringify(requests[0]), '{"audio":false,"video":{}}', 'cualquiera');
  refuse = true;
  try {
    const errors = count(s, 'media-stream-error');
    s.audio = true;
    await until(() => errors() === 1, 'error');
    equal(s.stream, null, 'sin flujo');
  } finally {
    refuse = false;
  }
  s.remove();
});

test('app-media-video: muestra el flujo, recorta y voltea', async () => {
  await mount(`
    <app-media-stream id="s" video active></app-media-stream>
    <div style="width: 160px; height: 160px"><app-media-video id="v" from="s" autoplay muted mirror></app-media-video></div>`);
  const v = byId<AppMediaVideo>('v');
  await until(() => v.videoElement.videoWidth === 320, 'imagen');
  await until(() => v.sourceRect.width > 0, 'medidas');
  equal(`${v.videoElement.srcObject === byId<AppMediaStream>('s').stream} ${v.videoElement.muted}`, 'true true', 'fuente');
  equal(JSON.stringify(v.sourceRect), '{"left":70,"top":0,"width":180,"height":180}', 'recorte');
  equal(v.videoElement.style.transform, 'scale(-0.888889, 0.888889)', 'voltea');
  v.contain = true;
  await until(() => v.sourceRect.width === 320, 'contain');
  equal(getComputedStyle(v).backgroundColor, 'rgb(0, 0, 0)', 'fondo');
  byId<AppMediaStream>('s').active = false;
});

test('app-media-audio y app-media-waveform: el sonido se dibuja', async () => {
  await mount(`
    <app-media-stream id="s" audio active></app-media-stream>
    <app-media-audio id="a" from="s"></app-media-audio>
    <app-media-waveform id="w" from="a" active style="width: 200px; height: 40px"></app-media-waveform>`);
  const [a, w] = [byId<AppMediaAudio>('a'), byId<AppMediaWaveform>('w')];
  await until(() => !!a.sourceNode, 'nodo');
  equal(`${a.analyser?.fftSize} ${w.analyser === a.analyser} ${w.bufferLength}`, '2048 true 1024', 'analizador');
  const path = w.shadowRoot!.querySelector('path')!;
  await until(() => (path.getAttribute('d') ?? '').split('L').length === 1025, 'onda');
  equal(path.getAttribute('d')!.startsWith('M0,20'), true, 'empieza en medio');
  equal(getComputedStyle(w).backgroundColor, 'rgb(239, 45, 94)', 'color');
  byId<AppMediaStream>('s').active = false;
});

test('app-media-audio: un <audio> se sigue oyendo, y dos piezas pueden escuchar el mismo', async () => {
  await mount('<audio id="cancion"></audio><app-media-audio id="a"></app-media-audio><app-media-audio id="b"></app-media-audio>');
  const [a, b, song] = [byId<AppMediaAudio>('a'), byId<AppMediaAudio>('b'), byId<HTMLAudioElement>('cancion')];
  const outputs: AudioNode[] = [];
  const { connect } = AudioNode.prototype;
  AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
    outputs.push(args[0] as AudioNode);
    return (connect as (...all: unknown[]) => AudioNode).apply(this, args);
  } as typeof connect;
  try {
    a.source = song;
    await settle(a);
    b.source = song;
    await settle(b);
  } finally {
    AudioNode.prototype.connect = connect;
  }
  equal(outputs.filter((one) => one instanceof AudioDestinationNode).length, 1, 'llega a los altavoces, una vez');
  equal(`${outputs.includes(a.analyser!)} ${outputs.includes(b.analyser!)} ${a.analyser !== b.analyser}`, 'true true true', 'y a los dos');
  // Sin un clic de verdad el navegador no lo despierta: se mira que se pida.
  let asked = 0;
  a.context!.resume = async () => void asked++;
  song.dispatchEvent(new Event('play'));
  delete (a.context as Partial<AudioContext>).resume;
  equal(asked, 1, 'al sonar, se pide');
});

test('app-media-recorder: graba, para sola con duration y deja un Blob', async () => {
  await mount(`
    <app-media-stream id="s" video active></app-media-stream>
    <app-media-recorder id="r" from="s" duration="400"></app-media-recorder>
    <app-media-video id="v" from="r"></app-media-video>`);
  const r = byId<AppMediaRecorder>('r');
  await until(() => !!r.recorder, 'grabador');
  equal(r.mimeType, 'video/webm', 'formato');
  const chunks = count(r, 'app-media-recorder-chunk');
  const stopped = count(r, 'app-media-recorder-stopped');
  r.recording = true;
  await settle(r);
  equal(r.recorder!.state, 'recording', 'graba');
  await until(() => stopped() === 1, 'para sola', 15000);
  await settle(r);
  equal(`${r.recording} ${chunks() > 0} ${r.data?.type} ${r.data!.size > 0}`, 'false true video/webm true', 'Blob');
  const v = byId<AppMediaVideo>('v');
  equal(v.source === r.data && v.videoElement.src.startsWith('blob:'), true, 'el vídeo lo reproduce');
  byId<AppMediaStream>('s').active = false;
});

test('app-media-recorder: empezar de nuevo, o en cuanto hay grabador, deja una sola grabación', async () => {
  await mount('<app-media-stream id="s" video></app-media-stream><app-media-recorder id="r" from="s"></app-media-recorder>');
  const r = byId<AppMediaRecorder>('r');
  const stopped = count(r, 'app-media-recorder-stopped');
  const chunks = count(r, 'app-media-recorder-chunk');
  r.addEventListener('recorder-changed', () => r.start(), { once: true });
  byId<AppMediaStream>('s').active = true;
  await until(() => chunks() > 0, 'graba', 15000);
  equal(`${stopped()} ${r.recording} ${r.recorder!.state}`, '0 true recording', 'sin cortes');
  r.start();
  await until(() => stopped() === 1, 'acaba la primera', 15000);
  const [first, before] = [r.data, chunks()];
  equal(`${first!.size > 0} ${r.recording}`, 'true true', 'con lo suyo, y sigue la nueva');
  await until(() => chunks() > before, 'la nueva graba', 15000);
  r.stop();
  await until(() => stopped() === 2, 'acaba la nueva', 15000);
  await wait(50);
  equal(`${stopped()} ${r.data !== first} ${r.data!.size > 0} ${r.recording}`, '2 true true false', 'con lo suyo');
  byId<AppMediaStream>('s').active = false;
});

test('app-media-image-capture: foto y fotograma, y la foto en una imagen', async () => {
  await mount(`
    <app-media-stream id="s" video active></app-media-stream>
    <app-media-image-capture id="c" from="s" for="foto"></app-media-image-capture>
    <iron-image id="foto"></iron-image>`);
  const c = byId<AppMediaImageCapture>('c');
  await until(() => !!c.imageCapture, 'cámara');
  const photo = await c.takePhoto();
  equal(`${photo.size > 0} ${c.lastPhoto === photo}`, 'true true', 'foto');
  equal((byId<HTMLElement & { src: string }>('foto').src ?? '').startsWith('blob:'), true, 'en la imagen');
  const frame = await c.grabFrame();
  equal(`${frame.width}x${frame.height} ${c.lastFrame === frame}`, '320x180 true', 'fotograma');
  byId<AppMediaStream>('s').active = false;
  await wait(10);
});

await run();
