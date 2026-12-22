/**
 * Los efectos de desplazamiento de `app-layout` sobre Lit, para el atributo
 * `effects` de `app-header` y `app-box`:
 *
 * - `waterfall`: sombra bajo la cabecera cuando hay contenido debajo;
 * - `resize-title`: el título principal (`main-title`) se encoge hasta el
 *   tamaño y lugar del condensado (`condensed-title`);
 * - `resize-snapped-title`: cambia de uno a otro de golpe, con fundido;
 * - `blend-background`: funde la capa de fondo delantera en la trasera;
 * - `fade-background`: lo mismo, de golpe al terminar de condensar;
 * - `parallax-background`: el fondo se mueve más despacio (`scalar`);
 * - `material`: `waterfall`, `resize-title`, `blend-background` y
 *   `parallax-background` a la vez.
 *
 * Los fondos se ponen con `::part(background-front-layer)` y
 * `::part(background-rear-layer)`.
 *
 * Comportamiento tomado de `@polymer/app-layout` 3.x.
 * Valores originales: Copyright (c) 2016 The Polymer Project Authors (BSD,
 * http://polymer.github.io/LICENSE.txt).
 */
import { reducedMotion } from '../iron-behaviors/reduced-motion.js';
import { registerEffect, scrollEffects } from './helpers.js';

type Fx = Record<string, any>;
type Host = HTMLElement & Fx;

const ref = (host: Host, id: string): HTMLElement | null | undefined => host['_getDOMRef'](id);

function interpolate(progress: number, points: Array<[number, number]>, fn: (...values: number[]) => void): void {
  fn(...points.map(([from, to]) => from + (to - from) * progress));
}

if (!scrollEffects['waterfall']) {
  registerEffect('waterfall', {
    run(this: Host) {
      this['shadow'] = this['isOnScreen']() && this['isContentBelow']();
    },
  });

  registerEffect('blend-background', {
    setUp(this: Host) {
      const front = ref(this, 'backgroundFrontLayer')!;
      const rear = ref(this, 'backgroundRearLayer')!;
      for (const layer of [front, rear]) {
        layer.style.willChange = 'opacity';
        layer.style.transform = 'translateZ(0)';
      }
      rear.style.opacity = '0';
      this['_fxBlendBackground'] = { front, rear };
    },
    run(this: Host, progress: number) {
      const fx: Fx = this['_fxBlendBackground'];
      fx['front'].style.opacity = String(1 - progress);
      fx['rear'].style.opacity = String(progress);
    },
    tearDown(this: Host) {
      delete this['_fxBlendBackground'];
    },
  });

  registerEffect('fade-background', {
    setUp(this: Host, config) {
      const duration = String(config['duration'] ?? '0.5s');
      const front = ref(this, 'backgroundFrontLayer')!;
      const rear = ref(this, 'backgroundRearLayer')!;
      for (const layer of [front, rear]) {
        layer.style.willChange = 'opacity';
        layer.style.transform = 'translateZ(0)';
        layer.style.transitionProperty = 'opacity';
        layer.style.transitionDuration = duration;
      }
      this['_fxFadeBackground'] = { front, rear };
    },
    run(this: Host, progress: number) {
      const fx: Fx = this['_fxFadeBackground'];
      fx['front'].style.opacity = progress >= 1 ? '0' : '1';
      fx['rear'].style.opacity = progress >= 1 ? '1' : '0';
    },
    tearDown(this: Host) {
      delete this['_fxFadeBackground'];
    },
  });

  registerEffect('material', {
    setUp(this: Host) {
      this['effects'] = 'waterfall resize-title blend-background parallax-background';
      return false;
    },
  });

  registerEffect('parallax-background', {
    setUp(this: Host, config) {
      // Fondo y contenido a distinta velocidad marean: con menos movimiento, no.
      if (reducedMotion()) return false;
      let scalar = parseFloat(String(config['scalar']));
      const background = ref(this, 'background')!;
      const front = ref(this, 'backgroundFrontLayer')!;
      const rear = ref(this, 'backgroundRearLayer');
      let delta = front.offsetHeight - background.offsetHeight;
      if (delta === 0) {
        if (Number.isNaN(scalar)) scalar = 0.8;
        delta = (this['_dHeight'] || 0) * scalar;
      } else {
        if (Number.isNaN(scalar)) scalar = 1;
        delta *= scalar;
      }
      this['_fxParallaxBackground'] = { front, rear, delta };
      return undefined;
    },
    run(this: Host, progress: number) {
      const fx: Fx = this['_fxParallaxBackground'];
      const value = `translate3d(0px, ${fx['delta'] * Math.min(1, progress)}px, 0px)`;
      this['transform'](value, fx['front']);
      if (fx['rear']) this['transform'](value, fx['rear']);
    },
    tearDown(this: Host) {
      delete this['_fxParallaxBackground'];
    },
  });

  registerEffect('resize-snapped-title', {
    setUp(this: Host, config) {
      const title = ref(this, 'mainTitle');
      const condensed = ref(this, 'condensedTitle');
      const duration = String(config['duration'] ?? '0.2s');
      if (!condensed) {
        console.warn('Efecto `resize-snapped-title`: falta `condensed-title`.');
        return false;
      }
      if (!title) {
        console.warn('Efecto `resize-snapped-title`: falta `main-title`.');
        return false;
      }
      for (const element of [title, condensed]) {
        element.style.transitionProperty = 'opacity';
        element.style.transitionDuration = duration;
      }
      this['_fxResizeSnappedTitle'] = { title, condensed };
      return undefined;
    },
    run(this: Host, progress: number) {
      const fx: Fx = this['_fxResizeSnappedTitle'];
      fx['title'].style.opacity = progress > 0 ? '0' : '1';
      fx['condensed'].style.opacity = progress > 0 ? '1' : '0';
    },
    tearDown(this: Host) {
      const fx: Fx | undefined = this['_fxResizeSnappedTitle'];
      if (fx) {
        fx['title'].style.transition = '';
        fx['condensed'].style.transition = '';
      }
      delete this['_fxResizeSnappedTitle'];
    },
  });

  registerEffect('resize-title', {
    setUp(this: Host) {
      const title = ref(this, 'mainTitle');
      const condensed = ref(this, 'condensedTitle');
      if (!condensed) {
        console.warn('Efecto `resize-title`: falta `condensed-title`.');
        return false;
      }
      if (!title) {
        console.warn('Efecto `resize-title`: falta `main-title`.');
        return false;
      }
      for (const element of [title, condensed]) {
        element.style.willChange = 'opacity';
        element.style.transformOrigin = 'left top';
        element.style.transform = 'translateZ(0)';
      }
      const titleRect = title.getBoundingClientRect();
      const condensedRect = condensed.getBoundingClientRect();
      this['_fxResizeTitle'] = {
        title,
        condensed,
        scale: parseInt(getComputedStyle(condensed).fontSize, 10) / parseInt(getComputedStyle(title).fontSize, 10),
        dx: titleRect.left - condensedRect.left,
        dy: titleRect.top - condensedRect.top,
      };
      return undefined;
    },
    run(this: Host, progress: number, y: number) {
      const fx: Fx = this['_fxResizeTitle'];
      if (!this['condenses']) y = 0;
      fx['title'].style.opacity = progress >= 1 ? '0' : '1';
      fx['condensed'].style.opacity = progress >= 1 ? '1' : '0';
      interpolate(
        Math.min(1, progress),
        [
          [1, fx['scale']],
          [0, -fx['dx']],
          [y, y - fx['dy']],
        ],
        (scale, x, top) => this['transform'](`translate(${x}px, ${top}px) scale3d(${scale}, ${scale}, 1)`, fx['title']),
      );
    },
    tearDown(this: Host) {
      delete this['_fxResizeTitle'];
    },
  });
}
