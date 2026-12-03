"use client";

import dynamic from "next/dynamic";

// Three.js solo en el cliente y en su propio chunk: no bloquea el HTML inicial de la landing.
const ZenitScene = dynamic(() => import("./zenit-scene"), { ssr: false });

export function HeroScene({ className }: { className?: string }) {
  return <ZenitScene className={className} />;
}
