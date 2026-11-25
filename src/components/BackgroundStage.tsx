import React, { useId } from 'react';
import { BackdropStyle } from '../types/design';

interface BackgroundStageProps {
  style: BackdropStyle;
}

const STAR_NODES = [
  { top: '14%', left: '16%', size: 3, delay: '0s' },
  { top: '24%', left: '78%', size: 4, delay: '-1.4s' },
  { top: '38%', left: '28%', size: 2.5, delay: '-2.6s' },
  { top: '42%', left: '86%', size: 3, delay: '-0.8s' },
  { top: '66%', left: '19%', size: 3.5, delay: '-3.1s' },
  { top: '74%', left: '72%', size: 3, delay: '-1.9s' },
  { top: '82%', left: '38%', size: 2.5, delay: '-2.2s' },
  { top: '18%', left: '52%', size: 3, delay: '-3.6s' },
];

const RAIN_COLUMNS = [
  { left: '8%', height: '96px', delay: '0s', duration: '5.5s' },
  { left: '19%', height: '130px', delay: '-2.1s', duration: '6.8s' },
  { left: '31%', height: '84px', delay: '-4.2s', duration: '5.2s' },
  { left: '44%', height: '140px', delay: '-1.3s', duration: '7.4s' },
  { left: '57%', height: '110px', delay: '-3.4s', duration: '6.1s' },
  { left: '69%', height: '125px', delay: '-0.7s', duration: '5.9s' },
  { left: '81%', height: '92px', delay: '-2.9s', duration: '6.5s' },
  { left: '92%', height: '118px', delay: '-4.8s', duration: '7.0s' },
];

export const BackgroundStage: React.FC<BackgroundStageProps> = ({ style }) => {
  const pathId = useId().replace(/:/g, '');

  if (style === 'minimal_clean') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0"
    >
      {/* 1. Cyber Grid + Rotating Radar Sweep + Gliding Scanline */}
      {style === 'cyber_grid' && (
        <>
          <div
            className="absolute inset-0 opacity-[0.14] dark:opacity-[0.18]"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--border-subtle) 1px, transparent 1px), linear-gradient(to bottom, var(--border-subtle) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              maskImage: 'radial-gradient(ellipse 78% 72% at 50% 50%, #000 35%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 78% 72% at 50% 50%, #000 35%, transparent 100%)',
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="w-[540px] h-[540px] rounded-full opacity-[0.12] dark:opacity-[0.16] animate-umidjon-spin-fast"
              style={{
                background:
                  'conic-gradient(from 0deg, var(--accent) 0deg, transparent 58deg, transparent 360deg)',
                maskImage: 'radial-gradient(circle, #000 18%, transparent 72%)',
                WebkitMaskImage: 'radial-gradient(circle, #000 18%, transparent 72%)',
              }}
            />
          </div>
          <div
            className="absolute inset-x-0 top-0 h-px opacity-30 animate-umidjon-scan"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)',
            }}
          />
        </>
      )}

      {/* 2. Blueprint Studio + Rotating Precision Compass */}
      {style === 'blueprint_studio' && (
        <div className="absolute inset-0 opacity-[0.18] dark:opacity-[0.22]">
          <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[var(--border-subtle)] to-transparent" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-[var(--border-subtle)] to-transparent" />
          <div
            className="absolute inset-0 animate-umidjon-pan"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, var(--text-muted) 1px, transparent 0)',
              backgroundSize: '64px 64px',
              opacity: 0.35,
              maskImage: 'radial-gradient(ellipse 72% 72% at 50% 50%, #000 20%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 72% 72% at 50% 50%, #000 20%, transparent 100%)',
            }}
          />
        </div>
      )}

      {/* 3. Starfield Drift + Twinkling Nodes */}
      {style === 'starfield_mesh' && (
        <>
          <div
            className="absolute -inset-6 opacity-[0.26] dark:opacity-[0.34] animate-umidjon-pan"
            style={{
              backgroundImage: 'radial-gradient(var(--text-muted) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
              maskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 40%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 40%, transparent 100%)',
            }}
          />
          {STAR_NODES.map((node, i) => (
            <span
              key={i}
              className="absolute rounded-full animate-umidjon-twinkle"
              style={{
                top: node.top,
                left: node.left,
                width: `${node.size}px`,
                height: `${node.size}px`,
                backgroundColor: 'var(--accent)',
                animationDelay: node.delay,
              }}
            />
          ))}
        </>
      )}

      {/* 4. Flowing Aurora Ribbons */}
      {style === 'aurora_waves' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-28 left-[12%] w-[560px] h-[340px] rounded-full blur-3xl opacity-[0.15] dark:opacity-[0.2] animate-umidjon-wave"
            style={{ background: 'var(--accent)' }}
          />
          <div
            className="absolute -bottom-28 right-[14%] w-[500px] h-[320px] rounded-full blur-3xl opacity-[0.12] dark:opacity-[0.17] animate-umidjon-wave"
            style={{ background: 'var(--text-muted)', animationDelay: '-5s' }}
          />
          <div
            className="absolute top-1/3 left-1/3 w-[380px] h-[260px] rounded-full blur-3xl opacity-[0.09] dark:opacity-[0.14] animate-umidjon-float"
            style={{ background: 'var(--accent)', animationDelay: '-2.5s' }}
          />
        </div>
      )}

      {/* 5. Planetary Solar Orbits */}
      {style === 'solar_orbits' && (
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.22] dark:opacity-[0.28]">
          <svg
            viewBox="0 0 600 600"
            className="w-[540px] h-[540px] sm:w-[700px] sm:h-[700px] animate-umidjon-spin-fast"
          >
            <ellipse
              cx="300"
              cy="300"
              rx="255"
              ry="145"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="0.9"
              strokeDasharray="6 8"
              transform="rotate(-24 300 300)"
            />
            <circle cx="515" cy="204" r="4.5" fill="var(--accent)" />
            <circle cx="85" cy="396" r="3" fill="var(--text-primary)" />
          </svg>
          <svg
            viewBox="0 0 600 600"
            className="absolute w-[440px] h-[440px] sm:w-[580px] sm:h-[580px] animate-umidjon-spin-reverse"
          >
            <ellipse
              cx="300"
              cy="300"
              rx="220"
              ry="110"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="0.8"
              opacity="0.55"
              transform="rotate(32 300 300)"
            />
            <circle cx="486" cy="416" r="4" fill="var(--accent)" />
          </svg>
        </div>
      )}

      {/* 6. Expanding Acoustic / Sonar Ripples */}
      {style === 'pulse_waves' && (
        <div className="absolute inset-0 flex items-center justify-center">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="absolute w-[420px] h-[420px] sm:w-[540px] sm:h-[540px] rounded-full border animate-umidjon-ripple"
              style={{
                borderColor: 'var(--accent)',
                borderWidth: '1.2px',
                animationDelay: `${idx * -2.1}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* 7. Neural Constellation Lattice */}
      {style === 'neural_constellation' && (
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.18] dark:opacity-[0.24]">
          <svg
            viewBox="0 0 600 600"
            className="w-[560px] h-[560px] sm:w-[720px] sm:h-[720px] animate-umidjon-pan"
          >
            <g stroke="var(--accent)" strokeWidth="0.85" fill="none" opacity="0.6">
              <polygon points="160,150 310,95 455,180 480,340 350,480 185,435 120,285" />
              <line x1="160" y1="150" x2="350" y2="480" />
              <line x1="310" y1="95" x2="185" y2="435" />
              <line x1="455" y1="180" x2="120" y2="285" />
              <line x1="480" y1="340" x2="160" y2="150" />
            </g>
            {[
              [160, 150],
              [310, 95],
              [455, 180],
              [480, 340],
              [350, 480],
              [185, 435],
              [120, 285],
              [300, 280],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={idx === 7 ? 5 : 3.5}
                fill="var(--accent)"
                className="animate-umidjon-twinkle"
                style={{ animationDelay: `${idx * -0.55}s` }}
              />
            ))}
          </svg>
        </div>
      )}

      {/* 8. Kinetic Gliding Prism Light Beams */}
      {style === 'prism_beams' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-24 left-[18%] w-52 h-[140%] blur-2xl animate-umidjon-beam"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, var(--accent) 50%, transparent 100%)',
            }}
          />
          <div
            className="absolute -top-24 right-[20%] w-40 h-[140%] blur-2xl animate-umidjon-beam"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, var(--text-primary) 50%, transparent 100%)',
              animationDelay: '-6s',
            }}
          />
        </div>
      )}

      {/* 9. Cosmic Nebula Dust & Floating Orbs */}
      {style === 'particle_nebula' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute top-[16%] left-[18%] w-[440px] h-[340px] rounded-full blur-3xl opacity-[0.14] dark:opacity-[0.2] animate-umidjon-wave"
            style={{ background: 'var(--accent)' }}
          />
          <div
            className="absolute bottom-[14%] right-[16%] w-[380px] h-[320px] rounded-full blur-3xl opacity-[0.11] dark:opacity-[0.16] animate-umidjon-float"
            style={{ background: 'var(--text-muted)', animationDelay: '-3.5s' }}
          />
          {STAR_NODES.map((node, i) => (
            <span
              key={i}
              className="absolute rounded-full animate-umidjon-twinkle"
              style={{
                top: node.top,
                left: node.left,
                width: `${node.size + 1}px`,
                height: `${node.size + 1}px`,
                backgroundColor: i % 2 === 0 ? 'var(--accent)' : 'var(--text-primary)',
                animationDelay: node.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* 10. Kinetic Vertical Light Rain */}
      {style === 'matrix_rain' && (
        <div className="absolute inset-0 overflow-hidden opacity-[0.28] dark:opacity-[0.34]">
          {RAIN_COLUMNS.map((col, idx) => (
            <div
              key={idx}
              className="absolute top-0 w-[1.5px] rounded-full animate-umidjon-rain"
              style={{
                left: col.left,
                height: col.height,
                background:
                  'linear-gradient(180deg, transparent 0%, var(--accent) 85%, var(--text-primary) 100%)',
                animationDelay: col.delay,
                animationDuration: col.duration,
              }}
            />
          ))}
        </div>
      )}

      {/* Soft Ambient Depth Glow (all animated styles except minimal_watermark) */}
      {style !== 'minimal_watermark' && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-full blur-3xl opacity-[0.06] dark:opacity-[0.09]"
          style={{ background: 'var(--accent)' }}
        />
      )}

      {/* 11. Sacred Geometry Counter-Rotating Mandala */}
      {style === 'sacred_geometry' && (
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.14] dark:opacity-[0.17]">
          <svg
            viewBox="0 0 400 400"
            className="w-[480px] h-[480px] sm:w-[640px] sm:h-[640px] animate-umidjon-spin-reverse"
          >
            <rect
              x="75"
              y="75"
              width="250"
              height="250"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="0.9"
            />
            <rect
              x="75"
              y="75"
              width="250"
              height="250"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="0.8"
              transform="rotate(45 200 200)"
            />
            <circle
              cx="200"
              cy="200"
              r="182"
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="1"
              strokeDasharray="6 6"
            />
          </svg>
        </div>
      )}

      {/* 12. Silk Light Ribbons */}
      {style === 'kinetic_ribbons' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute top-[12%] -left-[10%] w-[70%] h-40 rounded-full blur-3xl animate-umidjon-ribbon"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, var(--accent) 45%, var(--text-primary) 75%, transparent 100%)',
            }}
          />
          <div
            className="absolute bottom-[16%] -right-[10%] w-[68%] h-36 rounded-full blur-3xl animate-umidjon-ribbon"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, var(--text-muted) 35%, var(--accent) 70%, transparent 100%)',
              animationDelay: '-7.5s',
            }}
          />
        </div>
      )}

      {/* 13. Architectural Isometric Diamond Lattice */}
      {style === 'isometric_cubes' && (
        <div
          className="absolute -inset-8 opacity-[0.14] dark:opacity-[0.19] animate-umidjon-pan"
          style={{
            backgroundImage:
              'linear-gradient(30deg, var(--border-subtle) 1px, transparent 1px), linear-gradient(150deg, var(--border-subtle) 1px, transparent 1px)',
            backgroundSize: '48px 28px',
            maskImage: 'radial-gradient(ellipse 75% 70% at 50% 50%, #000 30%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 75% 70% at 50% 50%, #000 30%, transparent 100%)',
          }}
        />
      )}

      {/* 14. Flowing Harmonic Sine Waves */}
      {style === 'harmonic_waves' && (
        <div className="absolute inset-x-0 bottom-0 h-72 overflow-hidden opacity-[0.22] dark:opacity-[0.28]">
          <svg
            viewBox="0 0 1440 240"
            preserveAspectRatio="none"
            className="w-[115%] h-full animate-umidjon-wave-svg"
          >
            <path
              d="M0,120 C240,40 480,200 720,120 C960,40 1200,200 1440,120"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            <path
              d="M0,150 C260,210 520,70 780,150 C1040,210 1260,70 1440,150"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="1"
              opacity="0.5"
            />
            <path
              d="M0,90 C300,150 560,30 860,90 C1120,150 1300,50 1440,90"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="0.9"
              strokeDasharray="6 6"
              opacity="0.65"
            />
          </svg>
        </div>
      )}

      {/* 15. Horizon Glow & Precision Compass Dial */}
      {style === 'horizon_aurora' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute -bottom-36 left-1/2 -translate-x-1/2 w-[90%] max-w-[920px] h-72 rounded-full blur-3xl opacity-[0.16] dark:opacity-[0.22] animate-umidjon-float"
            style={{ background: 'var(--accent)' }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-px opacity-35"
            style={{
              background: 'linear-gradient(90deg, transparent 5%, var(--accent) 50%, transparent 95%)',
            }}
          />
        </div>
      )}

      {/* Signature Dimmed Rotating "UmidjonAi" Orbital Typography */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative flex items-center justify-center w-[420px] h-[420px] sm:w-[590px] sm:h-[590px]">
          <svg
            viewBox="0 0 500 500"
            className="w-full h-full animate-umidjon-spin opacity-[0.22] dark:opacity-[0.24] blur-[0.35px]"
          >
            <defs>
              <path
                id={`orbit_${pathId}`}
                d="M 250, 250 m -190, 0 a 190,190 0 1,1 380,0 a 190,190 0 1,1 -380,0"
              />
            </defs>

            {style !== 'minimal_watermark' && (
              <>
                <circle
                  cx="250"
                  cy="250"
                  r="218"
                  fill="none"
                  stroke="var(--text-primary)"
                  strokeWidth="0.8"
                  strokeDasharray="3 8"
                  opacity="0.5"
                />
                <circle
                  cx="250"
                  cy="250"
                  r="164"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="0.9"
                  opacity="0.55"
                />
                <circle cx="250" cy="32" r="3" fill="var(--accent)" opacity="0.85" />
                <circle cx="250" cy="468" r="3" fill="var(--accent)" opacity="0.85" />
              </>
            )}

            <text
              fill="var(--text-primary)"
              fontSize="22"
              fontWeight="600"
              letterSpacing="7.5"
              className="font-display uppercase"
            >
              <textPath href={`#orbit_${pathId}`} startOffset="0%">
                UmidjonAi  •  UmidjonAi  •  UmidjonAi  •  UmidjonAi  •
              </textPath>
            </text>
          </svg>

          {style !== 'minimal_watermark' && (
            <svg
              viewBox="0 0 340 340"
              className="absolute w-[62%] h-[62%] animate-umidjon-spin-reverse opacity-[0.16] dark:opacity-[0.18]"
            >
              <circle
                cx="170"
                cy="170"
                r="145"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1"
                strokeDasharray="16 10 2 10"
              />
              <circle cx="170" cy="25" r="2.5" fill="var(--text-primary)" opacity="0.7" />
            </svg>
          )}

          <div className="absolute inset-0 flex items-center justify-center">
            <span
              className="font-display text-4xl sm:text-6xl font-bold tracking-[0.22em] uppercase opacity-[0.06] dark:opacity-[0.075] blur-[1.1px] select-none"
              style={{ color: 'var(--text-primary)' }}
            >
              UmidjonAi
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
