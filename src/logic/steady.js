/* Souris verrouillée : sous Windows, Chrome glisse parfois un grand mouvement inverse au milieu d'un geste rapide.
   Un tel saut est retenu : rendu si le mouvement suivant va dans le même sens (vrai demi-tour), jeté sinon. */
export class Steady {
  constructor() { this.x = this.y = this.t = 0; this.held = null; }
  feed(dx, dy, t) {
    if (t - this.t > 100) { this.x = this.y = 0; this.held = null; }
    this.t = t;
    const odd = (d, p) => Math.abs(d) > 50 && d * p < 0 && Math.abs(d) > 2 * Math.abs(p), h = this.held; this.held = null;
    if (h) { const same = h[0] * dx + h[1] * dy > 0; this.x = dx; this.y = dy; return same ? [h[0] + dx, h[1] + dy] : [dx, dy]; }
    if (odd(dx, this.x) || odd(dy, this.y)) { this.held = [dx, dy]; return [0, 0]; }
    this.x = dx; this.y = dy; return [dx, dy];
  }
}
