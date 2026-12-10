"use client";

import React, { useRef } from "react";

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  maxTilt?: number;
}

/**
 * Silky 60fps 3D perspective card using requestAnimationFrame + direct DOM transforms
 * (zero React re-renders on mousemove and no background color overlay on hover).
 */
export function TiltCard({ children, className = "", style, maxTilt = 6, ...rest }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const handleEnter = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 0.14s ease-out, box-shadow 0.22s ease, border-color 0.22s ease";
  };

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const px = (clientX - rect.left) / Math.max(rect.width, 1);
      const py = (clientY - rect.top) / Math.max(rect.height, 1);
      const ry = (px - 0.5) * (maxTilt * 2);
      const rx = (0.5 - py) * (maxTilt * 2);
      el.style.transition = "transform 0.06s linear, box-shadow 0.22s ease, border-color 0.22s ease";
      el.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      el.style.boxShadow =
        "0 22px 44px -16px rgba(0, 212, 255, 0.2), 0 14px 28px -12px rgba(2, 6, 23, 0.9)";
    });
  };

  const handleLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease, border-color 0.3s ease";
    el.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
    el.style.boxShadow = "";
  };

  return (
    <div
      ref={ref}
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`will-change-transform ${className}`}
      style={{
        ...style,
        transform: "perspective(1000px) rotateX(0deg) rotateY(0deg)",
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
