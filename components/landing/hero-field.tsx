"use client";

import { useOnScreen, useReducedMotion } from "@/components/landing/use-motion";
import { useEffect, useRef } from "react";

/** one character cell, in CSS pixels: small, so the field reads as far away */
const CELL = { x: 6, y: 11 } as const;
const TYPE = "11px";
/** the space between two stalks of the front row, and of the row behind it */
const GAP = { near: 60, far: 46 } as const;
/** how strongly each row is drawn: a ground behind the film, never beside it in weight */
const STRENGTH = { near: 0.5, far: 0.5, ripe: 0.7 } as const;
/** how far the wind moves a stalk's top, in pixels */
const WIND = { near: 9, far: 5 } as const;
/** how far a stalk's top leans toward the cursor at most, in pixels; the row behind leans less, so the field has depth */
const LEAN = { near: 16, far: 8 } as const;
/** how far from the cursor a stalk still feels it, in pixels */
const REACH = 320;
/** how long a stalk takes to follow the cursor most of the way */
const FOLLOW_MS = 220;
/** how long the field takes to stand up, once */
const GROW_MS = 1800;
/** when the wind has died down: under five seconds, so nothing moves on its own beside the words for longer */
const STILL_MS = 4800;
/** where the one ripe stalk stands across the screen: beside the film where there is room */
const RIPE_AT = 0.9;

type Stalk = { x: number; height: number; ear: number; phase: number; ripe: boolean; lean: number };

/* the same field on every visit: a small fixed sequence in place of chance */
function sequence(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Stalks across one row: tall enough for their heads to show over the film, a little taller at the sides. */
function plant(width: number, height: number, gap: number, seed: number, scale: number): Stalk[] {
  const next = sequence(seed);
  const stalks: Stalk[] = [];
  for (let x = gap / 2; x < width; x += gap) {
    const at = x + (next() - 0.5) * gap * 0.5;
    const side = Math.min(1, Math.abs(at - width / 2) / Math.min(width / 2, 720));
    const tall = 0.9 + 0.04 * side * side + (next() - 0.5) * 0.1;
    stalks.push({ x: at, height: height * tall * scale, ear: 5 + Math.floor(next() * 3), phase: next() * 6.28, ripe: false, lean: 0 });
  }
  return stalks;
}

/** where the cursor wants a stalk's top: toward it, most at half its reach, and hardly at all beyond it */
function pull(stalk: Stalk, cursor: number | null, most: number) {
  if (cursor === null) return 0;
  const away = (cursor - stalk.x) / REACH;
  // 3.3 brings the curve's highest point to `most`
  return most * 3.3 * away * Math.exp(-2 * away * away);
}

/** `wind` is how far a stalk's top moves on its own, in pixels; without it each keeps its own slight lean */
function drawStalk(pen: CanvasRenderingContext2D, stalk: Stalk, ground: number, grown: number, seconds: number, wind: number) {
  const rows = Math.round((stalk.height * grown) / CELL.y);
  const lean = Math.sin(stalk.phase) * 5 + stalk.lean;
  const gust = Math.sin(seconds * 1.6 - stalk.x * 0.005);
  const at = (row: number) => {
    const up = row / Math.max(1, stalk.height / CELL.y);
    return stalk.x + (lean + gust * wind) * up * up;
  };
  const neck = rows - stalk.ear;
  for (let row = 0; row < rows; row += 1) {
    const x = at(row);
    const y = ground - row * CELL.y;
    if (row < neck) {
      pen.fillText("|", x, y);
      continue;
    }
    pen.fillText(row === rows - 1 ? "'" : "|", x, y);
    if (row === rows - 1) continue;
    pen.fillText("\\", x - CELL.x, y);
    pen.fillText("/", x + CELL.x, y);
  }
}

/**
 * The ground behind the hero's film: a field of wheat drawn in characters, far
 * off, one stalk ripe. It stands up once, a light wind passes through it, and
 * then it moves only with the reader's own cursor: stalks lean toward it and
 * come back when it leaves. It says nothing the words above it do not, so it
 * is hidden from a screen reader. Reduced motion gets the still field at once.
 */
export function HeroField() {
  const place = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(place);
  const since = useRef<number | null>(null);

  useEffect(() => {
    const board = canvas.current;
    const pen = board?.getContext("2d");
    const hero = place.current?.closest("section");
    if (!board || !pen || !hero) return;
    let width = 0;
    let height = 0;
    let near: Stalk[] = [];
    let far: Stalk[] = [];
    let colors = { near: "", far: "", ripe: "" };
    let cursor: number | null = null;
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      since.current ??= now;
      const age = reduced ? STILL_MS : Math.min(STILL_MS, now - since.current);
      const grown = 1 - Math.pow(1 - Math.min(1, age / GROW_MS), 4);
      const seconds = age / 1000;
      const wind = Math.pow(1 - age / STILL_MS, 1.5);
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = colors.far;
      pen.globalAlpha = STRENGTH.far;
      for (const stalk of far) drawStalk(pen, stalk, height, grown, seconds, WIND.far * wind);
      for (const stalk of near) {
        pen.fillStyle = stalk.ripe ? colors.ripe : colors.near;
        pen.globalAlpha = stalk.ripe ? STRENGTH.ripe : STRENGTH.near;
        drawStalk(pen, stalk, height, grown, seconds, WIND.near * wind);
      }
    };
    /** Every stalk a step nearer to where the cursor wants it; true while one still has some way to go. */
    const follow = (elapsed: number) => {
      const step = 1 - Math.exp(-elapsed / FOLLOW_MS);
      let going = false;
      for (const [row, most] of [[near, LEAN.near], [far, LEAN.far]] as const) {
        for (const stalk of row) {
          const left = pull(stalk, cursor, most) - stalk.lean;
          if (Math.abs(left) < 0.05) { stalk.lean += left; continue; }
          stalk.lean += left * step;
          going = true;
        }
      }
      return going;
    };
    const measure = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = board.clientWidth;
      height = board.clientHeight;
      board.width = Math.round(width * ratio);
      board.height = Math.round(height * ratio);
      const style = getComputedStyle(board);
      // the tokens themselves: `color` would still hold the old theme's ink while the page fades to the new one
      const token = (name: string) => style.getPropertyValue(name).trim();
      colors = { near: token("--field-near"), far: token("--field-far"), ripe: token("--field-ripe") };
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.font = `${style.fontWeight} ${TYPE} ${style.fontFamily}`;
      pen.textAlign = "center";
      far = plant(width, height, GAP.far, 11, 0.82);
      near = plant(width, height, GAP.near, 29, 1);
      const ripe = near.reduce((best, stalk) => (Math.abs(stalk.x - width * RIPE_AT) < Math.abs(best.x - width * RIPE_AT) ? stalk : best), near[0]);
      if (ripe) { ripe.ripe = true; ripe.height = height * 0.94; ripe.ear = 7; }
      draw(performance.now());
    };
    const tick = (now: number) => {
      // a frame after a pause counts as one frame, so nothing jumps
      const going = follow(Math.min(50, now - last));
      last = now;
      draw(now);
      if (!going && since.current !== null && now - since.current >= STILL_MS) {
        frame = 0;
        board.dataset.field = "still";
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      if (frame) return;
      board.dataset.field = "moving";
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const moved = (event: PointerEvent) => {
      // a finger scrolls the page; only a cursor rests over the field
      if (event.pointerType !== "mouse") return;
      cursor = event.clientX - board.getBoundingClientRect().left;
      run();
    };
    const gone = () => {
      if (cursor === null) return;
      cursor = null;
      run();
    };

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    const themed = new MutationObserver(measure);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts?.ready.then(measure).catch(() => {});
    if (reduced) board.dataset.field = "still";
    else if (onScreen) {
      if (since.current === null || performance.now() - since.current < STILL_MS) run();
      hero.addEventListener("pointermove", moved, { passive: true });
      hero.addEventListener("pointerleave", gone);
    }
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      themed.disconnect();
      hero.removeEventListener("pointermove", moved);
      hero.removeEventListener("pointerleave", gone);
    };
  }, [reduced, onScreen]);

  return (
    <div ref={place} className="lp-field" aria-hidden="true">
      <canvas ref={canvas} className="lp-field-board" data-field="moving" />
    </div>
  );
}
