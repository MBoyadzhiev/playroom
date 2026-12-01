"use client";

import { AVATAR_IDS, isAvatarId, PHOTO_LIMIT, type AvatarId } from "@/lib/avatars";
import { useEffect, useRef, useState } from "react";

const DELAY: Record<AvatarId, string> = {
  sun: "0s",
  moon: "0.4s",
  fox: "0.8s",
  cat: "1.1s",
  owl: "0.2s",
  bear: "1.6s",
  frog: "0.6s",
  panda: "1.3s",
  lion: "0.9s",
  bunny: "0.3s",
  ghost: "1.5s",
  star: "0.7s",
};

export function Avatar({ value, size = 40 }: { value: string | null; size?: number }) {
  if (value?.startsWith("data:image/")) {
    return (
      <img
        src={value}
        alt=""
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  const id = value && isAvatarId(value) ? value : "sun";
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={`avatar-live avatar-live-${id}`}
      style={{ animationDelay: DELAY[id] }}
    >
      <Face id={id} />
    </svg>
  );
}

function Eyes({ fill, shine = "#fff", y = 30 }: { fill: string; shine?: string; y?: number }) {
  return (
    <g className="avatar-eyes">
      <circle cx="23" cy={y} r="4.2" fill={fill} />
      <circle cx="41" cy={y} r="4.2" fill={fill} />
      <circle cx="24.4" cy={y - 1.3} r="1.3" fill={shine} />
      <circle cx="42.4" cy={y - 1.3} r="1.3" fill={shine} />
    </g>
  );
}

function Face({ id }: { id: AvatarId }) {
  if (id === "sun") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#ffd15c" />
        <g className="avatar-rays">
          <path d="M32 4v6M32 54v6M4 32h6M54 32h6M12 12l4 4M48 48l4 4M12 52l4-4M48 16l4-4" stroke="#f0a020" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="32" cy="34" r="16" fill="#ffe38a" />
        <Eyes fill="#140e0c" y={32} />
        <path d="M24 40c2.5 4 13.5 4 16 0" fill="none" stroke="#140e0c" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="18" cy="38" r="2.2" fill="#ffb4a2" className="avatar-cheek" />
        <circle cx="46" cy="38" r="2.2" fill="#ffb4a2" className="avatar-cheek" />
      </>
    );
  }
  if (id === "moon") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#2c2650" />
        <circle cx="28" cy="32" r="20" fill="#efe8ff" />
        <circle cx="40" cy="28" r="16" fill="#2c2650" />
        <circle cx="50" cy="16" r="1.6" fill="#fff6c2" className="avatar-twinkle" />
        <g className="avatar-eyes">
          <path d="M16 32c1.4-2 3.6-2 5 0" fill="none" stroke="#2c2650" strokeWidth="2" strokeLinecap="round" />
          <path d="M26 34c1.4-2 3.6-2 5 0" fill="none" stroke="#2c2650" strokeWidth="2" strokeLinecap="round" />
        </g>
        <path d="M18 40c1.2 2 5 2 6.4 0" fill="none" stroke="#2c2650" strokeWidth="1.8" strokeLinecap="round" />
      </>
    );
  }
  if (id === "fox") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#ff8a3d" />
        <path d="M14 22l8 12-8-2z" fill="#ffb07a" />
        <path d="M50 22l-8 12 8-2z" fill="#ffb07a" />
        <path d="M18 16l6 14-8 2z" fill="#140e0c" />
        <path d="M46 16l-6 14 8 2z" fill="#140e0c" />
        <ellipse cx="32" cy="40" rx="12" ry="9" fill="#fff4e8" />
        <Eyes fill="#140e0c" y={30} />
        <ellipse cx="32" cy="38" rx="2.2" ry="1.6" fill="#140e0c" />
        <path d="M27 43c1.6 2 8.4 2 10 0" fill="none" stroke="#140e0c" strokeWidth="1.8" strokeLinecap="round" />
      </>
    );
  }
  if (id === "cat") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#f7c7b0" />
        <path d="M16 24l6 10-8 1z" fill="#e7a48c" />
        <path d="M48 24l-6 10 8 1z" fill="#e7a48c" />
        <path d="M18 18l5 12-7 0z" fill="#140e0c" />
        <path d="M46 18l-5 12 7 0z" fill="#140e0c" />
        <Eyes fill="#3a7d44" shine="#d8ffb0" y={32} />
        <path d="M32 36v3" stroke="#140e0c" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M20 34h6M38 34h6" stroke="#140e0c" strokeWidth="1.2" strokeLinecap="round" className="avatar-whisker" />
        <path d="M28 43c1.2 1.6 6.8 1.6 8 0" fill="none" stroke="#140e0c" strokeWidth="1.8" strokeLinecap="round" />
      </>
    );
  }
  if (id === "owl") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#c9843a" />
        <circle cx="23" cy="30" r="9" fill="#fff8ee" />
        <circle cx="41" cy="30" r="9" fill="#fff8ee" />
        <g className="avatar-eyes">
          <circle cx="23" cy="30" r="4" fill="#140e0c" />
          <circle cx="41" cy="30" r="4" fill="#140e0c" />
          <circle cx="24.4" cy="28.6" r="1.4" fill="#fff" />
          <circle cx="42.4" cy="28.6" r="1.4" fill="#fff" />
        </g>
        <path d="M32 34l-4 5h8z" fill="#f0b429" />
        <path d="M18 18l6 6M46 18l-6 6" stroke="#8a4e16" strokeWidth="2" strokeLinecap="round" />
      </>
    );
  }
  if (id === "bear") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#8d5a3c" />
        <circle cx="16" cy="18" r="7" fill="#6e4128" />
        <circle cx="48" cy="18" r="7" fill="#6e4128" />
        <ellipse cx="32" cy="40" rx="12" ry="10" fill="#f0d2b4" />
        <Eyes fill="#140e0c" y={30} />
        <ellipse cx="32" cy="38" rx="3" ry="2.2" fill="#140e0c" />
        <path d="M26 44c2 2.4 10 2.4 12 0" fill="none" stroke="#140e0c" strokeWidth="1.8" strokeLinecap="round" />
      </>
    );
  }
  if (id === "frog") {
    return (
      <>
        <circle cx="32" cy="36" r="26" fill="#6fbf63" />
        <g className="avatar-eyes">
          <circle cx="20" cy="20" r="9" fill="#fff" />
          <circle cx="44" cy="20" r="9" fill="#fff" />
          <circle cx="20" cy="20" r="4" fill="#140e0c" />
          <circle cx="44" cy="20" r="4" fill="#140e0c" />
          <circle cx="21.4" cy="18.6" r="1.3" fill="#fff" />
          <circle cx="45.4" cy="18.6" r="1.3" fill="#fff" />
        </g>
        <path d="M22 42c3 6 17 6 20 0" fill="none" stroke="#140e0c" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="16" cy="40" r="2.4" fill="#ffb4c8" className="avatar-cheek" />
        <circle cx="48" cy="40" r="2.4" fill="#ffb4c8" className="avatar-cheek" />
      </>
    );
  }
  if (id === "panda") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#f7f1e8" />
        <circle cx="14" cy="16" r="8" fill="#140e0c" />
        <circle cx="50" cy="16" r="8" fill="#140e0c" />
        <ellipse cx="22" cy="32" rx="8" ry="9" fill="#140e0c" />
        <ellipse cx="42" cy="32" rx="8" ry="9" fill="#140e0c" />
        <g className="avatar-eyes">
          <circle cx="22" cy="32" r="3.2" fill="#fff" />
          <circle cx="42" cy="32" r="3.2" fill="#fff" />
          <circle cx="23" cy="31" r="1.2" fill="#140e0c" />
          <circle cx="43" cy="31" r="1.2" fill="#140e0c" />
        </g>
        <ellipse cx="32" cy="40" rx="3" ry="2" fill="#140e0c" />
        <path d="M28 45c1.2 1.4 6.8 1.4 8 0" fill="none" stroke="#140e0c" strokeWidth="1.6" strokeLinecap="round" />
      </>
    );
  }
  if (id === "lion") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#e2a23a" />
        <g className="avatar-mane">
          <circle cx="32" cy="14" r="5" fill="#c47a1a" />
          <circle cx="16" cy="22" r="5" fill="#c47a1a" />
          <circle cx="48" cy="22" r="5" fill="#c47a1a" />
          <circle cx="14" cy="38" r="5" fill="#c47a1a" />
          <circle cx="50" cy="38" r="5" fill="#c47a1a" />
          <circle cx="24" cy="50" r="5" fill="#c47a1a" />
          <circle cx="40" cy="50" r="5" fill="#c47a1a" />
        </g>
        <circle cx="32" cy="32" r="16" fill="#f6d28a" />
        <Eyes fill="#140e0c" y={31} />
        <ellipse cx="32" cy="40" rx="5" ry="3.5" fill="#140e0c" />
        <circle cx="32" cy="39" r="1.4" fill="#f6d28a" />
      </>
    );
  }
  if (id === "bunny") {
    return (
      <>
        <circle cx="32" cy="36" r="24" fill="#f7d5e0" />
        <g className="avatar-ears">
          <ellipse cx="22" cy="16" rx="5" ry="12" fill="#f7d5e0" />
          <ellipse cx="42" cy="16" rx="5" ry="12" fill="#f7d5e0" />
          <ellipse cx="22" cy="16" rx="2.4" ry="8" fill="#f3a8be" />
          <ellipse cx="42" cy="16" rx="2.4" ry="8" fill="#f3a8be" />
        </g>
        <Eyes fill="#140e0c" y={36} />
        <ellipse cx="32" cy="42" rx="2" ry="1.4" fill="#e07a96" />
        <path d="M28 46c1.2 1.6 6.8 1.6 8 0" fill="none" stroke="#140e0c" strokeWidth="1.6" strokeLinecap="round" />
      </>
    );
  }
  if (id === "ghost") {
    return (
      <>
        <circle cx="32" cy="32" r="32" fill="#d9d3ef" />
        <g className="avatar-float">
          <path d="M16 36c0-12 6-22 16-22s16 10 16 22v10l-5-4-5 4-6-4-6 4-5-4-5 4z" fill="#fff" />
          <g className="avatar-eyes">
            <ellipse cx="25" cy="32" rx="3" ry="4" fill="#3a3458" />
            <ellipse cx="39" cy="32" rx="3" ry="4" fill="#3a3458" />
          </g>
          <ellipse cx="32" cy="40" rx="3" ry="2.2" fill="#3a3458" />
        </g>
      </>
    );
  }
  return (
    <>
      <circle cx="32" cy="32" r="32" fill="#3d7ec4" />
      <g className="avatar-twinkle">
        <path d="M32 10l3 8h8l-6.5 5 2.5 8L32 26l-7 5 2.5-8L21 18h8z" fill="#ffe38a" />
      </g>
      <Eyes fill="#140e0c" y={40} />
      <path d="M26 48c2 2.4 10 2.4 12 0" fill="none" stroke="#140e0c" strokeWidth="1.8" strokeLinecap="round" />
    </>
  );
}

export function presetIds(): readonly AvatarId[] {
  return AVATAR_IDS;
}

export function SelfieCapture({
  onShot,
  onCancel,
}: {
  onShot: (photo: string) => void;
  onCancel: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !navigator.mediaDevices?.getUserMedia) {
      setError("Този телефон няма камера, която да отворим.");
      return;
    }
    let stream: MediaStream | null = null;
    let gone = false;
    void navigator.mediaDevices
      .getUserMedia({ audio: false, video: { facingMode: "user" } })
      .then((next) => {
        if (gone) {
          stopTracks(next);
          return;
        }
        stream = next;
        video.srcObject = next;
        return video.play();
      })
      .then(() => {
        if (!gone) setReady(true);
      })
      .catch(() => {
        if (!gone) setError("Камерата не се отвори. Разреши я от телефона и опитай пак.");
      });
    return () => {
      gone = true;
      if (stream) stopTracks(stream);
      video.srcObject = null;
    };
  }, []);

  return (
    <div className="mt-4">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-label="Предна камера"
        className="aspect-square w-full rounded-[2rem] bg-foam object-cover [transform:scaleX(-1)]"
      />
      {error ? <p className="mt-3 text-coral">{error}</p> : null}
      <div className="mt-4 flex gap-3">
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            const video = videoRef.current;
            if (!video) return;
            try {
              onShot(framePhoto(video));
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : "Снимката не стана.");
            }
          }}
          className="rounded-full bg-coral px-6 py-3.5 text-lg font-semibold text-ink disabled:opacity-40"
        >
          Снимай
        </button>
        <button type="button" onClick={onCancel} className="px-4 text-sm font-semibold text-muted">
          Отказ
        </button>
      </div>
    </div>
  );
}

function framePhoto(video: HTMLVideoElement): string {
  if (!video.videoWidth) throw new Error("Камерата още не е готова.");
  const size = 240;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Снимката не стана.");
  const side = Math.min(video.videoWidth, video.videoHeight);
  const sx = (video.videoWidth - side) / 2;
  const sy = (video.videoHeight - side) / 2;
  ctx.translate(size, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, side, side, 0, 0, size, size);
  let quality = 0.72;
  let data = canvas.toDataURL("image/jpeg", quality);
  while (data.length > PHOTO_LIMIT && quality > 0.35) {
    quality -= 0.08;
    data = canvas.toDataURL("image/jpeg", quality);
  }
  if (data.length > PHOTO_LIMIT) throw new Error("Снимката е твърде голяма.");
  return data;
}

function stopTracks(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop();
}
