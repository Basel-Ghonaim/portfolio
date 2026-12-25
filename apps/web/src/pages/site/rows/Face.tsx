import { useEffect, useRef } from 'react';

import type { Show } from '../viewer/show.ts';
import { playInView } from './clips.ts';

type FaceProps = {
  show: Show;
  /** The row has come near the screen, or the work is among its first: a clip's cover loads then. */
  isNear: boolean;
};

/** What a row shows of a work: a silent clip, a cover, or a project's first posts together. */
export function Face({ show, isNear }: FaceProps) {
  if (show.kind === 'video') {
    return <Clip src={show.clipUrl} poster={isNear ? show.coverUrl : undefined} />;
  }
  if (show.kind === 'image') return <Picture src={show.src} />;
  return show.images
    .slice(0, show.tall ? 6 : 4)
    .map((image) => <Picture key={image} src={image} />);
}

const Picture = ({ src }: { src: string }) => (
  <img src={src} alt="" loading="lazy" decoding="async" />
);

function Clip({ src, poster }: { src: string; poster: string | undefined }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => (video.current ? playInView(video.current) : undefined), []);
  return <video ref={video} src={src} poster={poster} muted loop playsInline preload="none" />;
}
