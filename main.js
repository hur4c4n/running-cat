// Chat-fusée pour ordinateur. À l'ouverture, l'app regarde s'il existe une version plus récente du jeu, la télécharge, puis la lance.
// Sans internet, ou si un fichier arrive abîmé, elle lance la dernière version complète qu'elle a.
const {app, BrowserWindow, protocol, net, session, Menu, systemPreferences} = require('electron'), fs = require('fs'), path = require('path'), crypto = require('crypto'), {execFileSync} = require('child_process');
const BASE = process.env.CF_TEST_BASE && !app.isPackaged ? process.env.CF_TEST_BASE : require('./source.json').base;
const TYPES = {html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mp4: 'video/mp4', json: 'application/json', png: 'image/png', jpg: 'image/jpeg'};
const FOURNI = app.isPackaged ? path.join(process.resourcesPath, 'jeu') : path.join(__dirname, 'jeu');
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), NOM = /^[a-z0-9_-]+(\.[a-z0-9_-]+)*\.(html|js|mp4|json|png|jpg)$/i;
const MAC = process.platform === 'darwin'; let fichiers = {};      // nom du fichier du jeu -> son chemin sur le disque

app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
/** Windows : « hautes performances » pour cette app seulement (Paramètres > Affichage > Graphiques), sauf si la personne a déjà choisi */
if (process.platform === 'win32' && app.isPackaged) { const cle = 'HKCU\\Software\\Microsoft\\DirectX\\UserGpuPreferences', o = {windowsHide: true, stdio: 'ignore', timeout: 3000}; try { execFileSync('reg', ['query', cle, '/v', process.execPath], o); } catch (e) { try { execFileSync('reg', ['add', cle, '/v', process.execPath, '/t', 'REG_SZ', '/d', 'GpuPreference=2;', '/f'], o); } catch (e2) { } } }
protocol.registerSchemesAsPrivileged([{scheme: 'jeu', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);

const valide = v => v && Number.isInteger(v.v) && v.fichiers && typeof v.fichiers === 'object' && v.fichiers['index.html'] && Object.entries(v.fichiers).every(([n, h]) => NOM.test(n) && /^[0-9a-f]{64}$/.test(h)) ? v : null;
const lis = f => { try { return valide(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch (e) { return null; } };
async function prends(url, ms) { const r = await net.fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(ms)}); if (!r.ok) throw new Error('réponse ' + r.status); return Buffer.from(await r.arrayBuffer()); }
/** Choisit la version à lancer. dit(texte) : message de l'écran d'attente */
async function prepare(dit) {
  const stock = path.join(app.getPath('userData'), 'jeu'), liste = path.join(stock, 'version.json'); fs.mkdirSync(stock, {recursive: true});
  const base = lis(path.join(FOURNI, 'version.json')), ici = Object.fromEntries(Object.entries(base.fichiers).map(([n, h]) => [h, path.join(FOURNI, n)]));
  const ou = (h, sur) => { const p = path.join(stock, h); if (ici[h]) return ici[h]; try { return !sur || sha(fs.readFileSync(p)) === h ? (fs.accessSync(p), p) : null; } catch (e) { return null; } };
  const complete = v => v && Object.values(v.fichiers).every(h => ou(h, true)); let v = lis(liste); if (!complete(v) || v.v < base.v) v = base;
  if (BASE) try {
    const n = valide(JSON.parse((await prends(BASE + 'version.json?t=' + Date.now(), 6000)).toString('utf8')));
    if (n && n.v > v.v) { const manque = [...new Set(Object.values(n.fichiers))].filter(h => !ou(h, true)); let i = 0;
      for (const h of manque) { dit(`Mise à jour du jeu… ${++i} / ${manque.length}`); const b = await prends(BASE + 'fichiers/' + h, 180000); if (sha(b) !== h) throw new Error('fichier abîmé'); const t = path.join(stock, h + '.tmp' + process.pid); fs.writeFileSync(t, b); fs.renameSync(t, path.join(stock, h)); }
      const t = liste + process.pid; fs.writeFileSync(t, JSON.stringify(n)); fs.renameSync(t, liste); v = n;
      const garde = new Set(Object.values(n.fichiers)); for (const f of fs.readdirSync(stock)) if (/^[0-9a-f]{64}$/.test(f) && !garde.has(f)) fs.rmSync(path.join(stock, f), {force: true}); }      // les vieux fichiers du jeu ne servent plus
  } catch (e) { console.log('pas de mise à jour :', e.message); }
  fichiers = Object.fromEntries(Object.entries(v.fichiers).map(([n, h]) => [n, ou(h)])); return v.v;
}
/** Sert les fichiers du jeu, par morceaux si la vidéo le demande */
function sers(q) {
  const n = decodeURIComponent(new URL(q.url).pathname).slice(1) || 'index.html', f = Object.hasOwn(fichiers, n) ? fichiers[n] : null; if (!f) return new Response('', {status: 404});
  const d = fs.readFileSync(f), h = {'content-type': TYPES[n.split('.').pop().toLowerCase()], 'accept-ranges': 'bytes', 'cache-control': 'no-store'}, g = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range') || '');
  if (!g) return new Response(d, {headers: {...h, 'content-length': String(d.length)}}); const a = +g[1], z = Math.min(g[2] ? +g[2] : d.length - 1, d.length - 1); if (a > z) return new Response('', {status: 416, headers: {'content-range': `bytes */${d.length}`}});
  return new Response(d.subarray(a, z + 1), {status: 206, headers: {...h, 'content-length': String(z - a + 1), 'content-range': `bytes ${a}-${z}/${d.length}`}});
}
function fenetre() {
  const w = new BrowserWindow({width: 1280, height: 760, minWidth: 640, minHeight: 400, backgroundColor: '#10333b', title: 'Chat-fusée', autoHideMenuBar: true, show: false, webPreferences: {nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: false}});
  w.once('ready-to-show', () => { w.maximize(); w.show(); }); w.on('page-title-updated', e => e.preventDefault()); const c = w.webContents;
  c.setWindowOpenHandler(() => ({action: 'deny'})); c.on('will-navigate', (e, u) => { if (!u.startsWith('jeu://chat/')) e.preventDefault(); });
  c.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } }); return w;
}
if (!app.requestSingleInstanceLock()) app.quit(); else {
  let pret = false; app.on('second-instance', () => { if (pret) fenetre().loadURL('jeu://chat/index.html'); });      // rouvrir l'app ouvre une 2e fenêtre
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(async () => {
    // Mac : sans menu, Cmd+Q, copier et coller ne marchent pas
    Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([{role: 'appMenu'}, {role: 'editMenu', label: 'Édition'}, {label: 'Fenêtre', submenu: [{role: 'minimize'}, {role: 'togglefullscreen'}, {role: 'close'}]}]) : null);
    protocol.handle('jeu', sers); const ok = new Set(['pointerLock', 'fullscreen', 'speaker-selection']); session.defaultSession.setPermissionRequestHandler((w, p, f, d) => { const oui = ok.has(p) || p === 'media' && String(d.requestingUrl).startsWith('jeu://chat/') && !!d.mediaTypes && d.mediaTypes.length > 0 && d.mediaTypes.every(t => t === 'audio'); if (oui && p === 'media' && MAC) systemPreferences.askForMediaAccess('microphone').then(f, () => f(false)); else f(oui); });      // le micro pour le voice chat, jamais la caméra
    const w = fenetre(); await w.loadFile('attente.html'); const dit = t => { if (!w.isDestroyed()) w.webContents.executeJavaScript(`document.getElementById('t').textContent=${JSON.stringify(t)}`).catch(() => { }); };
    const v = await prepare(dit); pret = true; if (w.isDestroyed()) return; await w.loadURL('jeu://chat/index.html'); console.log('jeu lancé, version', v);
    if (process.argv.includes('--essai')) { const r = await w.webContents.executeJavaScript(`new Promise((o, n) => { const t = Date.now(), f = () => window.catReady ? o('prêt en ' + (Date.now() - t) + ' ms, Peer ' + !!window.Peer + ', carte graphique ' + !(window.game && game.ren.soft)) : Date.now() - t > 60000 ? n(new Error('le jeu ne démarre pas')) : setTimeout(f, 200); f(); })`); console.log(r); if (process.env.CF_PHOTO) { await new Promise(f => setTimeout(f, 6000)); fs.writeFileSync(process.env.CF_PHOTO, (await w.webContents.capturePage()).toPNG()); } app.exit(0); }
  }).catch(e => { console.error(e); app.exit(1); });
}
