import { ImageResponse } from 'next/og';

export const alt = 'Client From Hell — Three clients. Ten days. One inbox from hell.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const CAST = [
  { name: 'Mr. Logo', initial: 'L', line: '“Wants the logo bigger. Every time.”', color: '#2F6BFF', soft: '#E3ECFF', rot: -1.2 },
  { name: 'Mrs. Next-Week', initial: 'N', line: '“Will pay you next week. Promise.”', color: '#B23A7E', soft: '#FBE5F1', rot: 0.9 },
  { name: 'Mr. Quick Call', initial: 'Q', line: '“Got five minutes? Bye, afternoon.”', color: '#0E9D8A', soft: '#DBF5F0', rot: -0.6 },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: 1200,
          height: 630,
          padding: 40,
          background: 'linear-gradient(135deg, #F4EDE0 0%, #F4EDE0 55%, #FFE7A8 100%)',
          fontFamily: 'sans-serif',
          color: '#1C1613',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: 1120,
            height: 550,
            background: '#FFFBF3',
            border: '4px solid #1C1613',
            borderRadius: 32,
            boxShadow: '10px 10px 0 #1C1613',
            padding: '30px 40px 24px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* sun corner */}
          <div
            style={{
              position: 'absolute',
              right: -64,
              top: -64,
              width: 230,
              height: 230,
              borderRadius: 999,
              background: '#FFC53D',
              border: '4px solid #1C1613',
            }}
          />

          {/* top row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52, flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 46,
                  height: 46,
                  borderRadius: 13,
                  background: '#F0502A',
                  border: '4px solid #1C1613',
                  color: '#1C1613',
                  fontSize: 28,
                  fontWeight: 900,
                }}
              >
                !
              </div>
              <div style={{ display: 'flex', fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>
                <span>Client&nbsp;</span>
                <span style={{ color: '#C23410' }}>From Hell</span>
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 18px',
                background: '#FFC53D',
                border: '3px solid #1C1613',
                borderRadius: 999,
                fontSize: 17,
                fontWeight: 800,
                letterSpacing: 1.4,
                textTransform: 'uppercase',
              }}
            >
              Freelance survival game
            </div>
          </div>

          {/* main */}
          <div style={{ display: 'flex', height: 356, gap: 28, marginTop: 16, alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', width: 640, flexShrink: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', fontSize: 58, fontWeight: 900, lineHeight: 1.04, letterSpacing: -2.2 }}>
                <span>Three clients.</span>
                <span>Ten days.</span>
                <div style={{ display: 'flex', marginTop: 8 }}>
                  <span
                    style={{
                      display: 'flex',
                      background: '#FFC53D',
                      borderRadius: 12,
                      padding: '2px 14px 6px 12px',
                      marginLeft: -10,
                    }}
                  >
                    One inbox from hell.
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', marginTop: 20, fontSize: 22, lineHeight: 1.35, color: '#5A4D44', fontWeight: 600, width: 600 }}>
                AI writes the clients and judges what you type. Game code clamps every number.
              </div>
              <div style={{ display: 'flex', marginTop: 18 }}>
                <span
                  style={{
                    display: 'flex',
                    padding: '9px 16px',
                    background: '#F0502A',
                    border: '3px solid #1C1613',
                    borderRadius: 13,
                    boxShadow: '4px 4px 0 #1C1613',
                    fontSize: 19,
                    fontWeight: 800,
                  }}
                >
                  2 minutes · no login · one click
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', width: 364, flexShrink: 0, gap: 14 }}>
              {CAST.map((c) => (
                <div
                  key={c.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    width: 364,
                    padding: '10px 14px',
                    background: c.soft,
                    border: '3px solid #1C1613',
                    borderRadius: 17,
                    boxShadow: '4px 4px 0 #1C1613',
                    transform: `rotate(${c.rot}deg)`,
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 44,
                      height: 44,
                      borderRadius: 999,
                      background: c.color,
                      border: '3px solid #1C1613',
                      color: '#FFF8EE',
                      fontSize: 21,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    {c.initial}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', width: 264, gap: 2 }}>
                    <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: -0.4, lineHeight: 1.1 }}>{c.name}</span>
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#3F342D', lineHeight: 1.3 }}>{c.line}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* bottom rule */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              height: 46,
              flexShrink: 0,
              borderTop: '3px dashed rgba(28,22,19,0.28)',
              paddingTop: 12,
              fontSize: 17,
              fontWeight: 700,
              color: '#5A4D44',
            }}
          >
            <span>Say yes and you burn out. Say no and you go broke.</span>
            <span style={{ color: '#1C1613' }}>Survive 10 days.</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
