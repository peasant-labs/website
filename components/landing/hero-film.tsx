"use client";

import { useOnScreen, useReducedMotion } from "@/components/landing/use-motion";
import { artSrc } from "@/lib/art-src";
import { HERO } from "@/lib/landing";
import { currentTheme, subscribeToTheme, type Theme } from "@/lib/theme";
import { PauseIcon, PlayIcon } from "@peasant-labs/fairtrade/icons";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** what the hero shows: the still, or the film running or holding its frame */
const FILM_STATE = { still: "still", playing: "playing", paused: "paused" } as const;
type FilmState = (typeof FILM_STATE)[keyof typeof FILM_STATE];

const TONES: readonly Theme[] = ["dark", "light"];

/* below this the film is at most a phone's width, where the small file is as sharp */
const SMALL = "(max-width: 47.99rem)";

/** Asks for a tone's film, in the size for this screen. */
function load(film: HTMLVideoElement, tone: Theme) {
  if (!film.src) film.src = artSrc((window.matchMedia(SMALL).matches ? HERO.film.small : HERO.film.wide)[tone]);
  // the attribute React leaves out of the markup; without it a browser refuses to start on its own
  film.muted = true;
}

/** True once the page has loaded and the reader did not ask to save data: the film never competes with the page. */
function useRoomForFilm() {
  const [room, setRoom] = useState(false);
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return;
    const open = () => setRoom(true);
    if (document.readyState === "complete") {
      const soon = window.setTimeout(open, 0);
      return () => window.clearTimeout(soon);
    }
    window.addEventListener("load", open, { once: true });
    return () => window.removeEventListener("load", open);
  }, []);
  return room;
}

/**
 * The hero's film: a session opened in peasant, its key hidden, published and
 * shared with a collective.
 *
 * The page carries a still, the film's own first frame, in the film's place and
 * shape, so nothing waits and nothing moves. It does not fade in with the words
 * above it: a browser times the page by the largest thing it can already see,
 * and a still that arrives late hands that place to the film. The film is asked for once the
 * page has loaded and the still is on screen; it plays without sound, over and
 * over (its last frame leads into its first), and holds while nobody can see
 * it. One quiet button beside it stops it and starts it again, since it would
 * never stop by itself. Reduced motion, data saving and a film that cannot
 * play keep the still, with no button.
 *
 * It has no frame: it stands before the field of wheat on the page's own
 * colour, and its edges fade out, so no stalk shows through its middle. It is
 * drawn once per theme, and only the reader's own is fetched. When they change
 * theme the film they are watching is turned round on the spot, and the other
 * one takes over at the same moment of it as soon as it is there.
 */
export function HeroFilm() {
  const figure = useRef<HTMLElement>(null);
  const films = useRef<Partial<Record<Theme, HTMLVideoElement | null>>>({});
  const theme = useSyncExternalStore<Theme>(subscribeToTheme, currentTheme, () => "dark");
  const reduced = useReducedMotion();
  const onScreen = useOnScreen(figure);
  const room = useRoomForFilm();
  const [failed, setFailed] = useState(false);
  // the reader stopped it
  const [held, setHeld] = useState(false);
  const [state, setState] = useState<FilmState>(FILM_STATE.still);
  // the tones whose still has arrived, and the tone of the film that has played
  const [stills, setStills] = useState<readonly Theme[]>([]);
  const [played, setPlayed] = useState<Theme | null>(null);
  const wanted = room && !reduced && !failed;
  const running = wanted && !held && onScreen;
  const tone = played ?? theme;

  useEffect(() => {
    const film = films.current[tone];
    if (!film || !running) return;
    load(film, tone);
    let left = false;
    film.play().catch(() => {
      // leaving the screen interrupts a start; anything else means this browser will not play it
      if (!left) setFailed(true);
    });
    return () => {
      left = true;
      film.pause();
    };
  }, [running, tone]);

  // after a change of theme: the new film comes to the old one's moment behind it, then takes its place
  useEffect(() => {
    const from = films.current[tone];
    const to = films.current[theme];
    if (!wanted || theme === tone || !from || !to) return;
    let waiting = false;
    let done = false;
    const meet = () => {
      if (waiting) return;
      waiting = true;
      from.pause();
      to.pause();
      to.currentTime = from.currentTime;
    };
    const take = () => {
      if (!waiting) return;
      done = true;
      setPlayed(theme);
    };
    to.addEventListener("playing", meet);
    to.addEventListener("seeked", take);
    load(to, theme);
    // some phones fetch a film only when it is asked to play; without it the old film stays, turned round
    to.play().catch(() => {});
    return () => {
      to.removeEventListener("playing", meet);
      to.removeEventListener("seeked", take);
      if (!done) {
        to.pause();
        if (waiting && running) from.play().catch(() => {});
      }
    };
  }, [wanted, running, theme, tone]);

  const { width, height } = HERO.film;
  return (
    <div className="lp-film-place">
      <figure
        ref={figure}
        className="lp-film"
        role="img"
        aria-label={HERO.film.label}
        data-film={wanted ? state : FILM_STATE.still}
      >
        {/* lazy, so that the still of the other theme, which is not shown, is not fetched */}
        {TONES.map((each) => (
          <Image
            key={each}
            src={artSrc(HERO.film.still[each])}
            alt=""
            width={width}
            height={height}
            unoptimized
            loading="lazy"
            fetchPriority="high"
            className="lp-film-still"
            data-tone={each}
            data-stand-in={each !== theme && stills.includes(each) && !stills.includes(theme) ? "" : undefined}
            onLoad={() => setStills((now) => (now.includes(each) ? now : [...now, each]))}
          />
        ))}
        {/* the film being watched is the last, so it covers the one that will take its place */}
        {(theme === tone ? [tone] : [theme, tone]).map((each) => (
          <video
            key={each}
            ref={(film) => { films.current[each] = film; }}
            className="lp-film-video"
            data-tone={each}
            data-stand-in={each !== theme ? "" : undefined}
            width={width}
            height={height}
            muted
            loop
            playsInline
            disablePictureInPicture
            preload="none"
            tabIndex={-1}
            aria-hidden="true"
            onPlaying={() => {
              if (each !== tone) return;
              setPlayed(each);
              setState(FILM_STATE.playing);
            }}
            onPause={() => { if (each === tone) setState((now) => (now === FILM_STATE.playing ? FILM_STATE.paused : now)); }}
            onError={() => { if (each === tone) setFailed(true); }}
          />
        ))}
      </figure>
      {wanted && (
        <button type="button" className="lp-film-hold" aria-label={held ? HERO.film.play : HERO.film.pause} onClick={() => setHeld((now) => !now)}>
          {held ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
