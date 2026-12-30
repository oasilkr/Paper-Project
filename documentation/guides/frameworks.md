# Con Angular, React o Vue

Los componentes son elementos de HTML: no hace falta ningún adaptador. Lo que cambia de un framework a otro es cómo se les dan las propiedades y cómo se escuchan sus eventos.

## Lo que vale para todos

- **Impórtelos una vez**, donde los use o al arrancar la aplicación: `import '@peipers/paper-button'`.
- **Los huecos** se rellenan con el atributo `slot`, no con lo que tenga el framework para eso.
- **Los sí o no**, como propiedad. Un atributo `disabled="false"` deshabilita.
- **Lo que cambia la persona** se recoge del evento. `…-changed` trae el valor en `detail.value`.
- **Lo que se une por `id`**, con `for` o `from`, sigue funcionando aunque una de las dos piezas aparezca después.
- **En el servidor** se pueden importar sin que fallen, pero no se dibujan ahí: aparecen al llegar al navegador.

## Angular

Es el que hemos probado, con Angular 22 y una aplicación de verdad.

El componente que los use tiene que admitir etiquetas que Angular no conoce:

```ts
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  signal,
} from '@angular/core';
import '@peipers/paper-input';
import '@peipers/paper-button';

@Component({
  selector: 'app-saludo',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <paper-input
      label="Nombre"
      [value]="nombre()"
      (value-changed)="nombre.set($any($event).detail.value)"
    ></paper-input>
    <paper-button raised [disabled]="!nombre()">Saludar</paper-button>
  `,
})
export class Saludo {
  readonly nombre = signal('');
}
```

`[value]` pone la propiedad, y `[attr.aria-label]`, el atributo.

### En un formulario reactivo

Un campo de texto funciona con lo que ya trae Angular: basta con `ngDefaultControl`.

```html
<form [formGroup]="datos">
  <paper-input label="Correo" formControlName="correo" ngDefaultControl>
  </paper-input>
  <paper-checkbox formControlName="acepta">
    Acepto las condiciones
  </paper-checkbox>
</form>
```

Las casillas y los interruptores cambian `checked`, y para eso hace falta una directiva. Se escribe una vez:

```ts
import {
  Directive,
  ElementRef,
  forwardRef,
  inject,
} from '@angular/core';
import {
  NG_VALUE_ACCESSOR,
  type ControlValueAccessor,
} from '@angular/forms';

type Casilla = HTMLElement & { checked: boolean; disabled: boolean };

@Directive({
  selector:
    'paper-checkbox[formControlName], paper-toggle-button[formControlName]',
  host: {
    '(change)': 'cambia(element.checked)',
    '(blur)': 'toca()',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PaperCheckedAccessor),
      multi: true,
    },
  ],
})
export class PaperCheckedAccessor implements ControlValueAccessor {
  readonly element: Casilla = inject(ElementRef).nativeElement;
  cambia: (value: boolean) => void = () => {};
  toca: () => void = () => {};

  writeValue(value: unknown): void {
    this.element.checked = !!value;
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.cambia = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.toca = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.element.disabled = disabled;
  }
}
```

Póngala en los `imports` de cada componente que la use. Con los que tienen `selected`, como `paper-listbox`, se hace igual: se escucha `iron-activate`, que trae lo elegido en `detail.selected`.

### En las pruebas

Con jsdom faltan piezas del navegador, y los componentes fallan al crearse. Hay que dar un sustituto a `attachInternals`, `ResizeObserver`, `matchMedia`, `animate` y `getAnimations`. Con un navegador de verdad no hace falta nada.

## React

> Esto sale de la documentación de React 19. No lo hemos probado nosotros.

React 19 pone como propiedad lo que el elemento tenga como propiedad, y lo demás, como atributo. Los eventos se escuchan con `on` y su nombre exacto:

```js
import { useState } from 'react';
import '@peipers/paper-input';
import '@peipers/paper-button';

export function Saludo() {
  const [nombre, setNombre] = useState('');
  return (
    <>
      <paper-input
        label="Nombre"
        value={nombre}
        onvalue-changed={(event) => setNombre(event.detail.value)}
      />
      <paper-button raised disabled={!nombre}>Saludar</paper-button>
    </>
  );
}
```

Antes de la 19 los valores llegaban siempre como atributos y los eventos había que escucharlos a mano, con una `ref`.

## Vue

> Esto sale de la documentación de Vue 3. No lo hemos probado nosotros.

Hay que decirle al compilador qué etiquetas no son suyas. Con Vite, en `vite.config.js`:

```js
import vue from '@vitejs/plugin-vue';

export default {
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.includes('-'),
        },
      },
    }),
  ],
};
```

Y en el componente:

```html
<script setup>
  import { ref } from 'vue';
  import '@peipers/paper-input';

  const nombre = ref('');
</script>

<template>
  <paper-input
    label="Nombre"
    :value="nombre"
    @value-changed="nombre = $event.detail.value"
  ></paper-input>
</template>
```

Con `.prop` se obliga a que sea la propiedad: `:items.prop="pedidos"`. Para los huecos, `slot="…"` y no `v-slot`.

## Sin framework

Es como se usan en toda esta documentación. Empiece por [Uso](../getting-started/usage.md).
