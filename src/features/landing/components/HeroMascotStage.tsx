import { useEffect, useRef, useState } from 'react';
import b03xHeroEntrance from '../assets/b03x-hero-entrance.mp4';
import b03xHeroEmpty from '../assets/b03x-hero-empty.jpg';
import b03xHeroMascoteJoia from '../assets/b03x-hero-mascote-joia.jpg';

interface HeroMascotStageProps {
  variant: 'desktop' | 'mobile';
  className?: string;
}

const HeroMascotStage = ({ variant, className = '' }: HeroMascotStageProps) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [fallbackStatic, setFallbackStatic] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    return false;
  });

  const [phase, setPhase] = useState<'entering' | 'settled'>(() => (fallbackStatic ? 'settled' : 'entering'));

  useEffect(() => {
    if (fallbackStatic || phase === 'settled') return;

    const stageEl = stageRef.current;
    const videoEl = videoRef.current;
    if (!stageEl || !videoEl) return;

    let started = false;

    const tryStart = () => {
      if (started) return;
      // Only start playback on the responsive variant that is actually visible
      if (stageEl.offsetWidth === 0 || stageEl.offsetHeight === 0) return;
      started = true;

      // Ensure muted attributes are set imperatively for strict iOS/Safari autoplay policies
      videoEl.muted = true;
      videoEl.defaultMuted = true;

      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setFallbackStatic(true);
          setPhase('settled');
        });
      }
    };

    tryStart();

    const ro = new ResizeObserver(() => {
      tryStart();
    });
    ro.observe(stageEl);

    return () => {
      ro.disconnect();
    };
  }, [fallbackStatic, phase]);

  return (
    <div
      ref={stageRef}
      data-hero-stage={variant}
      data-stage-phase={phase}
      className={`rv-hero-stage relative w-full aspect-[16/9] overflow-hidden select-none ${className}`}
    >
      {fallbackStatic ? (
        <img
          src={b03xHeroMascoteJoia}
          alt="Zé Volt sorrindo e fazendo sinal de jóia com as duas mãos ao lado do Leapmotor B03X branco conectado ao carregador elétrico"
          className="absolute inset-0 w-full h-full object-contain block pointer-events-none"
          loading="eager"
          decoding="async"
        />
      ) : (
        <video
          ref={videoRef}
          src={b03xHeroEntrance}
          poster={b03xHeroEmpty}
          width={1920}
          height={1080}
          muted
          playsInline
          preload="auto"
          aria-label="Zé Volt chegando dirigindo o Leapmotor B03X branco, descendo do carro, dando um jóia, buscando o carregador, conectando no carro e mantendo o sinal de jóia com as duas mãos"
          className="absolute inset-0 w-full h-full object-contain block pointer-events-none"
          onEnded={() => setPhase('settled')}
          onError={() => {
            setFallbackStatic(true);
            setPhase('settled');
          }}
        />
      )}
    </div>
  );
};

export default HeroMascotStage;
