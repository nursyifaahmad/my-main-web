"use client";

import { Globe, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

export type DevicePreviewMode = "combined" | "desktop" | "mobile";

interface DeviceShowcasePreviewProps {
  desktopImage?: string;
  mobileImage?: string;
  title: string;
  url: string;
  mode?: DevicePreviewMode;
  variant?: "card" | "modal" | "compact";
  interactiveHover?: boolean;
}

function formatHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).host;
  } catch {
    return rawUrl || "an.my.id";
  }
}

export function DeviceShowcasePreview({
  desktopImage = "",
  mobileImage = "",
  title,
  url,
  mode = "combined",
  variant = "card",
  interactiveHover = false,
}: DeviceShowcasePreviewProps) {
  const [desktopErr, setDesktopErr] = useState(false);
  const [mobileErr, setMobileErr] = useState(false);

  useEffect(() => {
    setDesktopErr(false);
  }, [desktopImage]);

  useEffect(() => {
    setMobileErr(false);
  }, [mobileImage]);

  const host = formatHost(url);
  const validDesktop = Boolean(desktopImage) && !desktopErr;
  const validDedicatedMobile = Boolean(mobileImage) && !mobileErr;
  const phoneSrc = validDedicatedMobile
    ? mobileImage
    : validDesktop
      ? desktopImage
      : "";

  const isCard = variant === "card";
  const isCompact = variant === "compact";

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#0F766E] to-[#0F172A] select-none">
      {/* Ambient studio glow orbs */}
      <div className="pointer-events-none absolute -top-12 -right-10 h-44 w-44 rounded-full bg-emerald-400/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-14 -left-10 h-44 w-44 rounded-full bg-teal-300/15 blur-2xl" />
      {/* Subtle studio dot grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)",
          backgroundSize: isCompact ? "10px 10px" : "16px 16px",
        }}
      />

      {/* === MODE: COMBINED (Desktop Website + Smartphone) === */}
      {mode === "combined" && (
        <div
          className={`relative flex h-full w-full ${
            isCompact
              ? "items-end px-2 pt-2 pb-1.5"
              : isCard
                ? "items-end px-4 pt-11 pb-2.5"
                : "items-center justify-center px-5 pt-14 pb-13 sm:px-8"
          }`}
        >
          <div
            className={`relative flex w-full items-end ${
              isCompact ? "h-full" : isCard ? "h-full" : "max-w-[360px] sm:max-w-[385px]"
            }`}
          >
            {/* Desktop Browser Mockup (Left / Back) */}
            <div
              className={`relative flex flex-col overflow-hidden border border-white/15 bg-slate-900 shadow-[0_14px_30px_-8px_rgba(2,6,23,0.75)] transition-transform duration-300 ease-out ${
                isCompact
                  ? "w-[78%] rounded-md"
                  : isCard
                    ? "w-[78%] rounded-xl"
                    : "w-[77%] rounded-xl sm:rounded-2xl"
              } ${interactiveHover ? "group-hover:scale-[1.015]" : ""}`}
            >
              {/* Browser Top Chrome */}
              <div
                className={`flex shrink-0 items-center gap-1 border-b border-white/10 bg-slate-800/95 ${
                  isCompact ? "h-2.5 px-1.5" : isCard ? "h-4.5 px-2" : "h-5.5 px-2.5"
                }`}
              >
                <span
                  className={`rounded-full bg-rose-400/90 ${
                    isCompact ? "h-1 w-1" : "h-1.5 w-1.5"
                  }`}
                />
                <span
                  className={`rounded-full bg-amber-300/90 ${
                    isCompact ? "h-1 w-1" : "h-1.5 w-1.5"
                  }`}
                />
                <span
                  className={`rounded-full bg-emerald-400/90 ${
                    isCompact ? "h-1 w-1" : "h-1.5 w-1.5"
                  }`}
                />
                {!isCompact && (
                  <div className="mx-auto max-w-[68%] truncate rounded-full bg-slate-950/65 px-2 py-0.2 font-mono text-[8px] leading-tight text-slate-300/90">
                    {host}
                  </div>
                )}
              </div>

              {/* Desktop Viewport */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                {validDesktop ? (
                  <img
                    src={desktopImage}
                    alt={`${title} versi website`}
                    loading="lazy"
                    onError={() => setDesktopErr(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-emerald-950/80 to-slate-950 p-3 text-emerald-100/80">
                    <Globe className={isCompact ? "h-3.5 w-3.5" : "mb-1 h-7 w-7 opacity-80"} />
                    {!isCompact && (
                      <span className="max-w-full truncate font-mono text-[10px] opacity-80">
                        {host}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Overlapping Smartphone Mockup (Right / Front) */}
            <div
              className={`absolute right-0 bottom-0 z-10 flex flex-col overflow-hidden bg-slate-950 shadow-[0_16px_32px_-6px_rgba(2,6,23,0.9)] ring-1 ring-white/25 transition-transform duration-300 ease-out ${
                isCompact
                  ? "w-[27%] rounded-[6px] border-[1.5px] border-slate-800 p-[1px]"
                  : isCard
                    ? "w-[25%] max-w-[84px] rounded-[13px] border-[2.5px] border-slate-800 p-[2px]"
                    : "w-[25%] max-w-[98px] rounded-[15px] border-[3px] border-slate-800 p-[2.5px]"
              } ${
                interactiveHover
                  ? "group-hover:-translate-y-1.5 group-hover:scale-[1.04]"
                  : ""
              }`}
            >
              {/* Smartphone Screen */}
              <div
                className={`relative aspect-[9/18] w-full overflow-hidden bg-slate-900 ${
                  isCompact
                    ? "rounded-[4px]"
                    : isCard
                      ? "rounded-[9px]"
                      : "rounded-[12px]"
                }`}
              >
                {/* Dynamic Island Notch */}
                {!isCompact && (
                  <div className="pointer-events-none absolute top-1 left-1/2 z-10 h-1.5 w-6 -translate-x-1/2 rounded-full bg-slate-950/90 ring-1 ring-white/10" />
                )}

                {phoneSrc ? (
                  <img
                    src={phoneSrc}
                    alt={`${title} versi smartphone`}
                    loading="lazy"
                    onError={() => {
                      if (validDedicatedMobile) {
                        setMobileErr(true);
                      } else {
                        setDesktopErr(true);
                      }
                    }}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-emerald-950 to-slate-950 p-1.5 text-emerald-200/75">
                    <Smartphone
                      className={isCompact ? "h-2.5 w-2.5" : "h-4 w-4 opacity-80"}
                    />
                  </div>
                )}

                {/* Bottom Home Indicator */}
                {!isCompact && (
                  <div className="pointer-events-none absolute bottom-1 left-1/2 z-10 h-0.5 w-5 -translate-x-1/2 rounded-full bg-white/45" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODE: DESKTOP ONLY (Modal Switcher) === */}
      {mode === "desktop" && (
        <div className="relative flex h-full w-full items-center justify-center px-5 pt-13 pb-11 sm:px-8">
          <div className="flex w-full max-w-[460px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl shadow-slate-950/80">
            <div className="flex h-6 shrink-0 items-center gap-1.5 border-b border-white/10 bg-slate-800/95 px-3">
              <span className="h-2 w-2 rounded-full bg-rose-400/90" />
              <span className="h-2 w-2 rounded-full bg-amber-300/90" />
              <span className="h-2 w-2 rounded-full bg-emerald-400/90" />
              <div className="mx-auto max-w-[70%] truncate rounded-full bg-slate-950/65 px-3 py-0.5 font-mono text-[10px] text-slate-300">
                {host}
              </div>
            </div>
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
              {validDesktop ? (
                <img
                  src={desktopImage}
                  alt={`${title} versi website`}
                  onError={() => setDesktopErr(true)}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 text-emerald-100/80">
                  <Globe className="mb-2 h-10 w-10 opacity-80" />
                  <span className="font-mono text-xs">{host}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === MODE: MOBILE ONLY (Modal Switcher) === */}
      {mode === "mobile" && (
        <div className="relative flex h-full w-full items-center justify-center gap-5 px-5 pt-13 pb-11">
          <div className="relative flex h-full max-h-[225px] aspect-[9/18] flex-col overflow-hidden rounded-[22px] border-[3.5px] border-slate-800 bg-slate-950 p-[3px] shadow-2xl shadow-slate-950/85 ring-1 ring-white/25">
            <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-slate-900">
              <div className="pointer-events-none absolute top-1.5 left-1/2 z-10 h-2 w-8 -translate-x-1/2 rounded-full bg-slate-950/90 ring-1 ring-white/10" />
              {phoneSrc ? (
                <img
                  src={phoneSrc}
                  alt={`${title} versi smartphone`}
                  onError={() => {
                    if (validDedicatedMobile) {
                      setMobileErr(true);
                    } else {
                      setDesktopErr(true);
                    }
                  }}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-emerald-950 to-slate-950 text-emerald-200/80">
                  <Smartphone className="h-7 w-7 opacity-80" />
                </div>
              )}
              <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-10 h-1 w-8 -translate-x-1/2 rounded-full bg-white/45" />
            </div>
          </div>

          <div className="hidden max-w-[200px] space-y-1.5 text-left text-white/90 sm:block">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-white/15">
              <Smartphone className="h-3 w-3" />
              Versi Smartphone
            </span>
            <p className="text-xs leading-relaxed text-slate-200/85">
              {validDedicatedMobile
                ? "Pratinjau tampilan responsif layar ponsel (390×844)."
                : "Pratinjau layar ponsel (menggunakan tampilan utama website)."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
