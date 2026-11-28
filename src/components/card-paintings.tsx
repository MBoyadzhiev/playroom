"use client";

import { useState } from "react";

export function CardPainting({ id, name }: { id: string; name?: string }) {
  const [photo, setPhoto] = useState(true);
  return (
    <div className="living-portrait" data-card={id}>
      {photo ? (
        // Portraits are generated stills; the motion is CSS.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/cards/${id}.jpg`}
          alt={name ?? ""}
          className="living-portrait-art"
          onError={() => setPhoto(false)}
        />
      ) : (
        <PaintedStill id={id} />
      )}
      <span className="living-portrait-shade" />
      <span className="living-portrait-light" />
      {name ? <p className="living-portrait-name font-display">{name}</p> : null}
    </div>
  );
}

function PaintedStill({ id }: { id: string }) {
  const sky = SKY[id] ?? ["#1a120e", "#3a2418"];
  const gid = `sky-${id}`;
  return (
    <svg viewBox="0 0 160 200" className="card-painting" role="img" aria-label="Картина на картата">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="160" height="200" fill={`url(#${gid})`} />
      <Scene id={id} />
      <rect x="6" y="6" width="148" height="188" fill="none" stroke="#f4eadc" strokeOpacity="0.55" strokeWidth="2" />
      <rect x="11" y="11" width="138" height="178" fill="none" stroke="#140e0c" strokeOpacity="0.35" strokeWidth="1" />
    </svg>
  );
}

const SKY: Record<string, [string, string]> = {
  "wolf-vulcho": ["#2a1020", "#7a2430"],
  "wolf-sianka": ["#070b16", "#1c3148"],
  "wolf-karvava": ["#4a1020", "#c4492a"],
  "wolf-noshtko": ["#0c1a14", "#1e3a2a"],
  "seer-vida": ["#24143a", "#6a4a98"],
  "seer-yasen": ["#120c2a", "#3a4a88"],
  "doctor-bilka": ["#d7efe2", "#6aaa78"],
  "doctor-lazar": ["#1a140e", "#c47a32"],
  "v-rada": ["#f0b429", "#ff5c39"],
  "v-stoyan": ["#8fd6b3", "#2f6b4a"],
  "v-kolyo": ["#d7e6f5", "#6a8eb8"],
  "v-neda": ["#16324a", "#3aa0b8"],
  "v-dragan": ["#1a120e", "#5a4034"],
  "v-tsveta": ["#f6e27a", "#e2a322"],
  "v-pencho": ["#3a1848", "#a84a78"],
  "v-maria": ["#f4d6dc", "#c46a8a"],
  "v-blagoy": ["#1c2a1c", "#4a6a3a"],
  "v-gina": ["#f8d8c4", "#e8a0a0"],
  "v-nikola": ["#c4b4a4", "#8a6a52"],
  "v-vela": ["#f4eadc", "#e0c48a"],
  "v-spas": ["#6a4030", "#c48a5a"],
  "v-yana": ["#f0c84a", "#3a6a28"],
};

function Scene({ id }: { id: string }) {
  switch (id) {
    case "wolf-vulcho":
      return (
        <g>
          <circle cx="112" cy="48" r="28" fill="#f4eadc" />
          <circle cx="122" cy="42" r="22" fill="#2a1020" />
          <path d="M0 150 40 92 70 128 98 78 128 120 160 96 160 200 0 200Z" fill="#140e0c" />
          <path d="M46 118c8-28 18-28 22-6 6-24 18-22 22 4 2 16-8 28-22 30s-24-8-22-28z" fill="#c9b6a4" />
          <circle cx="58" cy="112" r="2.2" fill="#f0b429" />
          <path d="M40 108l8 6M78 108l-6 6" stroke="#140e0c" strokeWidth="2" />
        </g>
      );
    case "wolf-sianka":
      return (
        <g>
          <path d="M18 168 34 78l10 36 8-28 12 40 10-22 14 64Z" fill="#05080f" />
          <path d="M96 170 112 70l12 40 8-24 16 84Z" fill="#05080f" />
          <ellipse cx="58" cy="108" rx="14" ry="8" fill="#9fd0ff" />
          <ellipse cx="92" cy="118" rx="12" ry="7" fill="#9fd0ff" />
          <circle cx="58" cy="108" r="3" fill="#f4eadc" />
          <circle cx="92" cy="118" r="3" fill="#f4eadc" />
          <path d="M8 150c28-10 40 8 62-2 18-8 40 6 82-4" fill="none" stroke="#d7e6f5" strokeWidth="7" opacity="0.28" />
          <path d="M0 176c40-18 80 6 160-8v32H0Z" fill="#070b16" />
        </g>
      );
    case "wolf-karvava":
      return (
        <g>
          <path d="M18 70c18-28 40-8 28 16-14 4-28-2-28-16z" fill="#f4eadc" />
          <path d="M48 78c22-20 48 0 36 22-16 2-32-6-36-22z" fill="#f4eadc" />
          <path d="M78 86c16-16 36 2 24 18-12 2-22-4-24-18z" fill="#f4eadc" />
          <rect x="28" y="150" width="18" height="28" fill="#140e0c" />
          <rect x="70" y="142" width="22" height="36" fill="#140e0c" />
          <rect x="112" y="156" width="16" height="24" fill="#140e0c" />
          <rect x="34" y="160" width="5" height="6" fill="#f0b429" />
          <rect x="78" y="154" width="5" height="6" fill="#f0b429" />
        </g>
      );
    case "wolf-noshtko":
      return (
        <g>
          <path d="M8 150 36 70l18 40 16-52 20 52 14-28 18 68H8Z" fill="#07140e" />
          <path d="M18 168c22-20 36-18 48-4 10-16 28-14 40 6 8 14-10 22-28 18-16 10-40 6-60-20z" fill="#d8d0c4" />
          <path d="M30 150h70" stroke="#0c1a14" strokeWidth="3" />
          <circle cx="40" cy="146" r="2" fill="#140e0c" />
        </g>
      );
    case "seer-vida":
      return (
        <g>
          <circle cx="80" cy="62" r="22" fill="#1a1028" />
          <path d="M58 62c8-14 36-14 44 0-8 14-36 14-44 0z" fill="none" stroke="#e6d8ff" strokeWidth="3" />
          <circle cx="80" cy="62" r="5" fill="#f0b429" />
          <ellipse cx="80" cy="142" rx="36" ry="14" fill="#2a1848" />
          <ellipse cx="80" cy="138" rx="22" ry="8" fill="#9ecbff" />
          <circle cx="86" cy="136" r="2" fill="#f4eadc" />
        </g>
      );
    case "seer-yasen":
      return (
        <g>
          <path d="M40 130c8-40 22-58 40-62 6 28 4 48-8 70-16 4-28 0-32-8z" fill="#f4eadc" />
          <path d="M78 128c10-28 28-36 40-28-8 24-18 36-36 40-6-4-6-8-4-12z" fill="#f4eadc" />
          <circle cx="54" cy="48" r="4" fill="#f0b429" />
          <circle cx="92" cy="36" r="3" fill="#f4eadc" />
          <circle cx="118" cy="58" r="5" fill="#f0b429" />
          <path d="M54 48 80 110M92 36 90 100M118 58 96 112" stroke="#f0b429" strokeWidth="1.4" opacity="0.8" />
        </g>
      );
    case "doctor-bilka":
      return (
        <g>
          <path d="M70 36c8 18 8 18 0 36-8-18-8-18 0-36z" fill="#1e6b3a" />
          <path d="M58 48c16 8 16 8 0 22-10-8-14-12 0-22z" fill="#2f8a48" />
          <path d="M82 50c14 10 10 16-4 22-8-10-8-14 4-22z" fill="#145c32" />
          <rect x="74" y="70" width="6" height="28" fill="#3a5a32" />
          <path d="M48 150h64l-8 24H56Z" fill="#c46a3a" />
          <ellipse cx="80" cy="150" rx="28" ry="8" fill="#8a4030" />
        </g>
      );
    case "doctor-lazar":
      return (
        <g>
          <circle cx="80" cy="78" r="36" fill="#f0b429" opacity="0.85" />
          <circle cx="80" cy="78" r="18" fill="#fff4d2" />
          <rect x="46" y="128" width="68" height="28" rx="8" fill="#f4eadc" />
          <path d="M58 142h44" stroke="#c4492a" strokeWidth="4" />
          <circle cx="80" cy="142" r="6" fill="none" stroke="#c4492a" strokeWidth="3" />
        </g>
      );
    case "v-rada":
      return (
        <g>
          <path d="M28 168V92h104v76" fill="#5a2418" />
          <ellipse cx="80" cy="92" rx="40" ry="16" fill="#ffd27a" />
          <path d="M48 92c6-28 58-28 64 0" fill="#f4eadc" />
          <path d="M62 88c4-16 28-16 34 0" fill="#e8b86a" />
          <rect x="70" y="128" width="20" height="28" rx="3" fill="#f0b429" />
        </g>
      );
    case "v-stoyan":
      return (
        <g>
          <path d="M0 150c40-30 80-10 160-36v86H0Z" fill="#1e4a32" />
          <ellipse cx="46" cy="132" rx="16" ry="10" fill="#f4eadc" />
          <ellipse cx="86" cy="124" rx="18" ry="11" fill="#f7f1e6" />
          <ellipse cx="122" cy="136" rx="14" ry="9" fill="#e7d7c4" />
          <circle cx="56" cy="130" r="2" fill="#140e0c" />
          <path d="M24 168c8-70 10-90 6-120" stroke="#c48a3a" strokeWidth="4" fill="none" />
          <path d="M30 52c16 4 18 14 4 16" stroke="#c48a3a" strokeWidth="3" fill="none" />
        </g>
      );
    case "v-kolyo":
      return (
        <g>
          <rect x="68" y="78" width="24" height="90" fill="#f4eadc" />
          <path d="M80 78 36 118h88Z" fill="#8a5a3a" />
          <path d="M80 40v70M46 74h68" stroke="#2a241c" strokeWidth="6" />
          <path d="M80 40 108 86M80 40 52 86" stroke="#2a241c" strokeWidth="4" />
          <circle cx="80" cy="40" r="5" fill="#ff5c39" />
        </g>
      );
    case "v-neda":
      return (
        <g>
          <path d="M0 120c20 10 40-8 60 2s40 14 60 0 40-12 40 4v74H0Z" fill="#0e4a58" />
          <path d="M36 128 80 108l44 20-16 18H52Z" fill="#c4492a" />
          <path d="M80 108V78" stroke="#f4eadc" strokeWidth="3" />
          <path d="M80 82c18 8 22 20 8 24" fill="#f4eadc" />
          <path d="M118 150c10-8 16-2 12 8-8 2-12-2-12-8z" fill="#f0b429" />
        </g>
      );
    case "v-dragan":
      return (
        <g>
          <path d="M36 150h88l-10 22H46Z" fill="#3a3a3a" />
          <rect x="28" y="142" width="104" height="12" fill="#6a6a6a" />
          <circle cx="48" cy="118" r="4" fill="#ff5c39" />
          <circle cx="70" cy="96" r="3" fill="#f0b429" />
          <circle cx="96" cy="110" r="5" fill="#ffb020" />
          <circle cx="112" cy="88" r="3" fill="#ff5c39" />
          <path d="M40 150c10-40 70-48 88-8" fill="none" stroke="#ff5c39" strokeWidth="3" opacity="0.7" />
        </g>
      );
    case "v-tsveta":
      return (
        <g>
          <rect x="58" y="96" width="44" height="52" rx="6" fill="#c47a32" />
          <path d="M52 96h56l-8-16H60Z" fill="#8a4030" />
          <circle cx="40" cy="78" r="5" fill="#140e0c" />
          <circle cx="118" cy="70" r="4" fill="#140e0c" />
          <circle cx="96" cy="52" r="4" fill="#140e0c" />
          <path d="M40 78c8 8 12 4 14 12M118 70c-6 10-4 14-12 16M96 52c2 12 8 14 6 24" stroke="#140e0c" strokeWidth="1.4" fill="none" />
        </g>
      );
    case "v-pencho":
      return (
        <g>
          <path d="M78 40c4 30 2 50 0 80" stroke="#3a2418" strokeWidth="4" fill="none" />
          <circle cx="64" cy="78" r="10" fill="#6a2048" />
          <circle cx="80" cy="70" r="11" fill="#8a2858" />
          <circle cx="96" cy="82" r="10" fill="#541838" />
          <circle cx="74" cy="96" r="10" fill="#a83a68" />
          <circle cx="92" cy="100" r="9" fill="#6a2048" />
          <path d="M20 168c30-20 90-20 120 0v32H20Z" fill="#2a1020" />
        </g>
      );
    case "v-maria":
      return (
        <g>
          <path d="M28 46c40 10 70 8 104-6 4 40-8 70-36 78-20 28-48 24-62 4-16-6-22-40-6-76z" fill="#f4eadc" />
          <path d="M36 70c28 16 60 12 88-8" stroke="#c46a8a" strokeWidth="8" fill="none" />
          <path d="M108 120l18 28-22 8-10-24z" fill="#2a241c" />
          <circle cx="112" cy="128" r="6" fill="none" stroke="#2a241c" strokeWidth="3" />
        </g>
      );
    case "v-blagoy":
      return (
        <g>
          <path d="M80 28 124 150H36Z" fill="#14301c" />
          <path d="M80 58 110 140H50Z" fill="#1e4a2a" />
          <rect x="74" y="140" width="12" height="28" fill="#5a3a24" />
          <path d="M28 118h46l-8 8H36Z" fill="#c9b6a4" />
          <path d="M22 112h18" stroke="#6a5038" strokeWidth="4" />
        </g>
      );
    case "v-gina":
      return (
        <g>
          <ellipse cx="48" cy="120" rx="28" ry="20" fill="#f4eadc" />
          <circle cx="70" cy="112" r="8" fill="#f4eadc" />
          <circle cx="30" cy="112" r="7" fill="#2a241c" />
          <circle cx="58" cy="116" r="6" fill="#2a241c" />
          <path d="M96 96h28l6 48H102Z" fill="#f4eadc" />
          <ellipse cx="118" cy="96" rx="12" ry="6" fill="#e8d8c8" />
          <path d="M124 108c10 4 12 16 4 18" fill="none" stroke="#f4eadc" strokeWidth="3" />
        </g>
      );
    case "v-nikola":
      return (
        <g>
          <rect x="24" y="70" width="112" height="100" fill="#a89080" />
          {Array.from({ length: 5 }).map((_, row) => (
            <rect key={row} x={row % 2 === 0 ? 28 : 40} y={78 + row * 18} width="22" height="10" fill="#8a6858" />
          ))}
          {Array.from({ length: 5 }).map((_, row) => (
            <rect key={`b-${row}`} x={row % 2 === 0 ? 58 : 70} y={78 + row * 18} width="22" height="10" fill="#6a5048" />
          ))}
          <path d="M108 150l22-40 8 6-18 42z" fill="#d8d0c4" />
        </g>
      );
    case "v-vela":
      return (
        <g>
          <path d="M80 36c16 8 22 28 10 36-14 2-26-10-24-22 4-8 8-12 14-14z" fill="#f0b429" />
          <rect x="76" y="70" width="8" height="28" fill="#8a6a3a" />
          <path d="M40 150h80v8H40z" fill="#5a4030" />
          <path d="M48 118h64v32H48z" fill="#f4eadc" />
          <path d="M56 126h20M56 136h28" stroke="#c46a3a" strokeWidth="2" />
        </g>
      );
    case "v-spas":
      return (
        <g>
          <ellipse cx="80" cy="150" rx="46" ry="10" fill="#3a2418" />
          <path d="M52 150c4-48 52-48 56 0" fill="#e0b090" />
          <path d="M64 118c6-20 26-20 32 0" fill="#c48a5a" />
          <ellipse cx="80" cy="86" rx="16" ry="6" fill="#8a5030" />
          <rect x="74" y="70" width="12" height="16" fill="#d8a078" />
          <circle cx="40" cy="120" r="3" fill="#f4eadc" opacity="0.5" />
          <circle cx="120" cy="108" r="2" fill="#f4eadc" opacity="0.5" />
        </g>
      );
    case "v-yana":
      return (
        <g>
          <circle cx="80" cy="78" r="28" fill="#f0b429" />
          <circle cx="80" cy="78" r="12" fill="#5a3818" />
          {Array.from({ length: 10 }).map((_, index) => {
            const angle = (index / 10) * Math.PI * 2;
            return <ellipse key={index} cx={80 + Math.cos(angle) * 28} cy={78 + Math.sin(angle) * 28} rx="8" ry="4" fill="#e2a322" />;
          })}
          <rect x="76" y="108" width="8" height="48" fill="#2f6b32" />
          <path d="M84 128c16 8 18 18 6 20" fill="#3a8a40" />
          <path d="M0 176h160v24H0Z" fill="#2a4a22" />
        </g>
      );
    default:
      return <circle cx="80" cy="100" r="28" fill="#f4eadc" />;
  }
}
