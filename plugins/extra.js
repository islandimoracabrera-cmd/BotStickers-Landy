'use strict';
const os = require('os');
const crypto = require('crypto');
const { getMessageContent, unwrapMessage, sendReaction } = require('../utils/common');
const { getSetting, setSetting, isChatAllowed } = require('../config/settings');
const { createStore } = require('../utils/jsonStore');
const { findLink } = require('../utils/linkMedia');
const { downloadForCommand, sendDownloaded, removeDownloaded } = require('../utils/downloadCommands');
const { askOpenAI, askGemini, createOpenAIImage } = require('../utils/aiCommands');
const { convertReplyToMp3 } = require('../utils/convertCommands');

const store = createStore('bot-data.json', {
  chat: {},
  welcome: {},
  auto: {},
  truth: {},
  rpg: {},
});
const salesStore = createStore('sales.json', { text: {} });
const data = store.data;
const lastLinkWarning = new Map();
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const jidNumber = (jid) => String(jid || '').split('@')[0].split(':')[0];
const mention = (jid) => `@${jidNumber(jid)}`;
const textOfQuoted = (message) => {
  const m = unwrapMessage(message?.message);
  for (const value of Object.values(m || {})) {
    const q = value?.contextInfo?.quotedMessage;
    if (q) return q.conversation || q.extendedTextMessage?.text || q.imageMessage?.caption || q.videoMessage?.caption || '';
  }
  return '';
};
const chatState = (jid) => (data.chat[jid] ||= {});
const save = () => store.save();

const menu = `╭━━━━━━━━━━━━━━━━━━╮\n   ❦ BOT DE LANDY ❦\n╰━━━━━━━━━━━━━━━━━━╯\n\n『 MENÚ GENERAL 』\n\n❦ *Prefijo general:* !\n❦ *Stickers:* usa !s y !s+a\n\n╭──❦ *INFORMACIÓN*\n│ ✦ !ping\n│ ✦ !speedtest\n│ ✦ !creador\n│ ✦ !info\n╰───────────❦\n\n╭──❦ *MENÚS DISPONIBLES*\n│ ✦ !menugrupo\n│ ✦ !menuaudio\n│ ✦ !menurpg\n│ ✦ !menuowner\n│ ✦ !menufree\n│ ✦ !menuventas\n╰───────────❦\n\n╭──❦ *VENTAS*\n│ ✦ !stock / !netflix / !pago\n│ ✦ !combos / !peliculas / !tramites\n│ ✦ !canvas / !reglas / !sorteo\n│ ✦ !soporte / !promo\n╰───────────❦\n\n╭──❦ *IA Y DESCARGAS*\n│ ✦ !gemini / !chatgpt / !dalle / !vision\n│ ✦ !play / !ytmp3 / !ytmp4 / !tiktok / !fb / !ig\n╰───────────❦\n\n╭──❦ *CONVERTIDORES*\n│ ✦ !tomp3 / !toaudio / !hd / !tts\n│ ✦ !tovideo / !gifvideo\n╰───────────❦\n\n╭──❦ *STICKERS*\n│ ✦ !s / !qc / !qc2 / !texto\n│ ✦ !addco / !delco / !sks / !guarsk / !versk / !sendsk\n╰───────────❦\n\n╭──❦ *HERRAMIENTAS*\n│ ✦ !ver / !perfil / !get / !tourl / !whatmusic\n╰───────────❦\n\n╭──❦ *MINI JUEGOS*\n│ ✦ !verdad / !reto / !personalidad\n│ ✦ !parejas / !ship / !kiss / !topkiss\n│ ✦ !slap / !topslap / !menurpg\n╰───────────❦\n\n✨ Gracias por usarme.`;
const menus = {
  '!menugrupo': '╭─❦ MENÚ DE GRUPO ❦\n│ !reglas\n│ !bienvenida on/off\n│ !despedida on/off\n│ !antilink on/off\n│ !tagall\n│ !admins\n│ !grupo\n╰───────────',
  '!menuaudio': '╭─❦ MENÚ AUDIO ❦\n│ !tomp3\n│ !toaudio\n│ !tts texto\n│ !whatmusic\n╰───────────\nPara !tts configura TTS_COMMAND en el entorno.',
  '!menurpg': '╭─❦ MENÚ RPG ❦\n│ !perfil\n│ !aventura\n│ !trabajar\n│ !inventario\n╰───────────',
  '!menuowner': '╭─❦ MENÚ OWNER ❦\n│ !grupos on/off\n│ !privado on/off\n│ !limite on/off\n│ !listagrupos\n│ !permitir / !quitar\n│ !paquete\n│ !setstock, !setpago, !setpromo\n╰───────────',
  '!menufree': '╭─❦ MENÚ FREE ❦\n│ !ping\n│ !info\n│ !s\n│ !toimg\n│ !tomp4\n│ !verdad / !reto\n╰───────────',
  '!menuventas': '╭─❦ MENÚ DE VENTAS ❦\n│ !stock / !netflix / !pago / !combos\n│ !peliculas / !tramites / !canvas\n│ !reglas / !soporte / !promo\n│ !sorteo\n╰───────────\nConfigura textos con !setstock, !setpago, !setpromo, etc.',
};
const truths = [
  '¿Cuál es el último mensaje que te hizo reír?', '¿Qué hábito te gustaría cambiar?', '¿Cuál es tu canción más escuchada?',
  '¿Qué secreto inocente nunca has contado en el grupo?', '¿Qué talento oculto tienes?',
];
const dares = [
  'Envía un sticker que describa tu estado actual.', 'Escribe una frase usando solo emojis.', 'Cambia tu foto de perfil durante 5 minutos.',
  'Manda un audio diciendo una frase divertida.', 'Saluda a la última persona que escribió.',
];
const personalities = ['Líder', 'Creativo/a', 'Aventurero/a', 'Analítico/a', 'Pacificador/a', 'Comediante'];
const text = (body, cmd) => body.trim().slice(cmd.length).trim();

function mentionedJid(message) {
  const own = unwrapMessage(message?.message);
  for (const value of Object.values(own || {})) {
    const ids = value?.contextInfo?.mentionedJid;
    if (Array.isArray(ids) && ids[0]) return ids[0];
  }
  return null;
}

function profileTarget(message, body, cmd) {
  const mentioned = mentionedJid(message);
  if (mentioned) return mentioned.replace(/:\d+(?=@)/, '');
  const raw = text(body, cmd).split(/\s+/)[0] || '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 8 && digits.length <= 15) return `${digits}@s.whatsapp.net`;
  return message.key.participant || message.key.remoteJid;
}

async function profileCommand(message, sock, reply, body, cmd) {
  const target = profileTarget(message, body, cmd);
  const number = target.split('@')[0].split(':')[0];
  let name = target === (message.key.participant || message.key.remoteJid)
    ? (message.pushName || 'Sin nombre')
    : 'No disponible';
  try {
    const known = await sock.onWhatsApp(number);
    const record = known?.find?.((item) => item.jid === target || item.jid?.startsWith(`${number}@`));
    if (record?.notify) name = record.notify;
  } catch {}
  const caption = `*Perfil de WhatsApp*\nNombre: ${name}\nNúmero: +${number}\nUsuario: @${number}`;
  try {
    const picture = await sock.profilePictureUrl(target, 'image');
    const response = await fetch(picture, { signal: AbortSignal.timeout(30 * 1000) });
    if (response.ok) {
      return sock.sendMessage(message.key.remoteJid, {
        image: Buffer.from(await response.arrayBuffer()),
        mimetype: 'image/jpeg',
        caption,
        mentions: [target],
      }, { quoted: message });
    }
  } catch {}
  return reply(`${caption}\nNo tiene una foto de perfil pública o WhatsApp no permitió consultarla.`);
}

async function groupMetadata(sock, jid) {
  try { return await sock.groupMetadata(jid); } catch { return null; }
}
async function groupCommand(message, sock, reply, body, cmd) {
  const jid = message.key.remoteJid;
  const g = await groupMetadata(sock, jid);
  if (!g) return reply('Este comando solo funciona dentro de un grupo.');
  if (cmd === '!grupo') return reply(`*${g.subject || 'Grupo'}*\nMiembros: ${g.participants?.length || 0}\nID: ${jid}`);
  if (cmd === '!admins') {
    const admins = (g.participants || []).filter((p) => p.admin).map((p) => `• ${mention(p.id)}`).join('\n');
    return reply(`Administradores:\n${admins || 'No se encontraron administradores.'}`);
  }
  if (cmd === '!tagall') {
    const members = g.participants || [];
    if (!members.length) return reply('No pude leer los miembros del grupo.');
    return sock.sendMessage(jid, { text: `${text(body, cmd) || 'Llamado general'}\n\n${members.map((p) => mention(p.id)).join(' ')}`, mentions: members.map((p) => p.id) }, { quoted: message });
  }
  if (cmd === '!reglas') return reply(chatState(jid).rules || 'No hay reglas configuradas. El dueño puede usar !setreglas texto.');
  if (cmd === '!bienvenida' || cmd === '!despedida' || cmd === '!antilink') {
    const setting = cmd.slice(1);
    const value = text(body, cmd).toLowerCase();
    if (!['on', 'off'].includes(value)) return reply(`Uso: ${cmd} on o ${cmd} off`);
    chatState(jid)[setting] = value === 'on'; save();
    return reply(`${setting} ${value === 'on' ? 'activada' : 'desactivada'} en este grupo.`);
  }
}
async function game(message, sock, reply, body, cmd) {
  const jid = message.key.remoteJid;
  const g = await groupMetadata(sock, jid);
  const members = g?.participants || [{ id: message.key.participant || jid }];
  if (cmd === '!verdad') return reply(`*Verdad:* ${pick(truths)}`);
  if (cmd === '!reto') return reply(`*Reto:* ${pick(dares)}`);
  if (cmd === '!personalidad') return reply(`Tu personalidad es: *${pick(personalities)}*`);
  if (cmd === '!parejas' || cmd === '!ship') {
    if (members.length < 2) return reply('Necesito al menos dos personas en el grupo.');
    const a = pick(members), b = pick(members);
    return reply(`Pareja del día: ${mention(a.id)} + ${mention(b.id)} 💞\nCompatibilidad: ${Math.floor(Math.random() * 101)}%`);
  }
  if (cmd === '!kiss' || cmd === '!slap') {
    const target = pick(members);
    return reply(`${mention(message.key.participant || jid)} ${cmd === '!kiss' ? 'le da un beso a' : 'le da una palmada amistosa a'} ${mention(target.id)}.`);
  }
  if (cmd === '!topkiss' || cmd === '!topslap') {
    const list = members.slice(0, 10).map((p, i) => `${i + 1}. ${mention(p.id)}`).join('\n');
    return reply(`${cmd === '!topkiss' ? 'Top besos' : 'Top palmadas'}:\n${list}`);
  }
  const user = message.key.participant || jid;
  const profile = (data.rpg[user] ||= { xp: 0, coins: 0, inventory: [] });
  if (cmd === '!perfil') return reply(`Perfil de ${mention(user)}\nXP: ${profile.xp}\nMonedas: ${profile.coins}\nInventario: ${profile.inventory.join(', ') || 'vacío'}`);
  if (cmd === '!aventura') { profile.xp += 10; profile.coins += 5; save(); return reply(`Aventura completada. +10 XP y +5 monedas para ${mention(user)}.`); }
  if (cmd === '!trabajar') { profile.coins += 10; save(); return reply(`Trabajo completado. +10 monedas para ${mention(user)}.`); }
  if (cmd === '!inventario') return reply(`Inventario de ${mention(user)}: ${profile.inventory.join(', ') || 'vacío'}`);
}
async function handler(message, sock, reply, isGroup, body) {
  const cmd = body.trim().split(/\s+/, 1)[0].toLowerCase();
  if (cmd === '!menu' || cmd === '!ayuda' || cmd === '!help') return reply(menu);
  if (menus[cmd]) return reply(menus[cmd]);
  if (cmd === '!ping') return reply('Pong. Bot activo.');
  if (cmd === '!speedtest') return reply(`Bot activo. Memoria usada: ${(process.memoryUsage().rss / 1048576).toFixed(1)} MB.`);
  if (cmd === '!creador') return reply('Bot de Landy. Personaliza este texto en plugins/extra.js.');
  if (cmd === '!info') return reply(`Bot de Landy\nNode ${process.version}\nSistema: ${os.platform()} ${os.arch()}\nPrefijo general: ! (stickers: !s y !s+a)`);
  if (cmd === '!reglas' && !isGroup) return reply(salesStore.data.text.reglas || 'No hay reglas de venta configuradas.');
  if (isGroup && ['!grupo', '!admins', '!tagall', '!reglas', '!bienvenida', '!despedida', '!antilink'].includes(cmd)) return groupCommand(message, sock, reply, body, cmd);
  if (['!verdad', '!reto', '!personalidad', '!parejas', '!ship', '!kiss', '!slap', '!topkiss', '!topslap', '!perfil', '!aventura', '!trabajar', '!inventario'].includes(cmd)) return game(message, sock, reply, body, cmd);
  const downloadCommands = new Set(['!tiktok', '!ig', '!fb', '!ytmp3', '!ytmp4', '!play', '!play2']);
  if (downloadCommands.has(cmd)) {
    const url = findLink(body);
    if (!url) return reply(`Uso: ${cmd} <link>`);
    const actualCommand = cmd === '!play' || cmd === '!play2' ? '!ytmp4' : cmd;
    let result;
    try {
      await sendReaction(sock, message, '⏳');
      result = await downloadForCommand(url, actualCommand);
      await sendDownloaded(sock, message.key.remoteJid, result, message);
      await sendReaction(sock, message, '✅');
    } catch (err) {
      await sendReaction(sock, message, '❌');
      return reply(err.message || 'No se pudo descargar el enlace.');
    } finally {
      await removeDownloaded(result);
    }
    return;
  }
  if (['!chat', '!chatgpt'].includes(cmd)) {
    const prompt = text(body, cmd);
    if (!prompt) return reply(`Uso: ${cmd} escribe tu pregunta`);
    try { return reply(await askOpenAI(prompt)); } catch (err) { return reply(err.message); }
  }
  if (cmd === '!gemini') {
    const prompt = text(body, cmd);
    if (!prompt) return reply('Uso: !gemini escribe tu pregunta');
    try { return reply(await askGemini(prompt)); } catch (err) { return reply(err.message); }
  }
  if (cmd === '!dalle') {
    const prompt = text(body, cmd);
    if (!prompt) return reply('Uso: !dalle describe la imagen que quieres crear');
    try {
      const image = await createOpenAIImage(prompt);
      return sock.sendMessage(message.key.remoteJid, { image, mimetype: 'image/png' }, { quoted: message });
    } catch (err) { return reply(err.message); }
  }
  if (cmd === '!perfil') return profileCommand(message, sock, reply, body, cmd);
  if (cmd === '!tomp3' || cmd === '!toaudio') return convertReplyToMp3(message, sock, reply);
  if (['!chat', '!chatgpt', '!gemini', '!dalle', '!vision', '!visión', '!vision2', '!visión2', '!luminai'].includes(cmd)) return reply(`El comando ${cmd} está registrado, pero necesita configurar un proveedor externo. Define la API correspondiente en tu entorno antes de usarlo.`);
  if (['!play', '!play2', '!ytmp3', '!ytmp4', '!tiktok', '!fb', '!ig', '!spotify', '!mediafire', '!apk', '!xnxx', '!porn', '!x', '!twitter', '!tw', '!pixai', '!tiktoksearch', '!yts', '!tiktokstalk'].includes(cmd)) return reply(`El comando ${cmd} está disponible como punto de integración. Para multimedia usa !s con un enlace compatible; este comando requiere una API o descargador externo configurado.`);
  if (['!tomp3', '!toaudio', '!hd', '!tts', '!tovideo', '!gifvideo', '!ff', '!ff2', '!ver', '!get', '!xxx', '!tourl', '!whatmusic', '!qc', '!qc2', '!texto', '!ssa', '!ss', '!addco', '!delco', '!sks', '!guarsk', '!versk', '!sendsk'].includes(cmd)) return reply(`El comando ${cmd} está registrado. Responde al archivo o sticker correcto; esta función requiere implementar el conversor o servicio indicado en la configuración del bot.`);
  if (cmd === '!sorteo') return reply(`Sorteo: ${pick(['¡Participa y mucha suerte!', 'El ganador será anunciado por el administrador.', 'Sorteo preparado.'])}`);
}
async function onGroupParticipantsUpdate(update, sock) {
  const jid = update?.id;
  const state = data.chat[jid];
  if (!jid || !state || !isChatAllowed(true, jid) || (!state.bienvenida && !state.despedida)) return;
  const action = update.action;
  if (action === 'add' && state.bienvenida) {
    const ids = update.participants || [];
    await sock.sendMessage(jid, { text: `¡Bienvenido${ids.length > 1 ? 's' : ''} ${ids.map(mention).join(', ')}! Escribe !menu para ver los comandos.`, mentions: ids });
  }
  if ((action === 'remove' || action === 'leave') && state.despedida) {
    const ids = update.participants || [];
    await sock.sendMessage(jid, { text: `${ids.map(mention).join(', ')} ha salido del grupo.`, mentions: ids });
  }
}
async function onMessage(message, sock) {
  const jid = message?.key?.remoteJid;
  if (!jid?.endsWith('@g.us')) return;
  const state = data.chat[jid];
  if (!state?.antilink || !message.message) return;
  const body = getMessageContent(message);
  if (!/https?:\/\//i.test(body)) return;
  const now = Date.now();
  if (now - (lastLinkWarning.get(jid) || 0) < 60 * 1000) return;
  lastLinkWarning.set(jid, now);
  try { await sock.sendMessage(jid, { text: 'Aviso: los enlaces están restringidos en este grupo.', mentions: [message.key.participant].filter(Boolean) }, { quoted: message }); } catch {}
}
module.exports = {
  command: '!menu',
  aliases: [
    '!ayuda', '!help', '!ping', '!speedtest', '!creador', '!info', '!menugrupo', '!menuaudio', '!menurpg', '!menuowner', '!menufree', '!menuventas',
    '!grupo', '!admins', '!tagall', '!reglas', '!bienvenida', '!despedida', '!antilink', '!verdad', '!reto', '!personalidad', '!parejas', '!ship', '!kiss', '!slap', '!topkiss', '!topslap', '!perfil', '!aventura', '!trabajar', '!inventario',
    '!chat', '!chatgpt', '!gemini', '!dalle', '!vision', '!visión', '!vision2', '!visión2', '!luminai', '!play', '!play2', '!ytmp3', '!ytmp4', '!tiktok', '!fb', '!ig', '!spotify', '!mediafire', '!apk', '!xnxx', '!porn', '!x', '!twitter', '!tw', '!pixai', '!tiktoksearch', '!yts', '!tiktokstalk', '!tomp3', '!toaudio', '!hd', '!tts', '!ff', '!ff2', '!ver', '!perfil2', '!get', '!xxx', '!tourl', '!whatmusic', '!addco', '!delco', '!sks', '!guarsk', '!versk', '!sendsk', '!sorteo',
  ],
  handler,
  onGroupParticipantsUpdate,
  onMessage,
};
