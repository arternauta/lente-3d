# Lente 3D interactivo

Esto es todo lo que usé. Está hecho con Three.js y Claude, sin saber nada de 3D.

## Verlo ya

Abre `web/index.html` en tu navegador y desliza.

## Qué hay adentro

| Archivo | Qué hace |
|---|---|
| `lente.js` | Construye el lente pieza por pieza y lo anima |
| `render.html` | La página donde se dibuja el lente |
| `captura.mjs` | Saca las 300 fotos de la animación |
| `web/` | La web que pasa las fotos al deslizar. Es lo que se publica |
| `vendor/` | Three.js, con su licencia |

Empieza por este archivo. Puedes usar y cambiar el código (licencia MIT).

## Sacar las fotos de nuevo

Necesitas Node 22 o superior y Google Chrome.

```
node captura.mjs
```

## Hacer el tuyo con tu Claude

Abre esta carpeta con Claude Code y pídele lo que quieras cambiar. Estos fueron mis pedidos, resumidos:

1. «Arma un lente en Three.js, cada pieza por separado, y que se despiece en el aire.»
2. «Saca 300 fotos de la animación, del principio al final.»
3. «Haz una web que pase esas fotos cuando deslizo el dedo.»
4. «Trabajemos sobre los detalles con una foto real.»

Si no quieres un lente, empieza así:

> Lee este proyecto. Quiero el mismo efecto con [tu objeto]. Pregúntame qué piezas tiene y te paso fotos reales. Cambia `lente.js` y deja igual la captura y la web.

## El truco

Pásale fotos reales de lo que quieres construir. Mi diafragma salió mal varias veces hasta que le mostré uno de verdad.

## Publicarlo

Sube la carpeta `web/` a cualquier hosting de páginas estáticas, como Netlify o Firebase Hosting.

— Arternauta
