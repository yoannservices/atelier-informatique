/* Écrans et panneaux HTML. Chaque bouton porte data-do="action:argument", exécuté par Game.do. */
import { KINDS, SOFT, MODELS, UPGRADES, TEAM, CREW } from '../data/devices.js';
import { CATALOGUES, COLORS, LIGHTS, USES } from '../data/catalogue.js';
import * as F from '../logic/firm.js';
import * as E from '../logic/expo.js';
import * as B from '../logic/build.js';
import { TESTS, runTest, tests, defs, bill, at, orderOf, guide, locked, tag, modelOf } from '../logic/game.js';
import { span } from '../shop.js';
import { Q } from '../../../../assets/quality.js';

const $ = (s) => document.querySelector(s);
const btn = (act, text, cls = '', off = false) => `<button class="btn ${cls}" data-do="${act}"${off ? ' disabled' : ''}>${text}</button>`;
const model = (id) => MODELS.find((m) => m.id === id);
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

export class UI {
  constructor(game) {
    this.g = game; this.hud = $('#hud'); this.scr = $('#screen'); this.tipEl = $('#tip'); this.toastEl = $('#toast'); this.aimEl = $('#aim'); this.talkEl = $('#talk');
    addEventListener('click', (e) => { const b = e.target.closest?.('[data-do]'); if (b) { const [a, x] = b.dataset.do.split(':'); game.do(a, x); } });
    addEventListener('input', (e) => { if (e.target.dataset.cfg) game.cfg(e.target.dataset.cfg, e.target.value); if (e.target.dataset.set) game.set(e.target.dataset.set, e.target.value); });
  }
  show(html, cls = '') { this.scr.className = 'on ' + cls; this.scr.innerHTML = html; this.hud.hidden = true; this.talkEl.hidden = true; this.aim(null); this.tip(null); this.scr.querySelector('.main')?.focus({ preventScroll: true }); }
  close() { this.scr.className = ''; this.scr.innerHTML = ''; this.hud.hidden = false; this.talkEl.hidden = true; }
  toast(t) { this.toastEl.textContent = t; this.toastEl.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => this.toastEl.classList.remove('on'), 2600); }
  tip(text, x, y, p) { this.tipEl.hidden = !text; if (!text) return; this.tipEl.textContent = text; if (p > 0) { const b = document.createElement('progress'); b.value = p; this.tipEl.append(b); } this.tipEl.style.left = x + 'px'; this.tipEl.style.top = y + 'px'; }

  title(sure = false) { this.sure = sure; this.show(`<div><h1>Atelier informatique</h1><p>Ouvre la boutique, écoute les clients, répare à ton rythme.</p><div class="path">${btn('boutique', 'Jouer', 'main')}${btn('reglages:title', 'Réglages')}<button class="btn" data-quit>Quitter</button></div><div class="menu-liens"><button class="menu-lien" data-do="neuf">${sure ? 'Confirmer : tout effacer' : 'Effacer la sauvegarde'}</button></div></div>`, 'title'); }
  /* point de visée et action possible ; null : caché */
  aim(t) { this.aimEl.hidden = t === null; if (t !== null && this.aimT !== t) this.aimEl.lastElementChild.textContent = t; this.aimT = t; }
  /* compte à rebours du client assis, affiché en boutique et sur la fiche de l'établi */
  left(c) { const v = span(c.left), e = this.hud.querySelector(`[data-left="${c.n}"]`); if (e && e.textContent !== v) e.textContent = v; }
  waits(n) { return this.g.shop.sitters.filter((c) => c?.state === 'sit' && !c.done && (n === undefined || c.n === n)).map((c) => `<p class="mute">${c.order.client} attend sur le banc : <span class="num" data-left="${c.n}">${span(c.left)}</span></p>`).join(''); }
  shopHud() {
    if (this.g.mode !== 'boutique' && this.g.mode !== 'parler') return;
    const s = this.g.save, h = at(s, 'hand'), b = at(s, 'bench'), c = this.g.shop.client, n = s.jobs.filter((j) => j.place === 'todo').length;
    const next = c?.state === 'wait' ? c.buy ? 'Un acheteur attend au comptoir.' : 'Un client attend au comptoir.' : h?.own ? 'Pose ta création sur l’établi, ou en vitrine si elle est prête.' : h && this.waits(h.n) ? 'Pose l’appareil sur l’établi, puis rends-le au client assis.' : h ? 'Range l’appareil sur l’étagère ou pose-le sur l’établi.' : b ? 'Un appareil attend sur l’établi.' : n ? `${n} appareil${n > 1 ? 's' : ''} à réparer sur l’étagère.` : 'Le prochain client arrive.';
    this.hud.innerHTML = `<section id="till"><p>Caisse <span class="num">${s.money} €</span>, réputation <span class="num">${s.rep}</span></p><p class="mute">${next}</p>${this.waits()}${s.deal ? `<p class="mute">Contrat ${F.contract(s.deal.k).firm} : ${s.deal.done.filter(Boolean).length} sur ${s.deal.done.length}</p>` : ''}${h ? `<p class="mute">En main : ${h.own ? tag(orderOf(h)) : `${tag(orderOf(h))}, ${modelOf(orderOf(h)).name}`}</p>` : ''}</section>`;
  }
  /* dialogue au comptoir : une réplique et des réponses (aussi touches 1 à 4) */
  staffLine(s, t, i) {
    const m = F.member(s, t.id), title = t.role ? `${t.name}, ${t.role.toLowerCase()}` : `${t.name}, réparation`, names = (l) => l.map((k) => KINDS[k].name.toLowerCase()).join(', ');
    if (!m) return `<li><div><h3>${title}</h3><p class="mute">${t.desc}</p></div>${btn('embaucher:' + t.id, `<span class="num">${t.price} €</span>`, '', !t.role && i !== s.team.length || s.money < t.price)}</li>`;
    const does = t.id === 'accueil' ? `Prend toutes les commandes et rend les appareils prêts, au bout de ${Math.round(F.greetTime(m))} s.`
      : t.id === 'monteur' ? `Monte les ${F.builds(m)} commandes les plus simples sur 5. ${Math.round(F.BUILD * F.speed(m))} s par PC.`
      : F.PORTERS.includes(t.id) ? `${F.load(m)} appareil${F.load(m) > 1 ? 's' : ''} par trajet de ${Math.round(F.tripTime(m))} s.`
      : `${m.done} réparation${m.done > 1 ? 's' : ''}. Sait réparer : ${names(F.skills(s, m)) || 'rien encore'}.`;
    const up = (stat, label) => { const l = m[stat] || 0, price = F.UPCOST[l]; return price === undefined ? `<span class="mute">${label} max</span>` : btn(`ameliorer:${t.id}.${stat}`, `${label} niv. ${l + 2} : <span class="num">${price} €</span>`, '', s.money < price); };
    return `<li><div><h3>${title}</h3><p class="mute">${does}</p></div><div class="acts">${up('fast', 'Vitesse')}${t.id === 'accueil' ? '' : up('know', F.PORTERS.includes(t.id) ? 'Charge' : 'Savoir')}</div></li>`;
  }
  talk(name, text, answers) { this.hud.hidden = false; this.aim(null); this.talkEl.hidden = false; this.talkEl.innerHTML = `<h3>${name}</h3><p>${text}</p><div class="acts">${answers.map(([a, t], i) => btn(a, `<span class="mute">${i + 1}</span> ${t}`, i ? '' : 'main')).join('')}</div>`; }
  ordi(s, tab = this.tab || 'outils') {
    this.tab = tab; const pro = s.ups.includes('entreprise'), tabs = `<nav class="acts tabs">${[['outils', 'Outils'], ['creer', 'Créer'], ...(pro ? [['contrats', 'Contrats'], ['equipe', 'Équipe']] : [])].map(([k, t]) => `<button class="btn" data-do="ordi:${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</nav>`, shut = `<div class="acts">${btn('boutique', 'Fermer', 'main')}</div>`, days = `<p>Caisse <span class="num">${s.money} €</span>, réputation <span class="num">${s.rep}</span></p>`;
    const lot = (c, foot) => `<li><div><h3>${c.firm}</h3><p class="mute">${c.count} × ${model(c.model).name} (${KINDS[c.device].name.toLowerCase()}). ${c.total} € en tout, pièces comprises, puis ${c.bonus} € de prime.</p></div>${foot}</li>`;
    if (tab === 'creer') { const own = s.jobs.filter((j) => j.own), line = (k, t, d) => { const why = E.blocked(s, k); return `<li><div><h3>${t}</h3><p class="mute">${why || d}</p></div>${btn('creer:' + k, 'Commencer', '', !!why)}</li>`; };
      return this.show(`<div class="sheet mid">${tabs}<h2>Créer sans commande</h2>${days}<ul class="shop">${line('mtel', 'Un téléphone', 'Coque, écran, carte mère, batterie, caméra : tu choisis tout et tu le montes.')}${line('mont', 'Un PC', 'Du boîtier à la carte graphique, avec ta couleur et ton éclairage.')}</ul>
        ${own.length ? `<h3>Tes créations</h3><ul class="shop">${own.map((j) => `<li><span>${j.own.name}</span><span class="mute">${{ expo: j.sale ? `En vitrine, ${j.price} €` : 'En vitrine, pas à vendre', bench: 'Sur l’établi', hand: 'En main', todo: 'Sur l’étagère' }[j.place]}</span></li>`).join('')}</ul>` : ''}
        <p class="mute">Tu paies les pièces à la commande. Une fois l’appareil prêt, pose-le dans la vitrine côté rue et fixe son prix.${s.sold ? ` Déjà vendus : ${s.sold}.` : ''}</p>${shut}</div>`); }
    if (pro && tab === 'contrats') { const d = s.deal, c = d && F.contract(d.k), n = d?.done.filter(Boolean).length;
      return this.show(`<div class="sheet mid">${tabs}<h2>Contrats</h2>${days}<ul class="shop">${d ? lot(c, `<span class="num">${n} sur ${c.count}</span>`) : F.offers(s).map((x) => lot(x, btn('signer:' + x.k, 'Signer'))).join('')}</ul><p class="mute">${d ? 'La caisse est dans l’arrière-salle : prends les appareils et remets-les réparés. Aucun délai.' : 'Un contrat à la fois, sans délai ni pénalité. Chaque appareil est payé dès qu’il est rendu.'}</p>${shut}</div>`); }
    if (pro && tab === 'equipe') return this.show(`<div class="sheet mid">${tabs}<h2>Équipe</h2>${days}<ul class="shop">${[...TEAM, ...CREW].map((t, i) => this.staffLine(s, t, i)).join('')}</ul><p class="mute">Réparateurs et monteur gardent 40 % de la main-d’œuvre ; accueil et transport ne coûtent que l’embauche. Ils travaillent dans l’arrière-salle : sans transport, apporte les appareils aux postes et rapporte-les toi-même. Un réparateur apprend aussi un type toutes les quatre réparations, si tu en as déjà réparé un toi-même.</p>${shut}</div>`);
    this.show(`<div class="sheet wide"><div>${tabs}<h2>Outils</h2><p>Caisse <span class="num">${s.money} €</span></p><ul class="shop" style="margin-top:12px">${UPGRADES.map((u) => {
      const got = s.ups.includes(u.id), lock = u.after && !s.ups.includes(u.after);
      return `<li><div><h3>${u.name}</h3><p class="mute">${u.desc}${!got && s.rep < (u.rep || 0) ? ` Réputation ${u.rep} requise.` : ''}</p></div>${got ? '<span class="mute">Acheté</span>' : btn('acheter:' + u.id, `<span class="num">${u.price} €</span>`, '', lock || s.money < u.price || s.rep < (u.rep || 0))}</li>`;
    }).join('')}</ul></div><div><h2>Modèles réparés</h2><ul class="shelf">${MODELS.map((m) => (s.shelf.includes(m.id) ? `<li class="${m.kind === 'mont' ? 'pc' : m.kind}" style="--c:${hex(m.color)}">${m.name}</li>` : `<li class="${m.kind === 'mont' ? 'pc' : m.kind}">À découvrir</li>`)).join('')}</ul><div class="acts">${btn('boutique', 'Fermer', 'main')}</div></div></div>`);
  }
  /* PC sur mesure : une liste par catégorie, et le bilan à côté */
  choix(ph, o, b) {
    const pick = (k, list, v) => `<select data-cfg="${k}">${Object.entries(list).map(([id, [n]]) => `<option value="${id}"${id === v ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
    this.show(`<div class="sheet wide pick"><div><h2>Choisir les pièces</h2>${o.own ? `<div class="parts"><label><span>Nom</span><input data-cfg="name" maxlength="18" value="${o.own.name}"></label><label><span>Couleur</span>${pick('color', COLORS, o.own.color)}</label><label><span>Éclairage</span>${pick('rgb', LIGHTS, o.own.rgb)}</label></div>` : `<p>« ${o.says} »</p>`}<div class="parts">${Object.entries(CATALOGUES[ph.kind]).map(([k, c]) => `<label><span>${c.name}${ph.build && locked(ph, k) ? ' <span class="mute">posé</span>' : ''}</span><select data-cfg="${k}"${ph.build && locked(ph, k) ? ' disabled' : ''}>${c.list.map((x) => `<option value="${x.id}"${b[k] === x.id ? ' selected' : ''}>${x.name}, ${x.price} € (${x.info})</option>`).join('')}</select></label>`).join('')}</div></div><div id="bilan" aria-live="polite"></div></div>`);
    this.bilan(o, b); this.scr.querySelector('select:not(:disabled)')?.focus({ preventScroll: true });
  }
  bilan(o, b) {
    const p = B.power(b), bad = B.clashes(b), sum = B.cost(b), miss = o.own ? null : B.lacks(b, o.need), over = sum > o.budget, bars = Object.entries(p).map(([k, v]) => { const min = o.need?.use === k ? o.need.min : 0; return `<div><span>${USES[k]}</span><div class="bar" role="img" aria-label="${USES[k]} : ${v} sur 10${min ? `, il faut ${min}` : ''}"><i style="width:${v * 10}%"></i>${min ? `<b style="left:${min * 10}%"></b>` : ''}</div><span class="num">${String(v).replace('.', ',')}</span></div>`; }).join('');
    if (o.own) { const g = this.g, old = g.job.phone.build, had = old ? B.cost(old) : 0, due = sum - had, poor = due > g.save.money;
      $('#bilan').innerHTML = `<h2>${sum} € <span class="mute">de pièces</span></h2><p${poor ? ' class="bad"' : ''}>${due < 0 ? `Reprise des pièces changées : ${-due} €.` : `À payer : ${due} €. Caisse : ${g.save.money} €.`}</p><div class="bars">${bars}</div><p>Prix de vente conseillé : <span class="num">${E.advised(b)} €</span></p>${b.cpu ? `<p class="mute">Puissance à prévoir : ${B.watts(b)} W.</p>` : ''}
        <ul>${bad.map((t) => `<li class="bad">${t}</li>`).join('') || '<li>Les pièces vont ensemble.</li>'}</ul><div class="acts">${btn('commander', old ? 'Valider' : 'Commander', 'main', bad.length > 0 || poor)}${btn('etabli', 'Retour à l’établi')}${btn('demonter', g.sure ? `Oui, tout démonter (${had} € rendus)` : 'Abandonner cette création')}</div>`; return; }
    $('#bilan').innerHTML = `<h2>${sum} € <span class="mute">sur ${o.budget} €</span></h2>${over ? `<p class="bad">${sum - o.budget} € de trop.</p>` : `<p class="mute">Pourboire prévu : ${Math.floor((o.budget - sum) / 4)} €</p>`}
      <div class="bars">${bars}</div>
      <p class="mute">Le trait marque ce que le client demande. Stockage voulu : ${o.need.go >= 1000 ? o.need.go / 1000 + ' To' : o.need.go + ' Go'}. Puissance à prévoir : ${B.watts(b)} W.</p>
      <ul>${bad.map((t) => `<li class="bad">${t}</li>`).join('') || '<li>Les pièces vont ensemble.</li>'}${miss ? `<li class="bad">${miss}.</li>` : ''}</ul>
      <div class="acts">${btn('commander', 'Commander', 'main', over || bad.length > 0 || !!miss)}${btn('etabli', 'Retour à l’établi')}</div>`;
  }
  /* appareil en vitrine : prix, vente ou exposition seule, reprise */
  expo(j) {
    this.show(`<div class="sheet"><h2>${j.own.name}</h2><p class="mute">${Object.values(B.pieces(j.phone.build)).map((x) => x.name).join(', ')}.</p><div class="set"><label for="prix">Prix de vente, en euros</label><input id="prix" type="number" inputmode="numeric" min="1" max="99999" step="5" data-cfg="price" value="${j.price}"></div><div id="pace" aria-live="polite"></div><div class="acts">${btn('boutique', 'Fermer', 'main')}${btn('vendable', j.sale ? 'Exposer sans vendre' : 'Mettre en vente')}${btn('retirer', 'Prendre en main')}</div></div>`);
    this.pace(j);
  }
  pace(j, why) { const c = B.cost(j.phone.build), d = j.price - c; $('#pace').innerHTML = why ? `<p class="bad">${why}</p>` : `<p>${E.pace(j)}</p><p class="mute">Conseillé : ${E.advised(j.phone.build)} €. Pièces : ${c} €. ${d < 0 ? `Perte : ${-d} €` : `Bénéfice : ${d} €`}.</p>`; }
  pause(from) { const help = `<p class="mute" style="margin-top:20px">${from === 'etabli' ? 'Clic : déposer une pièce, brancher, essuyer la pâte. Maintenir : visser, dévisser, chauffer, coller, doser la pâte. Glisser : tourner. Molette : zoom. C : vues.' : 'ZQSD ou flèches : marcher. Souris : regarder. Clic ou E : parler, prendre, poser. Maj : marcher vite.'}</p>`;
    this.show(`<div class="sheet"><h2>Pause</h2><div class="path">${btn(from, 'Continuer', 'main')}${btn('recharger', 'Recommencer')}${btn('reglages:pause', 'Réglages')}${btn('title', 'Écran titre')}</div>${help}</div>`); }
  settings(back, opt) {
    const sel = (k, list, v) => `<select data-set="${k}" aria-label="${k}">${list.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
    this.show(`<div class="sheet"><h2>Réglages</h2><div class="set"><span>Qualité d’image</span>${sel('mode', [['auto', 'Auto'], ['haut', 'Haut'], ['moyen', 'Moyen'], ['bas', 'Bas']], Q.mode)}</div><div class="set"><span>Ombres</span>${sel('shadows', [['1', 'Oui'], ['0', 'Non']], Q.shadows ? '1' : '0')}</div><div class="set"><span>Volume</span><input type="range" min="0" max="1" step="0.05" value="${opt.vol}" data-set="vol" aria-label="Volume"></div><div class="set"><span>Sensibilité de la souris</span><input type="range" min="0.3" max="2.5" step="0.1" value="${opt.sens}" data-set="sens" aria-label="Sensibilité"></div><div class="acts">${btn(back, 'Retour', 'main')}</div></div>`);
  }
  refresh() {
    const { order: o, save: s, on, last, job } = this.g, ph = job.phone, D = defs(ph), view = on, buy = o.need || o.own, next = ph.build && guide(ph)[0]?.part;
    const out = Object.keys(D).filter((id) => !ph.parts[id].in && (!ph.build || (id === 'dos' ? next === 'dos' : !D[id].on || ph.parts[D[id].on].in))), top = this.hud.querySelector('#meter')?.scrollTop || 0;
    const glass = { off: '', logo: 'Lume', err: 'Erreur', home: '<i></i>'.repeat(6), pub: '<i></i>'.repeat(6) + '<b>GAGNÉ !<br>Clique</b>' }[view].replace('Lume', modelOf(o).name.split(' ')[0]);
    this.hud.innerHTML = `<section id="slip"><p class="mute">${o.own ? cap(tag(o)) : `${cap(tag(o))}, ${o.client}, ${modelOf(o).name}`}</p>${o.own ? `<p style="margin:10px 0">${o.says}</p>` : `<blockquote>« ${o.says} »</blockquote>${this.waits(o.n)}`}
      <div class="row"><span>${o.own ? 'Prix conseillé' : o.need ? 'Main-d’œuvre' : 'Paiement'}</span><span class="num">${o.own ? (ph.build ? E.advised(ph.build) : 0) : o.pay} €</span></div><div class="row"><span>${buy ? 'Pièces choisies' : 'Pièces neuves posées'}</span><span class="num">${buy ? `${ph.build ? B.cost(ph.build) : 0}${o.own ? '' : ` / ${o.budget}`}` : bill(ph)} €</span></div>${buy ? btn('choix', ph.build ? (o.own ? 'Pièces, nom et couleur' : 'Changer une pièce') : 'Choisir les pièces', ph.build ? '' : 'main') : ''}${btn('emporter', 'Prendre en main', buy ? '' : 'main')}${btn('boutique', 'Laisser sur l’établi')}</section>
      <section id="meter"><div class="lcd" aria-live="polite">${last ? `<small>${last.name}</small>${last.text}` : 'Prêt.'}</div>
      <div class="phone${/lap|pc|mont/.test(ph.kind) ? ' large' : ''}"><div class="glass ${view} ${ph.ext ? 'pc' : ph.kind}">${glass}</div><div class="soft">${view === 'off' || view === 'err' ? `<p class="mute">${view === 'err' ? 'Le système ne démarre pas.' : 'Écran éteint. Allume l’appareil pour agir sur le système.'}</p>` : Object.entries(SOFT).filter(([k]) => k !== 'pilote' || ph.parts.hp).map(([k, t]) => btn('soft:' + k, ph.soft === 'vide' && k === 'systeme' ? 'Installer le système' : t)).join('')}</div></div>
      <div class="tests">${s.ups.includes('banc') ? btn('banc', 'Banc de test : tout essayer') : ''}${tests(ph, s.ups).map((k) => btn('test:' + k, TESTS[k].name, '', !runTest(ph, k).ok)).join('')}${KINDS[ph.kind].ox && s.ups.includes('microscope') ? btn('nettoyer', 'Nettoyer les contacts', '', !runTest(ph, 'micro').ok) : ''}</div></section>
      ${out.length && ph.build !== null ? `<section id="loose">${out.map((id) => `<div><span>${ph.build ? `${D[id].name}${ph.build[id] ? ` <small class="mute">${B.item(id, ph.build[id], ph.kind).name}</small>` : ''}` : D[id].name}</span>${ph.build ? btn('poser:' + id, 'Poser', next === id ? 'main' : '') : btn('poser:' + id, 'Remettre') + btn('neuve:' + id, `Neuve <span class="num">${D[id].price} €</span>`)}</div>`).join('')}</section>` : ''}`;
    this.hud.querySelector('#meter').scrollTop = top;
  }
}
