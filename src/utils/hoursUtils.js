const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MINUTES_PER_DAY = 24 * 60

// Hours are listed in each arcade's local time, so "open now" has to be
// worked out in the arcade's time zone, not the visitor's. One zone per
// state or province, with longitude cut-offs for the ones that straddle two.
const STATE_TIMEZONES = {
  AL: 'America/Chicago', AK: 'America/Anchorage', AZ: 'America/Phoenix', AR: 'America/Chicago',
  CA: 'America/Los_Angeles', CO: 'America/Denver', CT: 'America/New_York', DE: 'America/New_York',
  DC: 'America/New_York', FL: 'America/New_York', GA: 'America/New_York', HI: 'Pacific/Honolulu',
  ID: 'America/Boise', IL: 'America/Chicago', IN: 'America/Indiana/Indianapolis', IA: 'America/Chicago',
  KS: 'America/Chicago', KY: 'America/New_York', LA: 'America/Chicago', ME: 'America/New_York',
  MD: 'America/New_York', MA: 'America/New_York', MI: 'America/Detroit', MN: 'America/Chicago',
  MS: 'America/Chicago', MO: 'America/Chicago', MT: 'America/Denver', NE: 'America/Chicago',
  NV: 'America/Los_Angeles', NH: 'America/New_York', NJ: 'America/New_York', NM: 'America/Denver',
  NY: 'America/New_York', NC: 'America/New_York', ND: 'America/Chicago', OH: 'America/New_York',
  OK: 'America/Chicago', OR: 'America/Los_Angeles', PA: 'America/New_York', RI: 'America/New_York',
  SC: 'America/New_York', SD: 'America/Chicago', TN: 'America/Chicago', TX: 'America/Chicago',
  UT: 'America/Denver', VT: 'America/New_York', VA: 'America/New_York', WA: 'America/Los_Angeles',
  WV: 'America/New_York', WI: 'America/Chicago', WY: 'America/Denver',
  AB: 'America/Edmonton', BC: 'America/Vancouver', MB: 'America/Winnipeg', NB: 'America/Moncton',
  NL: 'America/St_Johns', NS: 'America/Halifax', ON: 'America/Toronto', PE: 'America/Halifax',
  QC: 'America/Toronto', SK: 'America/Regina', YT: 'America/Whitehorse',
  PR: 'America/Puerto_Rico', GU: 'Pacific/Guam',
}

// [state, "west of this longitude", zone]
const SPLIT_STATES = [
  ['TX', -104.9, 'America/Denver'],
  ['FL', -85.1, 'America/Chicago'],
  ['TN', -85.3, 'America/Chicago'],
  ['KY', -86.0, 'America/Chicago'],
  ['NE', -101.0, 'America/Denver'],
  ['KS', -101.5, 'America/Denver'],
  ['SD', -100.3, 'America/Denver'],
  ['ND', -101.5, 'America/Denver'],
  ['ID', -116.2, 'America/Los_Angeles'],
  ['ON', -90.0, 'America/Winnipeg'],
]

export function getTimeZone(location) {
  if (!location) return null
  const split = SPLIT_STATES.find(
    ([state, lng]) => state === location.state && location.lng != null && location.lng < lng
  )
  return split ? split[2] : STATE_TIMEZONES[location.state] || null
}

// Day of week and minutes past midnight at the arcade right now.
const clockFormatters = new Map()

function clockFormatter(timeZone) {
  const key = timeZone || 'local'
  if (!clockFormatters.has(key)) {
    clockFormatters.set(
      key,
      new Intl.DateTimeFormat('en-US', {
        timeZone: timeZone || undefined,
        weekday: 'long',
        hour: 'numeric',
        minute: 'numeric',
        hourCycle: 'h23',
      })
    )
  }
  return clockFormatters.get(key)
}

function localClock(timeZone, now = new Date()) {
  try {
    const parts = clockFormatter(timeZone).formatToParts(now)
    const get = (type) => parts.find((part) => part.type === type)?.value
    return {
      day: DAY_NAMES.indexOf(get('weekday')),
      minutes: Number(get('hour')) * 60 + Number(get('minute')),
    }
  } catch {
    return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() }
  }
}

function parseClock(text) {
  const match = text.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i)
  if (!match) return null
  let hour = Number(match[1]) % 12
  if (match[3].toUpperCase() === 'PM') hour += 12
  return hour * 60 + Number(match[2] || 0)
}

function formatClock(minutes) {
  const total = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const hour = Math.floor(total / 60)
  const minute = total % 60
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const display = hour % 12 || 12
  return minute ? `${display}:${String(minute).padStart(2, '0')} ${suffix}` : `${display} ${suffix}`
}

/**
 * Parse an hours string ("Sunday 10:00 AM - 2:00 AM\nMonday ...") into a
 * seven-entry week, Sunday first. Each entry is
 * { day, text, open, close, closed, allDay } or null when that day is missing.
 * `close` runs past 1440 when the arcade closes after midnight.
 */
export function parseWeek(hoursString) {
  const week = Array(7).fill(null)
  if (!hoursString) return week

  for (const line of hoursString.split('\n')) {
    const match = line.trim().match(/^(\w+day)\s*(.*)$/i)
    if (!match) continue
    const day = DAY_NAMES.findIndex((name) => name.toLowerCase() === match[1].toLowerCase())
    if (day === -1) continue
    const text = match[2].trim()
    if (!text) continue

    const entry = { day, text, open: null, close: null, closed: false, allDay: false }
    if (/24\s*hours/i.test(text)) {
      entry.allDay = true
      entry.text = 'Open 24 hours'
    } else if (/closed/i.test(text)) {
      entry.closed = true
    } else {
      const [from, to] = text.split(/\s*[-–]\s*/)
      const open = from ? parseClock(from) : null
      let close = to ? parseClock(to) : null
      if (open != null && close != null) {
        if (close <= open) close += MINUTES_PER_DAY
        entry.open = open
        entry.close = close
      }
    }
    week[day] = entry
  }
  return week
}

/**
 * Whether an arcade is open right now, in its own time zone.
 * Returns { state: 'open' | 'closed' | 'unknown', label, detail }.
 */
export function getOpenStatus(location, now = new Date()) {
  const unknown = { state: 'unknown', label: null, detail: null }
  if (!location?.hours) return unknown

  const week = parseWeek(location.hours)
  if (week.every((entry) => !entry)) return unknown

  const { day, minutes } = localClock(getTimeZone(location), now)
  const today = week[day]
  const yesterday = week[(day + 6) % 7]

  // Some listings give "Open 24 hours" for a single day only; if no listed
  // day says otherwise, treat the arcade as open around the clock.
  const listed = week.filter(Boolean)
  if (today?.allDay || listed.every((entry) => entry.allDay)) {
    return { state: 'open', label: 'Open', detail: '24 hours' }
  }

  // Still inside last night's session (e.g. 1 AM on a "10 AM - 2 AM" day).
  if (yesterday?.close > MINUTES_PER_DAY && minutes < yesterday.close - MINUTES_PER_DAY) {
    return { state: 'open', label: 'Open', detail: `until ${formatClock(yesterday.close)}` }
  }

  if (today?.open != null && minutes >= today.open && minutes < today.close) {
    return { state: 'open', label: 'Open', detail: `until ${formatClock(today.close)}` }
  }

  if (today?.open != null && minutes < today.open) {
    return { state: 'closed', label: 'Closed', detail: `opens ${formatClock(today.open)}` }
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const next = week[(day + offset) % 7]
    if (!next || next.closed) continue
    if (next.allDay) {
      return { state: 'closed', label: 'Closed', detail: `opens ${DAY_SHORT[next.day]}` }
    }
    if (next.open != null) {
      const when = offset === 1 ? formatClock(next.open) : `${DAY_SHORT[next.day]} ${formatClock(next.open)}`
      return { state: 'closed', label: 'Closed', detail: `opens ${when}` }
    }
  }

  return today ? { state: 'closed', label: 'Closed', detail: null } : unknown
}

/** Index (0 = Sunday) of today at the arcade. */
export function getLocalDay(location, now = new Date()) {
  return localClock(getTimeZone(location), now).day
}

export { DAY_NAMES }
