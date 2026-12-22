"use client";
import type { PointerEvent } from "react";

export default function Seal() {
  function tilt(e: PointerEvent<HTMLDivElement>) {
    if (
      e.pointerType !== "mouse" ||
      !matchMedia("(prefers-reduced-motion:no-preference)").matches
    )
      return;
    const { left, top, width, height } =
      e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - left) / width - 0.5,
      y = (e.clientY - top) / height - 0.5;
    e.currentTarget.style.setProperty(
      "--tilt",
      "rotateX(" + -y * 40 + "deg) rotateY(" + x * 40 + "deg)",
    );
    e.currentTarget.style.setProperty("--shine", 50 + x * 85 + "%");
  }
  return (
    <div
      aria-hidden
      className="stamp"
      onPointerMove={tilt}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--tilt");
        currentTarget.style.removeProperty("--shine");
      }}
    >
      <svg viewBox="0 0 120 120">
        <defs>
          <path id="ring" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1 -92 0" />
        </defs>
        <g fill="none" stroke="currentColor" strokeWidth=".7">
          <circle cx="60" cy="60" r="55" />
          <circle cx="60" cy="60" r="40" />
          <circle cx="60" cy="60" r="37" strokeDasharray="1 2" />
        </g>
        <text
          fontSize="8.3"
          letterSpacing="2.1"
          fontWeight="750"
          fill="currentColor"
        >
          <textPath href="#ring" textLength="286">
            FORMA BARBERSHOP • ПЕТРОВКА 20 • МОСКВА •{" "}
          </textPath>
        </text>
        <path
          fill="currentColor"
          d="M42 37h38v14h-1q-2-11-12-11h-9v19h5q9 0 10-9h1v21h-1q-1-9-10-9h-5v13q0 7 9 7v1H42v-1q7 0 7-7V46q0-7-7-7Z"
        />
      </svg>
    </div>
  );
}
