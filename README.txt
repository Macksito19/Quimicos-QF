QUÍMICOS QF — Sitio web de contacto directo
=============================================

ESTRUCTURA DEL PROYECTO
------------------------
index.html     → Estructura de la página (HTML)
styles.css     → Todos los estilos visuales (colores, tipografía, layout)
script.js      → Toda la lógica (visor 3D, formulario, animaciones)
logo-qf.png    → Logo de la empresa

IMPORTANTE: los 4 archivos deben estar SIEMPRE juntos en la misma carpeta.
Si separas alguno, la página dejará de funcionar correctamente
(el logo no cargará, los estilos no se aplicarán, o el visor 3D no
funcionará).

CÓMO VERLO
----------
Doble clic en index.html y se abre en tu navegador. No necesita
instalación ni servidor para verse — funciona directo desde tu disco.

CÓMO EDITARLO
-------------
Abre cualquiera de los 3 archivos de código con un editor de texto:
- Notepad / Notepad++ (Windows)
- TextEdit en modo texto plano (Mac)
- VS Code, Sublime Text, etc. (recomendado, gratis)

NO uses Word ni un procesador de texto con formato — dañaría el código.

DEPENDENCIAS EXTERNAS (requieren internet la primera vez)
-----------------------------------------------------------
La página carga 2 cosas desde internet (vía <link> y <script> en el
<head> de index.html), no están incluidas en este .zip porque viven
en servidores externos:
- Tipografías de Google Fonts (Archivo Black, Inter, JetBrains Mono)
- Three.js (librería para el visor 3D de los envases), desde cdnjs.cloudflare.com

Si subes este sitio a un hosting normal con internet, esto sigue
funcionando igual sin que tengas que hacer nada.

FORMULARIO DE CONTACTO
-----------------------
Conectado a Formspree (https://formspree.io/f/xqeorgol), que envía
las solicitudes por correo a: infoquimicosqf@gmail.com

Si en algún momento cambias de cuenta de Formspree, busca esta línea
en index.html y reemplaza la URL:

  <form id="contact-form" action="https://formspree.io/f/xqeorgol" method="POST">

NO HAY BASE DE DATOS
----------------------
Este proyecto no usa ninguna base de datos. El catálogo de productos
que aparece en el visor 3D (sección "Vista del producto") es una
lista escrita directamente en script.js, dentro de un objeto llamado
PRODUCTS. Si quieres agregar o modificar un producto del visor 3D,
busca "const PRODUCTS = {" en script.js y sigue el mismo formato de
los productos existentes.

SOPORTE
-------
Este proyecto fue construido en conversación con Claude (Anthropic).
Si necesitas más cambios, puedes volver a esa conversación o abrir
una nueva y subir estos mismos archivos para seguir editando.
