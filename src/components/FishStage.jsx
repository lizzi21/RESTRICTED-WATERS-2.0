import { useEffect } from 'react';
import { FISH_IMAGES } from '../data/music.js';

export default function FishStage({ index, playing, lightMode = 'soft' }) {
  useEffect(() => {
    const preloaded = FISH_IMAGES.map((src) => {
      const image = new Image();
      image.src = src;
      image.decode?.().catch(() => {});
      return image;
    });
    return () => { preloaded.length = 0; };
  }, []);

  return (
    <section className={`fish-stage ${playing ? 'is-live' : ''}`} aria-label="Рыбы сменяются в музыкальном ритме">
      <div className="fish-stage__picture">
        <span key={`${index}-${lightMode}`} className={`fish-stage__halo fish-stage__halo--${lightMode}`}
          aria-hidden="true" />
        <img
          src={FISH_IMAGES[index]}
          alt={`Рыба ${index + 1} из ${FISH_IMAGES.length}`}
          className="fish-stage__image"
          draggable="false"
        />
      </div>
    </section>
  );
}
