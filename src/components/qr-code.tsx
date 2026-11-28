"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QrCode({ value }: { value: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!value) return;
    let live = true;
    QRCode.toDataURL(value, {
      margin: 1,
      width: 280,
      errorCorrectionLevel: "M",
      color: { dark: "#1a120e", light: "#f4eadc" },
    }).then((url) => {
      if (live) setSrc(url);
    });
    return () => {
      live = false;
    };
  }, [value]);

  if (!value || !src) return <div className="size-28 shrink-0 rounded-2xl bg-cream/80" />;
  return (
    // QR is a generated data URL, not a content image.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="QR код за влизане в стаята" className="size-28 shrink-0 rounded-2xl" />
  );
}
