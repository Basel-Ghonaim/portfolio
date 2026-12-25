import { useEffect, useRef, useState } from 'react';

import { FILM_CONTROLS, type Film } from '../content/film.ts';
import { useAside } from '../dock/aside.ts';
import { say } from '../language/say.ts';
import { clamp, isStill, isWide } from '../motion.ts';
import { playInView } from '../rows/clips.ts';
import { dottedMove } from '../rows/dottedPath.ts';

/** The film, with its approved storyboard as its timeline: a tap on a frame takes the film there. */
export function FilmReel({ film }: { film: Film }) {
  const { scenes } = film;
  const [now, setNow] = useState(0);
  const shown = scenes[now];
  const [isLoud, setIsLoud] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const board = useRef<HTMLOListElement>(null);
  const path = useRef<SVGPathElement>(null);
  const rider = useRef<HTMLElement>(null);
  const reel = useAside<HTMLDivElement>('on the screen');

  useEffect(() => (video.current ? playInView(video.current, 0.35) : undefined), []);

  useEffect(() => {
    const player = video.current;
    const list = board.current;
    if (player === null || list === null) return;
    let stops: number[] = [];
    let frame = 0;

    /** Puts the key where the film is, between its scene's frame and the next one. */
    const ride = () => {
      const time = player.currentTime;
      const scene = Math.max(
        0,
        scenes.findLastIndex(({ at }) => time >= at - 0.02),
      );
      setNow(scene);
      const start = scenes[scene]?.at ?? 0;
      const end = scenes[scene + 1]?.at ?? film.length;
      const from = stops[scene] ?? 0;
      const y =
        from + ((stops[scene + 1] ?? from) - from) * clamp((time - start) / (end - start), 0, 1);
      if (rider.current) rider.current.style.transform = `translateY(${String(y)}px)`;
    };
    const follow = () => {
      ride();
      frame = player.paused ? 0 : requestAnimationFrame(follow);
    };
    const lay = () => {
      const frames = Array.from(list.querySelectorAll<HTMLElement>('.frame'));
      stops = [...frames.map((item) => item.offsetTop + item.offsetHeight / 2), list.offsetHeight];
      const wide = isWide();
      const x = wide ? 17 : 11;
      const size = wide ? 7 : 5;
      const moves = stops
        .slice(1)
        .map((y, index) =>
          dottedMove({ x, y: stops[index] ?? 0 }, { x, y }, wide ? 9 : 7, wide ? 1.8 : 1.4),
        );
      const keys = stops.slice(0, -1).map((y) => {
        const s = String(size);
        return `M${String(x)} ${String(y - size)}l${s} ${s}l-${s} ${s}l-${s} -${s}z`;
      });
      path.current?.setAttribute('d', [...moves, ...keys].join(''));
      ride();
    };
    const onPlay = () => {
      cancelAnimationFrame(frame);
      follow();
    };
    player.addEventListener('play', onPlay);
    player.addEventListener('seeked', ride);
    const resized = new ResizeObserver(lay);
    resized.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      player.removeEventListener('play', onPlay);
      player.removeEventListener('seeked', ride);
      resized.disconnect();
    };
  }, [scenes, film.length]);

  const goTo = (scene: number) => {
    const player = video.current;
    if (player === null) return;
    player.currentTime = (scenes[scene]?.at ?? 0) + 0.05;
    setNow(scene);
    if (!isStill()) player.play().catch(() => undefined);
  };

  const switchSound = () => {
    const player = video.current;
    if (player === null) return;
    player.muted = isLoud;
    if (!isLoud) {
      player.currentTime = 0;
      player.play().catch(() => undefined);
    }
    setIsLoud(!isLoud);
  };

  return (
    <>
      <div className="sub what">
        <h3>{say(film.title)}</h3>
        <p>{say(film.about)}</p>
      </div>
      <div ref={reel} className="reel">
        <div className="screen">
          <video
            ref={video}
            src={film.video}
            poster={film.poster}
            aria-label={say(film.title)}
            muted
            loop
            playsInline
            preload="metadata"
          />
          <button type="button" className="snd" onClick={switchSound}>
            {say(isLoud ? FILM_CONTROLS.mute : FILM_CONTROLS.unmute)}
          </button>
        </div>
        <ol ref={board} aria-label={say(FILM_CONTROLS.storyboard)} className="board">
          <li aria-hidden className="motion">
            <svg className="path">
              <path ref={path} />
            </svg>
            <i ref={rider} className="rider" />
          </li>
          {scenes.map((scene, index) => (
            <li key={scene.at} className={index === now ? 'frame on' : 'frame'}>
              <button
                type="button"
                aria-label={say(scene.title)}
                onClick={() => {
                  goTo(index);
                }}
              >
                <img src={scene.picture} alt="" />
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="scene">
        <b>{shown && say(shown.title)}</b>
        <p>{shown && say(shown.note)}</p>
      </div>
    </>
  );
}
