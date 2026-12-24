import type { Metadata } from "next"
import LandingPage from "@/components/landing/landing-page"

// Web only. The iPhone app opens straight into the game: scripts/build-ios.sh
// swaps this file for app/play/page.tsx while it builds, then puts it back.

export const metadata: Metadata = {
  title: "HablaBeat: Learn Spanish through song",
  description:
    "A rhythm game that teaches you Spanish. Follow the lyrics, hit the arrows on the beat, and pick up real vocabulary across 50 original songs.",
  alternates: { canonical: "/" },
}

export default function Home() {
  return <LandingPage />
}
