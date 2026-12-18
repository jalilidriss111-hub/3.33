// Fade-to-black + title cards, driven by game clock.
export class SceneTransition {
  constructor(fsmRef) { this.el = document.getElementById('fade'); this.card = document.getElementById('card'); this.a = 0; this.fsm = fsmRef; this.el.style.opacity = 0; }
  set(a) { this.a = a; this.el.style.opacity = a; }
  fade(to, sec) { const from = this.a; if (sec <= 0) { this.set(to); return Promise.resolve(); } return this.fsm.anim(sec, (p) => this.set(from + (to - from) * p)); }
  showCard(title, sub) { this.card.innerHTML = `<h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}`; this.card.classList.add('on'); }
  hideCard() { this.card.classList.remove('on'); }
}
