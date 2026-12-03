/** The teal disc that always means "this many maimai cabinets". */
function CabDisc({ location, size = '2.25rem', className = '' }) {
  const count = location.cabs
  const label =
    count == null
      ? 'Cabinet count not confirmed'
      : `${count} ${count === 1 ? 'cabinet' : 'cabinets'}`

  return (
    <span
      className={`cab-disc ${className}`}
      style={{ '--disc': size }}
      data-state={location.active ? 'active' : 'soon'}
      role="img"
      aria-label={label}
      title={label}
    >
      {count ?? '?'}
    </span>
  )
}

export default CabDisc
