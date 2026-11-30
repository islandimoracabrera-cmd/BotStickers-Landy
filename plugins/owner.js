const logger = require('../utils/logger');
const { getSetting, setSetting, allowGroup, removeGroup } = require('../config/settings');

const OPTIONS = {
  '!grupos': {
    key: 'groups',
    on: 'Listo, el bot ya funciona en grupos.',
    off: 'Listo, el bot ya no funciona en grupos. Tú lo puedes seguir usando.',
    status: (on) => `El bot ${on ? 'funciona' : 'no funciona'} en grupos.`,
  },
  '!privado': {
    key: 'private',
    on: 'Listo, el bot ya funciona en chats privados.',
    off: 'Listo, el bot ya no funciona en chats privados. Tú lo puedes seguir usando.',
    status: (on) => `El bot ${on ? 'funciona' : 'no funciona'} en chats privados.`,
  },
  '!limite': {
    key: 'rateLimit',
    on: 'Listo, el límite de comandos está activado.',
    off: 'Listo, quité el límite de comandos. Ahora todos pueden usar el bot sin esperar. Actívalo otra vez con "!limite on".',
    status: (on) => `El límite de comandos está ${on ? 'activado' : 'desactivado'}.`,
  },
  '!stickers': {
    key: 'stickers',
    on: 'Listo, los integrantes ya pueden usar !s, !s+a y !texto en los grupos permitidos.',
    off: 'Listo, solo el dueño puede usar los comandos de stickers.',
    status: (on) => `Los stickers para integrantes están ${on ? 'activados' : 'desactivados'}.`,
  },
  '!descargas': {
    key: 'downloads',
    on: 'Listo, los integrantes ya pueden usar !tiktok, !fb, !ig, !ytmp3 y !ytmp4 en los grupos permitidos.',
    off: 'Listo, solo el dueño puede usar los comandos de descargas.',
    status: (on) => `Las descargas para integrantes están ${on ? 'activadas' : 'desactivadas'}.`,
  },
  '!saludo': {
    key: 'dailyGreeting',
    on: 'Listo, el saludo diario se enviará a las 8:00 AM en este grupo.',
    off: 'Listo, el saludo diario quedó desactivado en este grupo.',
    status: (on) => `El saludo diario está ${on ? 'activado' : 'desactivado'}.`,
  },
};

async function fetchGroups(sock) {
  const all = Object.values(await sock.groupFetchAllParticipating());
  return all
    .map((g) => ({ id: g.id, name: g.subject || 'Sin nombre' }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }) || a.id.localeCompare(b.id));
}

async function listGroups(sock, reply) {
  const groups = await fetchGroups(sock);
  if (!groups.length) return reply('El bot no está en ningún grupo.');
  const allowed = getSetting('allowedGroups');
  const lines = groups.map((g, i) => `${i + 1}. ${g.name}${allowed.includes(g.id) ? ' ✅' : ''}`);
  let footer = allowed.length
    ? '✅ = el bot funciona ahí. Usa "!permitir <número>" o "!quitar <número>".'
    : 'El bot funciona en todos los grupos. Usa "!permitir <número>" para que solo funcione en los que elijas.';
  if (getSetting('groups') === false) footer = 'Ahora el bot no funciona en ningún grupo. Usa "!grupos on" para encenderlo.';
  return reply(`Grupos donde está el bot:\n${lines.join('\n')}\n\n${footer}`);
}

async function pickGroup(sock, reply, message, isGroup, arg, cmd) {
  if (!arg) {
    if (!isGroup) {
      await reply(`Escribe el número del grupo, por ejemplo "${cmd} 1". Usa "!listagrupos" para ver la lista.`);
      return null;
    }
    const id = message.key.remoteJid;
    const found = (await fetchGroups(sock)).find((g) => g.id === id);
    return found || { id, name: 'este grupo' };
  }
  const n = Number(arg);
  const groups = await fetchGroups(sock);
  if (!Number.isInteger(n) || n < 1 || n > groups.length) {
    await reply('No hay un grupo con ese número. Usa "!listagrupos" para ver la lista.');
    return null;
  }
  return groups[n - 1];
}

async function permit(sock, reply, message, isGroup, arg) {
  const group = await pickGroup(sock, reply, message, isGroup, arg, '!permitir');
  if (!group) return;
  const first = !getSetting('allowedGroups').length;
  if (!allowGroup(group.id)) return reply(`"${group.name}" ya estaba permitido.`);
  return reply(first
    ? `Listo, ahora el bot solo funciona en "${group.name}". En los otros grupos ya no va a funcionar.`
    : `Listo, el bot también funciona en "${group.name}".`);
}

async function remove(sock, reply, message, isGroup, arg) {
  const group = await pickGroup(sock, reply, message, isGroup, arg, '!quitar');
  if (!group) return;
  if (!removeGroup(group.id)) return reply(`"${group.name}" no estaba en los grupos permitidos.`);
  return reply(getSetting('allowedGroups').length
    ? `Listo, el bot ya no funciona en "${group.name}".`
    : `Listo, quité "${group.name}". Ya no hay grupos elegidos, así que el bot funciona en todos los grupos.`);
}

async function removeMember(sock, reply, message, isGroup, body) {
  if (!isGroup) return reply('!sacar solo funciona dentro de un grupo.');
  const context = message.message?.extendedTextMessage?.contextInfo;
  const mentioned = context?.mentionedJid?.[0];
  const raw = body.trim().slice('!sacar'.length).trim();
  const number = raw.replace(/\D/g, '');
  const target = mentioned || (number.length >= 8 && number.length <= 15 ? `${number}@s.whatsapp.net` : null);
  if (!target) return reply('Menciona al integrante: !sacar @usuario');
  try {
    await sock.groupParticipantsUpdate(message.key.remoteJid, [target], 'remove');
    await sock.sendMessage(message.key.remoteJid, {
      text: `Integrante retirado: @${target.split('@')[0]}`,
      mentions: [target],
    }, { quoted: message });
    return;
  } catch (e) {
    logger.error(`Error en !sacar: ${e?.stack || e}`);
    return reply('No pude retirar al integrante. Asegúrate de que el bot sea administrador.');
  }
}

function mentionedTarget(message, body, command) {
  const context = message.message?.extendedTextMessage?.contextInfo;
  const mentioned = context?.mentionedJid?.[0];
  const raw = body.trim().slice(command.length).trim();
  const number = raw.replace(/\D/g, '');
  return mentioned || (number.length >= 8 && number.length <= 15 ? `${number}@s.whatsapp.net` : null);
}

async function groupAdminCommand(sock, reply, message, isGroup, body, cmd) {
  if (!isGroup) return reply(`${cmd} solo funciona dentro de un grupo.`);
  const jid = message.key.remoteJid;
  try {
    if (cmd === '!cerrarchat') {
      await sock.groupSettingUpdate(jid, 'announcement');
      return reply('Listo. Solo los administradores pueden escribir en el grupo.');
    }
    if (cmd === '!abrirchat') {
      await sock.groupSettingUpdate(jid, 'not_announcement');
      return reply('Listo. Todos los integrantes pueden escribir nuevamente.');
    }
    if (cmd === '!nombregp') {
      const name = body.trim().slice(cmd.length).trim();
      if (!name || name.length > 100) return reply(`Uso: ${cmd} <nuevo nombre de grupo>`);
      await sock.groupUpdateSubject(jid, name);
      return reply(`Nombre del grupo actualizado a: ${name}`);
    }
    if (cmd === '!promover' || cmd === '!degradar') {
      const target = mentionedTarget(message, body, cmd);
      if (!target) return reply(`Menciona al integrante: ${cmd} @usuario`);
      await sock.groupParticipantsUpdate(jid, [target], cmd === '!promover' ? 'promote' : 'demote');
      return sock.sendMessage(jid, {
        text: `${cmd === '!promover' ? 'Administrador añadido' : 'Administrador retirado'}: @${target.split('@')[0]}`,
        mentions: [target],
      }, { quoted: message });
    }
    if (cmd === '!linkgrupo') {
      const code = await sock.groupInviteCode(jid);
      return reply(`Enlace del grupo:\nhttps://chat.whatsapp.com/${code}`);
    }
  } catch (e) {
    logger.error(`Error en ${cmd}: ${e?.stack || e}`);
    return reply('No pude completar la acción. Asegúrate de que el bot sea administrador del grupo.');
  }
}

async function announceDynamic(sock, reply, message, isGroup, body) {
  if (!isGroup) return reply('!dinamica solo funciona dentro de un grupo.');
  const direction = body.trim().slice('!dinamica'.length).trim().toLowerCase();
  const texts = {
    norte: '¡Atención, equipo del norte! Se viene una nueva dinámica este mes. Prepárense, participen y no se queden fuera.',
    sur: '¡Atención, equipo del sur! Este mes llega una nueva dinámica. Prepárense, que vienen sorpresas y mucha diversión.',
    us: '¡Atención, equipo US! Se viene una nueva dinámica este mes. Prepárense y estén pendientes para participar.',
  };
  if (!texts[direction]) return reply('Uso: !dinamica <norte|sur|us>');
  const jid = message.key.remoteJid;
  const group = await sock.groupMetadata(jid);
  const members = (group?.participants || []).map((p) => p.id).filter(Boolean);
  return sock.sendMessage(jid, {
    text: `📣 *NUEVA DINÁMICA* 📣\n\n${texts[direction]}\n\n${members.map((id) => `@${id.split('@')[0]}`).join(' ')}`,
    mentions: members,
  }, { quoted: message });
}

const MAX_PACK_TEXT = 60;

const PACK_USAGE = 'Uso: !paquete "nombre" "autor"\nEjemplo: !paquete "Mis stickers" "Juan"\n'
  + 'Con el nombre de quien hace el sticker como autor: !paquete "Mis stickers" +n\n'
  + 'Sin autor: !paquete "Mis stickers"\n'
  + 'Vuelve a los de siempre con: !paquete reset';

function setPack(reply, body) {
  const rest = body.trim().slice('!paquete'.length).trim();
  if (rest.toLowerCase() === 'reset') {
    setSetting('packName', null);
    setSetting('packAuthor', null);
    return reply('Listo, los stickers nuevos vuelven a salir con el paquete y el autor de siempre.');
  }
  const withCreator = rest.match(/^[“"]([^“”"]+)[”"]\s+\+n\s*$/i);
  if (withCreator) {
    const name = withCreator[1].trim();
    if (!name) return reply('El nombre no puede quedar vacío.');
    if (name.length > MAX_PACK_TEXT) return reply(`El nombre puede tener hasta ${MAX_PACK_TEXT} letras.`);
    setSetting('packName', name);
    setSetting('packAuthor', null);
    return reply(`Listo, los stickers nuevos van a salir con:\nPaquete: ${name}\nAutor: el nombre de quien hace el sticker`);
  }
  const onlyName = rest.match(/^[“"]([^“”"]+)[”"]\s*$/);
  if (onlyName) {
    const name = onlyName[1].trim();
    if (!name) return reply('El nombre no puede quedar vacío.');
    if (name.length > MAX_PACK_TEXT) return reply(`El nombre puede tener hasta ${MAX_PACK_TEXT} letras.`);
    setSetting('packName', name);
    setSetting('packAuthor', '');
    return reply(`Listo, los stickers nuevos van a salir con:\nPaquete: ${name}\nSin autor`);
  }
  const match = rest.match(/^[“"]([^“”"]+)[”"]\s+[“"]([^“”"]+)[”"]\s*$/);
  if (!match) return reply(PACK_USAGE);
  const [name, author] = [match[1].trim(), match[2].trim()];
  if (!name || !author) return reply('El nombre y el autor no pueden quedar vacíos.');
  if (name.length > MAX_PACK_TEXT || author.length > MAX_PACK_TEXT) {
    return reply(`El nombre y el autor pueden tener hasta ${MAX_PACK_TEXT} letras cada uno.`);
  }
  setSetting('packName', name);
  setSetting('packAuthor', author);
  return reply(`Listo, los stickers nuevos van a salir con:\nPaquete: ${name}\nAutor: ${author}`);
}

const handler = async (message, sock, reply, isGroup, body) => {
  if (body.trim().split(/\s+/, 1)[0].toLowerCase() === '!paquete') return setPack(reply, body);
  const [cmd, arg] = body.trim().toLowerCase().split(/\s+/);
  if (cmd === '!stickers' || cmd === '!descargas') {
    return reply(cmd === '!stickers'
      ? 'Los stickers están siempre activos para los integrantes; no necesitas usar este comando.'
      : 'Las descargas están siempre activas para los integrantes; no necesitas usar este comando.');
  }
  if (cmd === '!newactivar' || cmd === '!newdesactivar') {
    if (!isGroup) return reply(`${cmd} solo funciona dentro de un grupo.`);
    const groups = getSetting('newWelcomeGroups') || {};
    groups[message.key.remoteJid] = cmd === '!newactivar';
    setSetting('newWelcomeGroups', groups);
    return reply(cmd === '!newactivar'
      ? 'Listo, activé la bienvenida automática con información del perfil para los nuevos integrantes de este grupo.'
      : 'Listo, desactivé la bienvenida automática de este grupo.');
  }
  if (cmd === '!sacar') return removeMember(sock, reply, message, isGroup, body);
  if (cmd === '!activar' || cmd === '!desactivar') {
    setSetting('groups', cmd === '!activar');
    return reply(cmd === '!activar'
      ? 'Listo. Reactivé el bot en todos los grupos permitidos anteriormente.'
      : 'Listo. Desactivé el bot para los integrantes de todos los grupos. El dueño puede seguir administrándolo.');
  }
  if (cmd === '!dinamica') return announceDynamic(sock, reply, message, isGroup, body);
  if (['!cerrarchat', '!abrirchat', '!nombregp', '!promover', '!degradar', '!linkgrupo'].includes(cmd)) {
    return groupAdminCommand(sock, reply, message, isGroup, body, cmd);
  }
  const groupCmd = { '!listagrupos': listGroups, '!permitir': permit, '!quitar': remove }[cmd];
  if (groupCmd) {
    try {
      return await groupCmd(sock, reply, message, isGroup, arg);
    } catch (e) {
      logger.error(`Error en ${cmd}: ${e?.stack || e}`);
      return reply('No pude ver los grupos del bot. Prueba otra vez.');
    }
  }
  const opt = OPTIONS[cmd];
  if (arg === 'on' || arg === 'off') {
    setSetting(opt.key, arg === 'on');
    return reply(opt[arg]);
  }
  return reply(`${opt.status(getSetting(opt.key) !== false)}\nUsa "${cmd} on" o "${cmd} off".`);
};

module.exports = {
  command: '!grupos',
  aliases: ['!privado', '!limite', '!stickers', '!descargas', '!saludo', '!newactivar', '!newdesactivar', '!listagrupos', '!permitir', '!quitar', '!sacar', '!paquete', '!activar', '!desactivar', '!dinamica', '!cerrarchat', '!abrirchat', '!nombregp', '!promover', '!degradar', '!linkgrupo'],
  ownerOnly: true,
  handler,
};
