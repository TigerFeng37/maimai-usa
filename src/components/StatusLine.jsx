/** One line saying whether you can play here right now. */
function StatusLine({ location, status, quiet = false, className = '' }) {
  let dot = 'closed'
  let lead = null
  let rest = null

  if (location.isPrivate) {
    lead = 'Private venue'
  } else if (!location.active) {
    lead = 'Coming soon'
  } else if (status?.state === 'open') {
    dot = 'open'
    lead = 'Open'
    rest = status.detail
  } else if (status?.state === 'closed') {
    lead = 'Closed'
    rest = status.detail
  } else if (quiet) {
    // In dense lists, say nothing rather than repeat "not listed" on every row.
    return null
  } else {
    rest = 'Hours not listed'
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-sm ${className}`}>
      {lead && <span className="live-dot" data-state={dot} aria-hidden="true" />}
      {lead && <span className={dot === 'open' ? 'text-ink font-medium' : 'text-muted font-medium'}>{lead}</span>}
      {rest && <span className="text-muted">{rest}</span>}
    </span>
  )
}

export default StatusLine
