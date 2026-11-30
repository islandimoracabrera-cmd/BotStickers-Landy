# BotStickers-Landy en Termux para Android

## Requisitos

Instala Termux desde F-Droid o desde el repositorio oficial de GitHub. Después ejecuta:

```bash
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts ffmpeg
```

## Descargar desde GitHub

Reemplaza `TU_USUARIO` por el usuario que tenga el repositorio:

```bash
cd ~
git clone https://github.com/TU_USUARIO/BotStickers-Landy.git
cd BotStickers-Landy
```

Si el repositorio es privado, GitHub pedirá autenticación. También puedes descargar el ZIP desde GitHub y descomprimirlo en Termux.

## Instalar y arrancar

```bash
npm install
bash start.sh
```

El script comprueba Node.js, ffmpeg y las dependencias. Luego permite vincular el número del bot con QR o código de vinculación.

Para stickers desde enlaces:

```bash
pkg install -y yt-dlp python
pip install instaloader
```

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

Usa `#menu` para ver los comandos. La guía completa está en `COMANDOS_NUEVOS.md`.
