# BotStickers-Landy en Termux para Android

## Requisitos

Instala Termux desde F-Droid o desde el repositorio oficial de GitHub. Después ejecuta:

```bash
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts ffmpeg
```

## Descargar desde GitHub

Usa el repositorio de Landy:

```bash
cd ~
git clone https://github.com/islandimoracabrera-cmd/BotStickers-Landy.git
cd BotStickers-Landy
```

Si el repositorio es privado, GitHub pedirá autenticación. También puedes descargar el ZIP desde GitHub y descomprimirlo en Termux.

## Instalar y arrancar

```bash
npm install
bash start.sh
```

El script comprueba Node.js, ffmpeg y las dependencias. También intenta instalar
automáticamente `yt-dlp` e `instaloader`, necesarios para las descargas. Luego
permite vincular el número del bot con QR o código de vinculación.

Si el arranque no pudo instalar las herramientas de enlaces, ejecuta manualmente:

```bash
pkg install -y yt-dlp python
python -m pip install --upgrade instaloader
```

Con esas herramientas funcionan `!tiktok <link>`, `!fb <link>`, `!ig <link>`,
`!ytmp4 <link>` y `!ytmp3 <link>`. En Instagram se aceptan publicaciones y
reels públicos; no se incluyen historias ni cuentas privadas.

Los convertidores disponibles son:

```text
!toimg       Responde a un sticker para convertirlo en imagen
!tomp4       Responde a un sticker animado para convertirlo en video
!tovideo     Alias de !tomp4
!gifvideo    Alias de !tomp4
!tomp3       Responde a un video o audio para extraer MP3
!toaudio     Alias de !tomp3
```

Para activar IA, `start.sh` solicitará la clave de Gemini de forma oculta si
no existe en la sesión. También puedes cargarla manualmente; nunca la publiques
en GitHub:

```bash
export GEMINI_API_KEY="tu_clave_nueva_de_gemini"
```

Después inicia el bot con `bash start.sh`. El único comando de IA es
`!chat <pregunta>`. Si no configuras la clave, el bot mostrará un mensaje
indicando qué variable falta. Nunca escribas la clave en GitHub ni en archivos
que vayas a compartir.

## Mantenerlo activo

Concede a Termux permiso de batería sin restricciones desde los ajustes de Android. Para mantener la CPU activa mientras el bot corre:

```bash
termux-wake-lock
```

Para detenerlo, presiona `Ctrl+C`. Para volver a iniciarlo:

```bash
cd ~/BotStickers-Landy
bash start.sh
```

## Datos que no deben subirse

No publiques ni compartas:

- `baileys_auth_info/`
- `config/owners.json`
- `config/settings.json`
- `data/`
- `logs/`

El `.gitignore` ya excluye esos datos. Nunca subas la carpeta de sesión a GitHub: permite acceder a la cuenta de WhatsApp vinculada.

## Comandos principales

Usa `!cm1` para ver los comandos públicos. Los menús completos son solo para
el dueño; la guía completa está en `COMANDOS_NUEVOS.md`.
