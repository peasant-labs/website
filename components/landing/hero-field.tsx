"use client";

import { useOnScreen, useReducedMotion } from "@/components/landing/use-motion";
import { useEffect, useRef } from "react";

/** one character cell, in CSS pixels */
const CELL = { x: 8, y: 14 } as const;
/** the space between two stalks of the front row, and of the row behind it */
const GAP = { near: 72, far: 58 } as const;
/** how long the field takes to stand up, once */
const GROW_MS = 1800;
/** when the wind has died down and the field stands still for good: under five seconds, so nothing moves beside the words for longer */
const STILL_MS = 4800;
/** where the one ripe stalk stands across the screen: beside the film, never behind it */
const RIPE_AT = 0.9;
/** a wind this slow needs no more pictures than this */
const FRAME_MS = 1000 / 30;

type Stalk = { x: number; height: number; ear: number; phase: number; ripe: boolean };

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
    stalks.push({ x: at, height: height * tall * scale, ear: 5 + Math.floor(next() * 3), phase: next() * 6.28, ripe: false });
  }
  return stalks;
}

/** `wind` is how far a stalk's top moves, in pixels; without it each keeps its own slight lean */
function drawStalk(pen: CanvasRenderingContext2D, stalk: Stalk, ground: number, grown: number, seconds: number, wind: number) {
  const rows = Math.round((stalk.height * grown) / CELL.y);
  const lean = Math.sin(stalk.phase) * 7;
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
 * The ground the hero's film stands on: a field of wheat drawn in characters,
 * one stalk ripe. It stands up once, one wind passes through it, and then it is still. It says
 * nothing the words above it do not, so it is hidden from a screen reader.
 * Reduced motion gets the still field at once.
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
    if (!board || !pen) return;
    let width = 0;
    let height = 0;
    let near: Stalk[] = [];
    let far: Stalk[] = [];
    let colors = { ink: "", dim: "", ripe: "" };
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      since.current ??= now;
      const age = reduced ? STILL_MS : Math.min(STILL_MS, now - since.current);
      const grown = 1 - Math.pow(1 - Math.min(1, age / GROW_MS), 4);
      const seconds = age / 1000;
      const wind = Math.pow(1 - age / STILL_MS, 1.5);
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = colors.dim;
      pen.globalAlpha = 0.6;
      for (const stalk of far) drawStalk(pen, stalk, height, grown, seconds, 14 * wind);
      pen.globalAlpha = 1;
      for (const stalk of near) {
        pen.fillStyle = stalk.ripe ? colors.ripe : colors.ink;
        drawStalk(pen, stalk, height, grown, seconds, 24 * wind);
      }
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
      colors = { ink: token("--field-ink"), dim: token("--field-dim"), ripe: token("--field-ripe") };
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.font = `${style.fontWeight} 14px ${style.fontFamily}`;
      pen.textAlign = "center";
      far = plant(width, height, GAP.far, 11, 0.82);
      near = plant(width, height, GAP.near, 29, 1);
      const ripe = near.reduce((best, stalk) => (Math.abs(stalk.x - width * RIPE_AT) < Math.abs(best.x - width * RIPE_AT) ? stalk : best), near[0]);
      if (ripe) { ripe.ripe = true; ripe.height = height * 0.94; ripe.ear = 7; }
      draw(performance.now());
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(now);
      if (since.current !== null && now - since.current >= STILL_MS) settle();
    };
    const settle = () => {
      cancelAnimationFrame(frame);
      board.dataset.field = "still";
    };

    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    const themed = new MutationObserver(measure);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts?.ready.then(measure).catch(() => {});
    if (reduced) settle();
    else if (onScreen && board.dataset.field !== "still") frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      themed.disconnect();
    };
  }, [reduced, onScreen]);

  return (
    <div ref={place} className="lp-field" aria-hidden="true">
      <canvas ref={canvas} className="lp-field-board" data-field="moving" />
    </div>
  );
}
