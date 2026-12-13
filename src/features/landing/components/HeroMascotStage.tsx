import { useEffect, useRef, useState } from 'react';
import b03xHeroStart from '../assets/b03x-hero-start.jpg';
import b03xHeroMascoteJoia from '../assets/b03x-hero-mascote-joia.jpg';
import mascoteWalk1 from '../assets/mascote-walk-1.png';
import mascoteWalk2 from '../assets/mascote-walk-2.png';
import mascoteWalk3 from '../assets/mascote-walk-3.png';
import mascoteWalk4 from '../assets/mascote-walk-4.png';

const WALK_FRAMES = [mascoteWalk1, mascoteWalk2, mascoteWalk3, mascoteWalk4] as const;

// Measured pixel-exact coordinates of the 1.90m mascot inside the 1344x756 (16:9) final studio photo
const TARGET_CENTER_X_PCT = 74.61;
const START_CENTER_X_PCT = 112;
const SPRITE_HEIGHT_PCT = 78.68;
const SPRITE_BOTTOM_PCT = 7.09;

const DELAY_MS = 250;
const WALK_DURATION_MS = 2200;
const CROSSFADE_START_MS = 2120;
const CROSSFADE_DURATION_MS = 560;
const TOTAL_DURATION_MS = CROSSFADE_START_MS + CROSSFADE_DURATION_MS;

interface HeroMascotStageProps {
  variant: 'desktop' | 'mobile';
  className?: string;
}

const HeroMascotStage = ({ variant, className = '' }: HeroMascotStageProps) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const walkerRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const finalImgRef = useRef<HTMLImageElement>(null);
  const frameRefs = useRef<(HTMLImageElement | null)[]>([]);

  const [phase, setPhase] = useState<'entering' | 'settled'>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'settled';
    }
    return 'entering';
  });

  useEffect(() => {
    if (phase === 'settled') return;

    const stageEl = stageRef.current;
    if (!stageEl) return;

    let rafId = 0;
    let started = false;
    let startTime = 0;

    const runFrame = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;

      const walkerEl = walkerRef.current;
      const shadowEl = shadowRef.current;
      const finalEl = finalImgRef.current;

      if (elapsed < DELAY_MS) {
        if (walkerEl) {
          walkerEl.style.left = `${START_CENTER_X_PCT}%`;
          walkerEl.style.opacity = '0';
        }
        if (shadowEl) {
          shadowEl.style.left = `${START_CENTER_X_PCT}%`;
          shadowEl.style.opacity = '0';
        }
        if (finalEl) {
          finalEl.style.opacity = '0';
        }
        rafId = window.requestAnimationFrame(runFrame);
        return;
      }

      const walkElapsed = elapsed - DELAY_MS;
      const rawT = Math.min(1, walkElapsed / WALK_DURATION_MS);
      // Confident stride slowing smoothly to a stop beside the charging port
      const easedT = 1 - Math.pow(1 - rawT, 2.25);
      const currentX = START_CENTER_X_PCT + (TARGET_CENTER_X_PCT - START_CENTER_X_PCT) * easedT;

      // Sync walk frames to actual horizontal travel distance (8 frame changes across entrance)
      const strideProgress = easedT * 8.2;
      const frameIdx = rawT >= 0.98 ? 1 : Math.floor(strideProgress) % WALK_FRAMES.length;

      // Natural subtle vertical walk bounce and forward lean fading to upright at halt
      const walkEnvelope = Math.sin(Math.min(1, rawT / 0.14) * (Math.PI / 2)) * (1 - Math.pow(rawT, 4));
      const bobYPct = Math.abs(Math.sin(strideProgress * (Math.PI / 2))) * -0.95 * walkEnvelope;
      const leanDeg = -1.6 * (1 - easedT);

      // Smooth fade-in from right edge + smooth studio crossfade into permanent thumbs-up photo
      const edgeFadeIn = Math.min(1, rawT / 0.12);
      const fadeT = Math.max(0, Math.min(1, (walkElapsed - CROSSFADE_START_MS) / CROSSFADE_DURATION_MS));
      const smoothFade = fadeT * fadeT * (3 - 2 * fadeT);

      const walkerOpacity = edgeFadeIn * (1 - smoothFade);

      if (walkerEl) {
        walkerEl.style.left = `${currentX.toFixed(3)}%`;
        walkerEl.style.opacity = walkerOpacity.toFixed(4);
        walkerEl.style.transform = `translate3d(-50%, ${bobYPct.toFixed(3)}%, 0) rotate(${leanDeg.toFixed(2)}deg)`;
      }

      if (shadowEl) {
        const shadowScale = 0.92 + 0.08 * Math.cos(strideProgress * Math.PI);
        shadowEl.style.left = `${currentX.toFixed(3)}%`;
        shadowEl.style.opacity = (walkerOpacity * 0.78).toFixed(4);
        shadowEl.style.transform = `translate3d(-50%, 0, 0) scaleX(${shadowScale.toFixed(3)})`;
      }

      for (let i = 0; i < WALK_FRAMES.length; i += 1) {
        const img = frameRefs.current[i];
        if (img) {
          img.style.opacity = i === frameIdx ? '1' : '0';
        }
      }

      if (finalEl) {
        finalEl.style.opacity = smoothFade.toFixed(4);
      }

      if (walkElapsed >= TOTAL_DURATION_MS) {
        if (finalEl) finalEl.style.opacity = '1';
        setPhase('settled');
        return;
      }

      rafId = window.requestAnimationFrame(runFrame);
    };

    const tryStart = () => {
      if (started) return;
      // Only start once this responsive variant is actually laid out and visible
      if (stageEl.offsetWidth === 0 || stageEl.offsetHeight === 0) return;
      started = true;
      rafId = window.requestAnimationFrame(runFrame);
    };

    tryStart();

    const ro = new ResizeObserver(() => {
      tryStart();
    });
    ro.observe(stageEl);

    return () => {
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase]);

  return (
    <div
      ref={stageRef}
      data-hero-stage={variant}
      data-stage-phase={phase}
      className={`rv-hero-stage relative w-full aspect-[16/9] overflow-hidden select-none ${className}`}
    >
      {/* Layer 1: Pixel-locked Leapmotor B03X dark studio base (0% movement, 0% distortion) */}
      <img
        src={b03xHeroStart}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-contain block pointer-events-none"
        loading="eager"
        decoding="async"
      />

      {/* Layer 2: Grounded contact shadow moving beneath the walking mascot */}
      {phase === 'entering' && (
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="absolute pointer-events-none z-[1]"
          style={{
            left: `${START_CENTER_X_PCT}%`,
            bottom: '6.6%',
            width: '14.5%',
            height: '5.6%',
            opacity: 0,
            transform: 'translate3d(-50%, 0, 0)',
            background:
              'radial-gradient(ellipse at center, rgba(2, 6, 15, 0.85) 0%, rgba(2, 6, 15, 0.45) 48%, transparent 74%)',
            filter: 'blur(4px)',
          }}
        />
      )}

      {/* Layer 3: 60fps Apple-Vision-lifted walking mascot sprite entering from the right */}
      {phase === 'entering' && (
        <div
          ref={walkerRef}
          aria-hidden="true"
          className="absolute pointer-events-none z-[2] will-change-transform"
          style={{
            left: `${START_CENTER_X_PCT}%`,
            bottom: `${SPRITE_BOTTOM_PCT}%`,
            height: `${SPRITE_HEIGHT_PCT}%`,
            aspectRatio: '360 / 540',
            opacity: 0,
            transform: 'translate3d(-50%, 0, 0)',
            transformOrigin: '50% 92%',
          }}
        >
          {WALK_FRAMES.map((src, idx) => (
            <img
              key={src}
              ref={(el) => {
                frameRefs.current[idx] = el;
              }}
              src={src}
              alt=""
              className="absolute inset-0 w-full h-full object-contain block"
              style={{ opacity: idx === 0 ? 1 : 0 }}
              loading="eager"
              decoding="async"
            />
          ))}
        </div>
      )}

      {/* Layer 4: Final pixel-locked studio photo with permanent thumbs-up ("jóia") hold */}
      <img
        ref={finalImgRef}
        src={b03xHeroMascoteJoia}
        alt="Avatar RodaVolt segurando o conector de recarga e fazendo sinal de jóia ao lado do Leapmotor B03X branco com compartimento aberto"
        className="absolute inset-0 w-full h-full object-contain block pointer-events-none z-[3]"
        style={{ opacity: phase === 'settled' ? 1 : 0 }}
        loading="eager"
        decoding="async"
      />
    </div>
  );
};

export default HeroMascotStage;
