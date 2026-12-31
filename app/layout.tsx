import type React from "react"
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import "./globals.css"

// The fonts live in app/fonts, so builds don't depend on Google Fonts
const inter = localFont({ src: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", variable: "--font-inter", display: "swap" })
const fredoka = localFont({ src: "./fonts/fredoka-latin-700-normal.woff2", weight: "700", variable: "--font-fredoka", display: "swap" })
const chango = localFont({ src: "./fonts/chango-latin-400-normal.woff2", weight: "400", variable: "--font-chango", display: "swap" })
const montserrat = localFont({ src: "./fonts/montserrat-latin-wght-normal.woff2", weight: "100 900", variable: "--font-montserrat", display: "swap" })

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  metadataBase: new URL("https://hablabeat.com"),
  title: "HablaBeat",
  description: "Learn Spanish through song — pop bubbles, collect coins, and level up your vocabulary!",
  generator: "v0.app",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "HablaBeat",
  },
  openGraph: {
    title: "HablaBeat 🥕",
    description: "Learn Spanish through song — pop bubbles, collect coins, and level up your vocabulary!",
    url: "https://hablabeat.com",
    siteName: "HablaBeat",
    images: [
      {
        url: "https://hablabeat.com/images/super-bunny-heart.jpg",
        width: 1200,
        height: 630,
        alt: "HablaBeat — Learn Spanish through song",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HablaBeat 🥕",
    description: "Learn Spanish through song — pop bubbles, collect coins, and level up your vocabulary!",
    images: ["https://hablabeat.com/images/super-bunny-heart.jpg"],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${fredoka.variable} ${chango.variable} ${montserrat.variable}`}>
      <head>
        {/* PWA full-screen mode on iOS */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="HablaBeat" />
        <meta name="theme-color" content="#a855f7" />
        <link rel="apple-touch-icon" href="/images/hablabeat-logo.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="font-sans" suppressHydrationWarning>{children}</body>
    </html>
  )
}
