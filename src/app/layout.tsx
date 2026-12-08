import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { getSiteSettings } from "@/lib/queries";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const settings = getSiteSettings();
    const siteName = settings.site_name || "Nursyifa Project";
    const description =
      settings.hero_description ||
      settings.site_tagline ||
      "Etalase Karya & Inovasi Web Digital — Nursyifa Project (an.my.id)";

    return {
      title: {
        default: `${siteName} — ${settings.site_tagline || "Etalase Karya Web"}`,
        template: `%s | ${siteName}`,
      },
      description,
      metadataBase: new URL(
        process.env.NEXT_PUBLIC_SITE_URL || "https://an.my.id"
      ),
      openGraph: {
        title: siteName,
        description,
        type: "website",
        locale: "id_ID",
      },
    };
  } catch {
    return {
      title: "Nursyifa Project — Etalase Karya Web",
      description: "Etalase website dan aplikasi karya Nursyifa Project.",
    };
  }
}

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem('nursyifa-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
