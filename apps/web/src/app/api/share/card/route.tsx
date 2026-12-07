import { ImageResponse } from 'next/og';
import QRCode from 'qrcode';

export const runtime = 'nodejs';

const KINDS = {
  rank: { emoji: '🏅', headline: 'subió a' },
  badge: { emoji: '🏆', headline: 'ganó la insignia' },
  streak: { emoji: '🔥', headline: 'lleva una racha de' },
  league: { emoji: '🥇', headline: 'brilla en la liga' },
} as const;
type Kind = keyof typeof KINDS;

const HEX = /^#?([0-9a-fA-F]{6})$/;
const CODE = /^[0-9A-Za-z]{10}$/;

/** Quita caracteres de control y recorta; evita abuso con textos largos. */
function clean(value: string | null, max: number, fallback = ''): string {
  if (!value) return fallback;
  // eslint-disable-next-line no-control-regex
  const text = value.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  return (text.length > max ? `${text.slice(0, max - 1)}…` : text) || fallback;
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex, 16);
  const ch = (shift: number) => {
    const v = (n >> shift) & 255;
    return Math.max(0, Math.min(255, Math.round(v + (amount < 0 ? v * amount : (255 - v) * amount))));
  };
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const kindParam = searchParams.get('kind') ?? 'rank';
  const kind: Kind = (kindParam in KINDS ? kindParam : 'rank') as Kind;
  const colorMatch = HEX.exec(searchParams.get('color') ?? '');
  const color = colorMatch ? colorMatch[1] : '2563eb';
  const title = clean(searchParams.get('title'), 40, 'un nuevo logro');
  const subtitle = clean(searchParams.get('subtitle'), 80);
  const name = clean(searchParams.get('name'), 40, 'Un activista');
  const code = CODE.test(searchParams.get('code') ?? '') ? (searchParams.get('code') as string) : '';

  const base = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/+$/, '');
  const inviteUrl = code ? `${base}/i/${code}` : '';
  const shortUrl = inviteUrl.replace(/^https?:\/\//, '');
  const qr = inviteUrl
    ? await QRCode.toDataURL(inviteUrl, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: 420,
        color: { dark: '#111827', light: '#ffffff' },
      })
    : '';

  const { emoji, headline } = KINDS[kind];
  const bg = `linear-gradient(160deg, ${shade(color, 0.25)} 0%, #${color} 45%, ${shade(color, -0.6)} 100%)`;
  const titleSize = title.length > 24 ? 84 : title.length > 14 ? 104 : 124;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '110px 80px 90px',
          background: bg,
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, letterSpacing: 6, opacity: 0.9 }}>
          ARMAREDES
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 420,
              height: 420,
              borderRadius: 210,
              background: 'rgba(255,255,255,0.18)',
              fontSize: 250,
            }}
          >
            {emoji}
          </div>
          <div style={{ display: 'flex', marginTop: 70, fontSize: 56, fontWeight: 600, opacity: 0.95 }}>
            {`¡${name}`}
          </div>
          <div style={{ display: 'flex', marginTop: 8, fontSize: 56, opacity: 0.85 }}>{headline}</div>
          <div
            style={{
              display: 'flex',
              marginTop: 24,
              fontSize: titleSize,
              fontWeight: 800,
              lineHeight: 1.05,
              justifyContent: 'center',
            }}
          >
            {`${title}!`}
          </div>
          {subtitle ? (
            <div style={{ display: 'flex', marginTop: 28, fontSize: 40, opacity: 0.85, justifyContent: 'center' }}>
              {subtitle}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.14)',
            borderRadius: 48,
            padding: '44px 60px',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', fontSize: 50, fontWeight: 700 }}>Únete a mi red</div>
          {qr ? (
            <div
              style={{
                display: 'flex',
                marginTop: 28,
                background: '#ffffff',
                borderRadius: 32,
                padding: 24,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} width={340} height={340} alt="" />
            </div>
          ) : null}
          {shortUrl ? (
            <div style={{ display: 'flex', marginTop: 28, fontSize: 38, opacity: 0.95 }}>{shortUrl}</div>
          ) : null}
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
    }
  );
}
