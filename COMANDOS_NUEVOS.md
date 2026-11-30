# Ampliación del Bot de WhatsApp

El prefijo de todos los comandos es `#`.

## Comandos locales incluidos

- Información: `!menu`, `!ping`, `!speedtest`, `!creador`, `!info`.
- Menús: `!menugrupo`, `!menuaudio`, `!menurpg`, `!menuowner`, `!menufree`, `!menuventas`.
- Grupo: `!grupo`, `!admins`, `!tagall`, `!reglas`, `!bienvenida on/off`, `!despedida on/off`, `!antilink on/off`.
- Juegos: `!verdad`, `!reto`, `!personalidad`, `!parejas`, `!ship`, `!kiss`, `!topkiss`, `!slap`, `!topslap`.
- RPG básico: `!perfil`, `!aventura`, `!trabajar`, `!inventario`.
- Ventas: `!stock`, `!netflix`, `!pago`, `!combos`, `!peliculas`, `!tramites`, `!canvas`, `!reglas`, `!soporte`, `!promo`.
- Facturas: `!addfactura cliente | concepto | monto`, `!delfactura ID`, `!facpaga ID`, `!verfac [ID]`.
- Stickers: usa `#s` para fotos/videos y `#s+a` para videos con audio; también existen `#qc`, `#qc2` y `#texto` para texto sobre el sticker.
- Conversión de stickers: se mantienen los comandos existentes y se agregan `!tovideo` y `!gifvideo`.

## Configuración de ventas

Solo el dueño debe usar los comandos `!set...`:

```text
!setstock Texto del stock
!setnetflix Texto sobre Netflix
!setpago Métodos de pago
!setcombos Lista de combos
!setpeliculas Catálogo de películas
!settramites Servicios disponibles
!setcanvas Información de Canva/canvas
!setreglas Reglas de venta
!setsoporte Contacto de soporte
!setpromo Promoción actual
```

Los datos se guardan en `data/sales.json`. El RPG y la configuración de grupos se guardan en `data/bot-data.json`.

## Automatizaciones de grupo

Primero activa la función dentro del grupo:

```text
!bienvenida on
!despedida on
!antilink on
```

La automatización anti-enlaces actualmente avisa sobre enlaces; no elimina mensajes automáticamente. Para eliminar mensajes se debe comprobar que el bot sea administrador y añadir una política explícita por grupo.

## Comandos con servicios externos

Los siguientes comandos están registrados y responden con instrucciones de configuración, pero no se conectan a servicios inventados ni envían contenido a terceros automáticamente:

- IA: `!gemini`, `!chatgpt`, `!dalle`, `!vision`, `!vision2`, `!luminai`.
- Descargas/búsqueda: `!play`, `!play2`, `!ytmp3`, `!ytmp4`, `!tiktok`, `!fb`, `!ig`, `!spotify`, `!mediafire`, `!apk`, `!x`, `!twitter`, `!tw`, `!pixai`, `!tiktoksearch`, `!yts`, `!tiktokstalk`.
- Herramientas adicionales: `!tomp3`, `!toaudio`, `!hd`, `!tts`, `!tourl`, `!whatmusic` y comandos de colección de stickers.

Para convertir medios desde un enlace, la opción funcional incluida es `#s <enlace>`, usando `yt-dlp` o `instaloader` según el sitio. Para IA, TTS, hosting de archivos o búsquedas se necesita elegir un proveedor y configurar sus credenciales; no se recomienda usar APIs públicas desconocidas.

## Instalación en Termux

Desde la carpeta del proyecto:

```bash
pkg update -y
pkg install -y nodejs-lts ffmpeg
npm install
bash start.sh
```

Para enlaces:

```bash
pkg install -y yt-dlp python
pip install instaloader
```

No copies `baileys_auth_info`, `config/owners.json` ni los archivos de sesión al repositorio público.
