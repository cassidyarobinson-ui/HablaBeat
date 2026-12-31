import type { Metadata, Viewport } from "next"
import HablaBeatGame from "@/components/hablabeat-game"
import SharedBeatOpener from "@/components/shared-beat"
import PadNav from "@/components/pad-nav"
import { AccountKeeper } from "@/components/account"

export const metadata: Metadata = {
  title: "Play HablaBeat",
  alternates: { canonical: "/play" },
}

// The game locks zoom so fast taps don't trigger double-tap zoom.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
}

export default function PlayPage() {
  return (
    <>
      <HablaBeatGame />
      <PadNav />
      <AccountKeeper />
      <SharedBeatOpener />
    </>
  )
}
