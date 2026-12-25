import './style.css'
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const racine = document.documentElement, sections = $$('main>section'), pans = sections.map(s => $('.panneau', s)), liens = $$('.chapitres a')
const FIN = sections.length - 1, PARCOURS = 8, listes = $$('[data-pas]').map(l => ({ i: sections.indexOf(l.closest('section')), p: l.dataset.pas.split(' ').map(Number), li: $$('li', l) }))
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (a, b, x) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x) }

// titres decoupes en lettres ; le lecteur d'ecran lit le mot entier
for (const h of $$('h1 .mot, .titre:not(.petit)')) {
  let i = h.classList.contains('mot') ? $$('h1 .mot').indexOf(h) * 5 : 0
  const texte = h.textContent, lu = document.createElement('span'), vu = document.createElement('span'); lu.className = 'lu'; lu.textContent = texte; h.textContent = ''; vu.setAttribute('aria-hidden', 'true')
  texte.split(' ').forEach((m, k) => { const w = document.createElement('span'); w.className = 'm'; for (const c of m) { const l = document.createElement('span'); l.className = 'l'; l.style.setProperty('--i', i++); l.textContent = c; w.append(l) } vu.append(k ? ' ' : '', w) })
  h.append(lu, vu)
}

let monde = null, simple = false, haut = [], tour = 0, avant = 0
const mode = $('#mode')
function mesures() { const vh = innerHeight; if (!simple) sections.forEach(s => { s.style.height = s.dataset.h * (innerWidth < 821 ? .92 : 1) + 'svh' }); haut = sections.map(s => ({ y: s.offsetTop, h: s.offsetHeight })); const d = haut.at(-1); d.h = Math.max(1, d.h - vh) }
function avance() { const y = scrollY; let i = haut.length - 1; while (i > 0 && y < haut[i].y) i--; return Math.min(sections.length, i + borne((y - haut[i].y) / haut[i].h)) }
const aller = (i, t, net) => { const s = haut[i]; scrollTo({ top: s.y + s.h * t + 1, behavior: calme || net ? 'instant' : 'smooth' }) }
const arret = i => [0, .3, .4, .45, .3, .35, .4, .6, .1, .8][i]

function habiller(u) {
  const n = Math.min(FIN, Math.floor(u))
  pans.forEach((p, i) => { const l = u - i, o = i === 0 ? 1 - doux(.2, .46, l) : i === FIN ? doux(.08, .3, l) : i === PARCOURS ? doux(0, .03, l) * (1 - doux(.965, .995, l)) : doux(.08, .17, l) * (1 - doux(.8, .9, l)); p.style.setProperty('--o', o.toFixed(3)); p.classList.toggle('actif', o > .35) })
  racine.classList.toggle('entre', u > .6)
  liens.forEach((a, i) => { const ici = i === n; a.classList.toggle('ici', ici); ici ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') })
  for (const { i, p, li } of listes) li.forEach((l, k) => l.classList.toggle('vu', u - i > p[0] + k * p[1]))
  const k = (u - PARCOURS - .02) / .86 * 5 - .5; $$('article', pans[PARCOURS]).forEach((a, j) => { const d = k - j, v = 1 - doux(.3, .52, Math.abs(d)); a.style.setProperty('--a', v.toFixed(3)); a.style.setProperty('--y', (-d * 90).toFixed(1) + 'px'); a.classList.toggle('la', v > .5) })
}
function boucle(ms) {
  if (simple || !monde) { tour = 0; return } tour = requestAnimationFrame(boucle); if (document.hidden) { avant = ms; return }
  const dt = (ms - avant) || 16; avant = ms; habiller(monde.image(avance(), dt / 1000)); monde.mesurer(dt)
}
function choisir(v, retenir) { const u = haut.length && !simple ? avance() : 0; simple = v; racine.classList.toggle('simple', v); mode.setAttribute('aria-pressed', v); mode.textContent = v ? 'Version immersive' : 'Version simple'; sections.forEach(s => { s.style.height = '' }); mesures()
  if (retenir) scrollTo({ top: v ? sections[Math.min(FIN, Math.floor(u))].offsetTop - 60 : 0 }); if (!v) demarrer() }
async function demarrer() {
  if (!monde) { try { const [{ creerMonde }] = await Promise.all([import('./monde.js'), Promise.race([document.fonts.load('800 120px "Archivo Variable"', 'Éé'), new Promise(ok => setTimeout(ok, 3000))])]); monde = creerMonde($('#monde'), { calme }); await monde.pret } catch (e) { console.warn('3D indisponible, version simple affichée', e); monde = null; choisir(true); mode.hidden = true; return } }
  racine.classList.add('pret'); versAncre(); if (!tour) { avant = performance.now(); tour = requestAnimationFrame(boucle) }
}

mode.addEventListener('click', () => choisir(!simple, true))
addEventListener('resize', mesures); document.fonts?.ready.then(mesures)
addEventListener('pointermove', e => { if (monde) { monde.souris.x = e.clientX / innerWidth * 2 - 1; monde.souris.y = e.clientY / innerHeight * 2 - 1 } }, { passive: true })
function versAncre() { if (simple) return; const i = sections.findIndex(s => '#' + s.id === location.hash); if (i >= 0) requestAnimationFrame(() => aller(i, arret(i), true)) }
addEventListener('hashchange', versAncre)
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || simple) return; const i = sections.findIndex(s => '#' + s.id === a.getAttribute('href')); if (i < 0) return; e.preventDefault(); aller(i, arret(i)); if (a.classList.contains('evite') || a.classList.contains('petit-bouton')) $('a,button', pans[i])?.focus({ preventScroll: true }) })
$('#legal-ouvre').addEventListener('click', () => $('#legal').showModal())
// au clavier, la scene suit l'element atteint
document.addEventListener('focusin', e => { if (simple || !e.target.matches(':focus-visible')) return; const s = e.target.closest('main>section'); if (!s) return; const i = sections.indexOf(s), t = arret(i); if (Math.abs(avance() - i - t) > .06) aller(i, t, true) })

let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2') } catch { /* pas de 3D */ }
mesures(); pans[0].style.setProperty('--o', 1)
requestAnimationFrame(() => requestAnimationFrame(() => pans[0].classList.add('actif')))
if (!gl || navigator.connection?.saveData) { choisir(true); if (!gl) mode.hidden = true } else demarrer()
if (import.meta.env.DEV) window.__cv = { voir(u) { const i = Math.min(FIN, Math.floor(u)); scrollTo(0, haut[i].y + haut[i].h * (u - i)); monde?.aller(u) }, etat: () => monde.etat(), avance }
