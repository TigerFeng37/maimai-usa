function Footer({ isMapView = false }) {
  const disclaimer =
    'This is an unofficial directory. All location data is provided as-is. Please verify hours and availability with individual locations.'
  const credit = (
    <span className="shrink-0">
      Created by FENGUY &nbsp;|&nbsp; Last updated: {new Date().toLocaleDateString()}
    </span>
  )

  // The map keeps every pixel it can: one quiet line, and nothing on phones.
  if (isMapView) {
    return (
      <footer className="hidden md:flex shrink-0 items-center justify-between gap-4 px-3 h-8 bg-surface border-t border-line text-xs text-muted">
        <span className="truncate">{disclaimer}</span>
        {credit}
      </footer>
    )
  }

  return (
    <footer className="shrink-0 mt-auto bg-surface border-t border-line text-sm text-muted">
      <div className="max-w-5xl mx-auto px-5 md:px-4 py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-1.5">
          <img src="/kuma.png" alt="" className="w-8 h-8 -mt-1 object-contain" />
          <span className="text-base text-ink">
            <span className="font-medium">Maimai North America</span>
            <span className="font-light text-muted"> Directory</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a href="https://maimai.sega.com/" target="_blank" rel="noopener noreferrer" className="hover:text-ink hover:underline">
            maimai official site
          </a>
          <a href="https://discord.gg/pVh2MjXR" target="_blank" rel="noopener noreferrer" className="hover:text-ink hover:underline">
            GekiChuMai Discord
          </a>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="max-w-5xl mx-auto px-5 md:px-4 py-4 flex flex-col md:flex-row md:justify-between gap-2 text-xs">
          <span className="leading-snug">{disclaimer}</span>
          {credit}
        </div>
      </div>
    </footer>
  )
}

export default Footer
