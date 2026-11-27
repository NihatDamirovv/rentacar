"use client";

import { useEffect, useState } from "react";

/* Live countdown to an absolute ISO timestamp — recomputed every
   second from Date.now() so server clock skew never accumulates. */
export function Countdown({
  to,
  onExpire,
  className,
}: {
  to: string;
  onExpire?: () => void;
  className?: string;
}) {
  const [left, setLeft] = useState(() => Math.max(0, new Date(to).getTime() - Date.now()));

  useEffect(() => {
    const id = setInterval(() => {
      const l = Math.max(0, new Date(to).getTime() - Date.now());
      setLeft(l);
      if (l === 0) {
        clearInterval(id);
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [to, onExpire]);

  const totalSec = Math.floor(left / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <span dir="ltr" className={className}>
      {d > 0 ? `${d}d ` : ""}
      {pad(h)}:{pad(m)}:{pad(s)}
    </span>
  );
}
