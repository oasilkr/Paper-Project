# Movimiento

Lo que se mueve en Paper responde a algo que hizo la persona: de dónde sale esto, qué ha cambiado. Nada se mueve solo, salvo lo que espera.

## La onda

Nace donde se pulsa y dice que el toque ha llegado. La llevan los botones, las casillas, las pestañas y los demás controles.

```html demo
<paper-button raised>Con onda</paper-button>
<paper-button raised noink>Sin onda</paper-button>
```

```js check
const [con, sin] = stage.querySelectorAll('paper-button');
equal([con.noink, sin.noink].join(), 'false,true', 'noink la quita');
```

`noink` la quita, y está en todos los que la llevan. Para poner una en algo suyo está `paper-ripple`.

## Cuánto dura

| Qué | Cuánto |
| --- | --- |
| Un color que cambia, la bola de un interruptor | De 80 a 150 ms |
| Una pieza que se corre: la raya de las pestañas, una barra | De 150 a 250 ms |
| Una sombra que crece | 280 ms, con `cubic-bezier(0.4, 0, 0.2, 1)` |
| Algo que se pliega, con `iron-collapse` | 300 ms: `--iron-collapse-transition-duration` |
| Pasar de una página a otra, con `neon-animation` | 500 ms, y se puede cambiar en cada una |

Lo pequeño va deprisa; lo que recorre media pantalla, más despacio. Para algo suyo, use la misma curva que las sombras: arranca pronto y frena al llegar.

## Menos movimiento

Hay a quien el movimiento le marea, y lo dice en los ajustes de su sistema. Los componentes hacen caso: nada se desplaza ni cambia de tamaño poco a poco, y solo quedan los cambios de color y de transparencia. Tampoco sale la onda que crece.

No hay que hacer nada para tenerlo. En lo suyo, hágalo igual:

```css
.panel {
  transition: transform 0.25s;
}

@media (prefers-reduced-motion: reduce) {
  .panel {
    transition: none;
  }
}
```

Para verlo sin cambiar el sistema, las herramientas del navegador lo pueden fingir.

> No espere a `transitionend` para seguir: con menos movimiento no llega. Los componentes avisan con sus eventos, como `iron-overlay-closed`, haya habido animación o no.

## Entre páginas

`neon-animation` trae las animaciones de Polymer para pasar de una vista a otra: la que entra, la que sale y un elemento que viaja entre las dos. Para cambiar de vista sin animación basta con `iron-pages`.

## Movimientos completos

`xenon-animation` trae diez ya hechos: un botón que se convierte en panel, una onda que descubre otra vista, una fila que crece hasta ser su ficha. Cada uno tiene su `duration` y respeta la preferencia de menos movimiento. Úselos donde expliquen algo; si todo se mueve, nada destaca.
