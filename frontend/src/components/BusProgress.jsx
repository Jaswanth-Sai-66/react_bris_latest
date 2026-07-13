import React, { useMemo } from 'react';

/**
 * Animated bus progress bar — a bus drives along a road while smoke puffs
 * trail behind it. At 100% the bus stops and a checkmark appears.
 *
 * Props
 * -----
 * percent : number  (0-100)
 * text    : string  (label shown below the bar)
 */
const BusProgress = ({ percent = 0, text }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const isComplete = clamped >= 100;

  /* ---- smoke particles (seeded from percent so they don't jump on re-render) ---- */
  const smokeParticles = useMemo(() => {
    const count = isComplete ? 0 : Math.min(Math.floor(clamped / 3) + 2, 10);
    const particles = [];
    for (let i = 0; i < count; i++) {
      const seed = (clamped * 13 + i * 37) % 100;
      particles.push({
        id: i,
        left: clamped - 2 - (i * 7 + (seed % 5)),
        top: -6 - (seed % 12),
        size: 4 + (seed % 8),
        opacity: Math.max(0.1, 0.7 - i * 0.07 - seed * 0.003),
        delay: (seed % 6) / 10,
        duration: 0.8 + (seed % 4) / 10,
      });
    }
    return particles;
  }, [clamped, isComplete]);

  /* ---- styles ---- */
  const containerStyle = {
    width: '100%',
    padding: '16px',
    background: '#fafafa',
    borderRadius: 12,
  };

  const trackStyle = {
    position: 'relative',
    width: '100%',
    height: 50,
    overflow: 'hidden',
  };

  const roadStyle = {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 3,
    transform: 'translateY(-50%)',
    background: '#e0e0e0',
    borderRadius: 2,
  };

  const roadFillStyle = {
    position: 'absolute',
    left: 0,
    top: '50%',
    height: 3,
    width: isComplete ? 'calc(100% - 30px)' : `calc(${clamped}% - 65px)`,
    minWidth: 0,
    transform: 'translateY(-50%)',
    background: isComplete
      ? 'linear-gradient(90deg, #52c41a 0%, #73d13d 100%)'
      : 'linear-gradient(90deg, #1677ff 0%, #69b1ff 100%)',
    borderRadius: 2,
    transition: 'width 0.4s ease, background 0.4s ease',
    zIndex: 0,
  };

  const busPosition = clamped > 0 ? `calc(${clamped}% - 35px)` : '0px';
  const busEndPosition = isComplete ? 'calc(100% - 16px)' : busPosition;

  const busContainerStyle = {
    position: 'absolute',
    top: '50%',
    left: busEndPosition,
    transform: 'translate(-50%, -50%)',
    transition: 'left 0.4s ease',
    zIndex: 2,
  };

  const textStyle = {
    textAlign: 'center',
    fontSize: 13,
    color: '#555',
    fontWeight: 500,
    marginTop: 8,
  };

  const statusStyle = {
    textAlign: 'center',
    fontSize: 12,
    color: isComplete ? '#52c41a' : '#888',
    fontWeight: isComplete ? 600 : 400,
    marginTop: 2,
    transition: 'color 0.4s ease',
  };

  return (
    <div style={containerStyle}>
      {/* Track */}
      <div style={trackStyle}>
        {/* Road */}
        <div style={roadStyle} />
        <div style={roadFillStyle} />

        {/* Smoke particles behind the bus */}
        {smokeParticles.map(p => (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: `${p.left}%`,
              top: `calc(50% + ${p.top}px)`,
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              background: 'rgba(180,180,180,0.4)',
              opacity: p.opacity,
              animation: `smokePuff ${p.duration}s ease-out ${p.delay}s infinite`,
              zIndex: 1,
            }}
          />
        ))}

        {/* Bus */}
        {(clamped > 0 || isComplete) && (
          <div style={busContainerStyle}>
            <svg viewBox="0 0 60 35" fill="none" xmlns="http://www.w3.org/2000/svg" width="60" height="35">
              {isComplete ? (
                <>
                  <circle cx="30" cy="17.5" r="13" fill="#52c41a" />
                  <path d="M23 18L27 22L35 13" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </>
              ) : (
                <>
                  {/* Body */}
                  <rect x="6" y="8" width="48" height="20" rx="4" fill="#1677ff" />
                  {/* Roof */}
                  <rect x="6" y="6" width="48" height="4" rx="2" fill="#4096ff" />
                  {/* Windshield */}
                  <rect x="34" y="10" width="16" height="10" rx="2" fill="#bae7ff" />
                  {/* Side windows */}
                  <rect x="10" y="10" width="8" height="8" rx="1.5" fill="#bae7ff" />
                  <rect x="21" y="10" width="8" height="8" rx="1.5" fill="#bae7ff" />
                  {/* Bumper */}
                  <rect x="4" y="24" width="48" height="4" rx="2" fill="#003a8c" />
                  {/* Headlight */}
                  <circle cx="49" cy="22" r="2" fill="#fadb14" />
                  {/* Tail light */}
                  <circle cx="7" cy="22" r="2" fill="#ff4d4f" />
                  {/* Wheels */}
                  <circle cx="14" cy="30" r="4" fill="#262626" />
                  <circle cx="14" cy="30" r="1.8" fill="#8c8c8c" />
                  <circle cx="42" cy="30" r="4" fill="#262626" />
                  <circle cx="42" cy="30" r="1.8" fill="#8c8c8c" />
                  {/* Exhaust pipe */}
                  <rect x="1" y="22" width="5" height="3" rx="1" fill="#595959" />
                </>
              )}
            </svg>
          </div>
        )}
      </div>

      {/* Labels */}
      {text && <div style={textStyle}>{text}</div>}
      <div style={statusStyle}>
        {isComplete ? 'Export complete!' : `${clamped}% — Exporting...`}
      </div>

      {/* Keyframe injection */}
      <style>{`
        @keyframes smokePuff {
          0%   { transform: scale(0.6); opacity: 0.6; }
          50%  { transform: scale(1.2) translateY(-6px); opacity: 0.3; }
          100% { transform: scale(1.6) translateY(-12px); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default BusProgress;
