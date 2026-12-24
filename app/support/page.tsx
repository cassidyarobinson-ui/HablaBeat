import type { Metadata } from "next"
import { InfoPage, Topic } from "@/components/landing/info-page"
import s from "@/components/landing/landing.module.css"

export const metadata: Metadata = {
  title: "HablaBeat Support",
  description: "Get help with HablaBeat.",
}

const EMAIL = "cassidyarobinson@gmail.com"

export default function SupportPage() {
  return (
    <InfoPage
      title="HablaBeat Support"
      intro={
        <>
          <p>
            Questions, problems, or feedback about HablaBeat? Email us. We read every message and aim to reply within 2
            business days.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a
              href={`mailto:${EMAIL}?subject=HablaBeat%20Support`}
              className={`${s.btn} text-xl`}
              style={{ "--face": "#ffcb2e", "--base": "#b88700" } as React.CSSProperties}
            >
              Email Support
            </a>
            <span className="select-all break-all">{EMAIL}</span>
          </div>
        </>
      }
    >
      <Topic title="How do I play?">
        <p>
          Pick a song, then tap <strong>¡Vamos!</strong> to play the bubble-pop game or the 🎤 mic button to sing along
          with the lyrics. Catch the right Spanish words to score.
        </p>
      </Topic>
      <Topic title="Is there a cost?">
        <p>HablaBeat is free. There are no ads and no accounts.</p>
      </Topic>
      <Topic title="Does it work offline?">
        <p>
          The songs are bundled in the app, so the games work without a connection. Some extra content may need internet.
        </p>
      </Topic>
      <Topic title="Is my progress saved?">
        <p>
          Yes. Your scores, coins, and preferences are stored on your device. They&apos;re removed if you delete the app.
        </p>
      </Topic>
      <Topic title="How do I report a bug or request a feature?">
        <p>
          Email us at <a href={`mailto:${EMAIL}`}>{EMAIL}</a> with what you expected, what happened, and your device model
          if relevant.
        </p>
      </Topic>
      <Topic title="Privacy">
        <p>
          HablaBeat doesn&apos;t collect personal data. Read the full <a href="/privacy">Privacy Policy</a>.
        </p>
      </Topic>
    </InfoPage>
  )
}
