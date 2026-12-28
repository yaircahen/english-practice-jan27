// Small celebrations drawn over the screen. Nothing here takes a tap, and everything it adds it removes again.
(function (root) {
  'use strict';
  const doc = () => root.document;
  const still = () => { try { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function box(el) {
    if (!el || !el.getBoundingClientRect || el.isConnected === false) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  const move = (el, frames, opts) => (el && el.animate ? el.animate(frames, opts) : null);
  // an overlay in the body that leaves by itself after `ms`
  function add(cls, x, y, w, h, ms) {
    const d = doc().createElement('div');
    d.className = 'fx ' + cls; d.setAttribute('aria-hidden', 'true');
    if (w !== undefined) { d.style.left = (x - w / 2) + 'px'; d.style.top = (y - h / 2) + 'px'; d.style.width = w + 'px'; d.style.height = h + 'px'; }
    doc().body.appendChild(d);
    setTimeout(() => d.remove(), ms);
    return d;
  }
  function glow(b, ms, delay) {
    const w = clamp(b.w * 1.7, 54, 340), h = clamp(b.h * 1.7, 54, 340), d = add('fx-glow', b.x, b.y, w, h, ms + (delay || 0) + 40);
    move(d, [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: ms, delay: delay || 0, fill: 'both', easing: 'ease-out' });
  }
  // one bubble: out from (x, y), then up
  function bubble(x, y, dx, dy, up, size, ms, delay) {
    const d = add('fx-bubble', x, y, size, size, ms + delay + 40), lift = Math.max(dy - up, 6 - y);
    move(d, [
      { transform: 'translate(0, 0) scale(.3)', opacity: 0 },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: .95, offset: .35 },
      { transform: `translate(${dx * 1.25}px, ${lift}px) scale(1.1)`, opacity: 0 }
    ], { duration: ms, delay, fill: 'both', easing: 'cubic-bezier(.2, .6, .5, 1)' });
  }
  function burst(b, n, spread, up) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-.3, .3), r = rand(.45, 1) * spread;
      bubble(b.x, b.y, Math.cos(a) * r, Math.sin(a) * r * .7, rand(.5, 1) * up, rand(7, 17), rand(620, 850), rand(0, 110));
    }
  }

  const FX = {
    hop(el) {
      const b = box(el); if (!b) return;
      if (still()) return glow(b, 500);
      glow(b, 650);
      if (!el.animate) return;
      if (el.fxHop) el.fxHop.done();
      const old = [el.style.transformBox, el.style.transformOrigin];
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 100%';
      const at = (y, sx, sy, offset) => ({ transform: `translateY(${y}%) scale(${sx}, ${sy})`, offset });
      const anim = el.animate([at(0, 1, 1, 0), at(0, 1.14, .82, .16), at(-24, .92, 1.12, .42), at(0, 1.12, .86, .68), at(-6, .98, 1.03, .83), at(0, 1, 1, 1)], { duration: 660, easing: 'ease-in-out' });
      const done = () => { if (el.fxHop !== h) return; el.fxHop = null; anim.cancel(); el.style.transformBox = old[0]; el.style.transformOrigin = old[1]; };
      const h = el.fxHop = { done };
      setTimeout(done, 690);
    },
    bubbles(el, n) {
      const b = box(el); if (!b) return;
      if (still()) return glow(b, 500);
      burst(b, clamp(n === undefined ? 12 : n, 0, 30), clamp(Math.max(b.w, b.h) * .7, 40, 130), 110);
    },
    ring(el) {
      const b = box(el); if (!b) return;
      if (still()) return glow(b, 500);
      const size = clamp(Math.max(b.w, b.h), 48, 220);
      for (let i = 0; i < 3; i++) {
        const d = add('fx-ring', b.x, b.y, size, size, 900);
        move(d, [{ transform: 'scale(.35)', opacity: 0 }, { opacity: .9 - i * .18, offset: .2 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 620, delay: i * 130, fill: 'both', easing: 'ease-out' });
      }
    },
    rise(el, big) {
      if (!el || !el.querySelectorAll) return;
      const on = el.querySelectorAll('i.on'), dot = on[on.length - 1] || el, b = box(dot); if (!b) return;
      if (still()) return glow(b, 600);
      move(dot, [{ transform: 'scale(1)' }, { transform: 'scale(2.3)', offset: .35 }, { transform: 'scale(.9)', offset: .7 }, { transform: 'scale(1)' }], { duration: 650, easing: 'ease-out' });
      glow(b, 700);
      for (let i = 0; i < 5; i++) bubble(b.x, b.y, rand(-30, 30), rand(4, 26), rand(20, 60), rand(6, 11), rand(600, 800), i * 60);
      if (!big) return;
      const lamp = add('fx-lamp', 0, 0, undefined, undefined, 1180);
      move(lamp, [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 1140, fill: 'both', easing: 'ease-in-out' });
      const W = root.innerWidth, H = root.innerHeight;
      for (let i = 0; i < 18; i++) bubble(W * (i + rand(.1, .9)) / 18, H - rand(10, H * .35), rand(-20, 20), -rand(40, 110), rand(120, H * .45), rand(8, 22), rand(750, 950), rand(0, 180));
    },
    light(fromEl, toEl) {
      const to = box(toEl); if (!to) return;
      if (still()) return glow(to, 500);
      const from = box(fromEl);
      const pulse = () => {
        glow(to, 340);
        if (toEl.isConnected !== false) move(toEl, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      };
      if (!from || !doc().body.animate) return pulse();
      const dx = to.x - from.x, dy = to.y - from.y, lift = clamp(Math.hypot(dx, dy) * .3, 40, 160);
      // the arc bows upward, or downward when there is no room above
      const bow = Math.min(from.y, to.y) > lift * .6 ? -lift : lift;
      const d = add('fx-light', from.x, from.y, 16, 16, 560);
      const frames = []; for (let i = 0; i <= 10; i++) { const t = i / 10; frames.push({ transform: `translate(${dx * t}px, ${dy * t + bow * 2 * t * (1 - t)}px) scale(${1 + Math.sin(t * Math.PI) * .5})` }); }
      move(d, frames, { duration: 520, fill: 'both', easing: 'ease-in-out' });
      setTimeout(pulse, 520);
    }
  };
  root.FX = FX;
  if (typeof module !== 'undefined' && module.exports) module.exports = FX;
})(typeof window !== 'undefined' ? window : globalThis);
