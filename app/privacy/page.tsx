import type { Metadata } from "next"
import { InfoPage, Topic } from "@/components/landing/info-page"

export const metadata: Metadata = {
  title: "HablaBeat Privacy Policy",
  description: "How HablaBeat handles your data.",
}

export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy Policy"
      intro={
        <>
          <p>
            HablaBeat is a Spanish language learning app that teaches vocabulary through music-based games. This policy
            explains what data the app uses, where it goes, and what it doesn&apos;t do.
          </p>
          <p className="mt-4">Last updated: May 22, 2026</p>
        </>
      }
    >
      <Topic title="What HablaBeat collects">
        <p>
          <strong>Nothing personally identifying.</strong> HablaBeat does not require an account,
          login, email, or phone number. There is no tracking pixel, no advertising network, and no
          third-party analytics built in.
        </p>
      </Topic>
      <Topic title="What HablaBeat stores on your device">
        <ul>
          <li>Game progress (which songs you&apos;ve played, scores, coins collected)</li>
          <li>Volume and game mode preferences (Slower / Normal / Key Words)</li>
        </ul>
        <p>This data lives only on your device. If you uninstall the app, it&apos;s gone.</p>
      </Topic>
      <Topic title="Audio and content">
        <p>
          HablaBeat plays Spanish-language songs and shows lyric translations. The audio and lyrics
          are stored within the app or streamed from HablaBeat&apos;s servers.
        </p>
      </Topic>
      <Topic title="What HablaBeat accesses">
        <ul>
          <li><strong>Internet connection</strong> — to load songs and game content</li>
          <li><strong>Device storage</strong> — to cache song timing data and progress</li>
        </ul>
        <p>HablaBeat does NOT access your microphone, camera, location, contacts, or photos.</p>
      </Topic>
      <Topic title="Children’s privacy">
        <p>
          HablaBeat is family-friendly and rated 4+. The app does not knowingly collect information
          from anyone, including children under 13. There are no chat features, no user-generated
          content, and no way for users to communicate with each other.
        </p>
      </Topic>
      <Topic title="Third-party services">
        <p>
          HablaBeat uses Vercel for web hosting and Capacitor as the iOS wrapper framework. Neither
          receives any personal data about you from this app.
        </p>
      </Topic>
      <Topic title="Changes to this policy">
        <p>
          If this policy changes, the updated version will be posted at the same URL with a new
          &quot;Last updated&quot; date.
        </p>
      </Topic>
      <Topic title="Contact">
        <p>
          For privacy questions, email{" "}
          <a href="mailto:cassidyarobinson@gmail.com">
            cassidyarobinson@gmail.com
          </a>
          .
        </p>
      </Topic>
      <p className="border-t-4 border-[#14123a] pt-8 font-semibold">
        HablaBeat is built and maintained as an independent project to make Spanish language learning fun and accessible
        through music.
      </p>
    </InfoPage>
  )
}
