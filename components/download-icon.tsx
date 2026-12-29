/** Marks a song that downloads the first time it's played. It goes away once the song is on the phone. */
export default function DownloadIcon() {
  return (
    <>
      <svg data-testid="to-download" aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1.5 inline-block align-[-2px] opacity-70">
        <path d="M7 18a4.5 4.5 0 0 1-.6-8.96 6 6 0 0 1 11.5 1.2A3.9 3.9 0 0 1 17.5 18M12 11.5V21m-3-3 3 3 3-3" />
      </svg>
      <span className="sr-only">, downloads when you play it</span>
    </>
  )
}
