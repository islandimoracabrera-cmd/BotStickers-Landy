'use strict';
const { createStore } = require('../utils/jsonStore');
const { isOwnerMessage } = require('../config/owner');
const { getMessageContent } = require('../utils/common');
const store = createStore('sales.json', { text: {}, invoices: {}, stock: [] });
const data = store.data;
const save = () => store.save();
const settings = {
  '#setstock': 'stock', '#setnetflix': 'netflix', '#setpago': 'pago', '#setcombos': 'combos', '#setpeliculas': 'peliculas',
  '#settramites': 'tramites', '#setcanvas': 'canvas', '#setreglas': 'reglas', '#setsoporte': 'soporte', '#setpromo': 'promo',
};
const publicAliases = {
  '#stock': 'stock', '#netflix': 'netflix', '#pago': 'pago', '#combos': 'combos', '#peliculas': 'peliculas', '#tramites': 'tramites',
  '#canvas': 'canvas', '#reglasventa': 'reglas', '#soporte': 'soporte', '#promo': 'promo',
};
function owner(message) {
  const sender = (message.key.participant || message.key.remoteJid || '').replace(/:\d+@/, '@');
  return message.key.fromMe || isOwnerMessage(message.key, sender);
}
function value(body, cmd) { return body.trim().slice(cmd.length).trim(); }
async function handler(message, sock, reply, isGroup, body) {
  const cmd = body.trim().split(/\s+/, 1)[0].toLowerCase();
  if (settings[cmd]) {
    if (!owner(message)) return reply('Este comando solo lo puede usar el dueño del bot.');
    const v = value(body, cmd);
    if (!v) return reply(`Uso: ${cmd} texto`);
    data.text[settings[cmd]] = v; save(); return reply(`Guardado: ${settings[cmd]}.`);
  }
  if (publicAliases[cmd]) return reply(data.text[publicAliases[cmd]] || `No hay información configurada para ${publicAliases[cmd]}.`);
  if (cmd === '#addfactura') {
    if (!owner(message)) return reply('Solo el dueño puede administrar facturas.');
    const args = value(body, cmd).split('|').map((x) => x.trim());
    if (args.length < 3) return reply('Uso: #addfactura cliente | concepto | monto');
    const id = `FAC-${Date.now().toString(36).toUpperCase()}`;
    data.invoices[id] = { client: args[0], concept: args[1], amount: args[2], paid: false, createdAt: new Date().toISOString() }; save();
    return reply(`Factura creada: ${id}`);
  }
  if (cmd === '#delfactura' || cmd === '#facpaga' || cmd === '#verfac') {
    const id = value(body, cmd).toUpperCase();
    if (cmd !== '#verfac' && !owner(message)) return reply('Solo el dueño puede modificar facturas.');
    if (cmd === '#verfac' && !id) return reply(`Facturas: ${Object.keys(data.invoices).join(', ') || 'ninguna'}`);
    const invoice = data.invoices[id];
    if (!invoice) return reply(`No existe la factura ${id || '(vacía)'}.`);
    if (cmd === '#delfactura') { delete data.invoices[id]; save(); return reply(`Factura ${id} eliminada.`); }
    if (cmd === '#facpaga') { invoice.paid = true; invoice.paidAt = new Date().toISOString(); save(); return reply(`Factura ${id} marcada como pagada.`); }
    return reply(`Factura ${id}\nCliente: ${invoice.client}\nConcepto: ${invoice.concept}\nMonto: ${invoice.amount}\nEstado: ${invoice.paid ? 'PAGADA' : 'PENDIENTE'}`);
  }
  if (cmd === '#sorteoventa') return reply('Usa #sorteo para iniciar un sorteo sencillo.');
}
module.exports = {
  command: '#setstock',
  aliases: [...Object.keys(settings).filter((x) => x !== '#setstock'), ...Object.keys(publicAliases), '#addfactura', '#delfactura', '#facpaga', '#verfac', '#sorteoventa'],
  handler,
};
