import { useEffect, useState } from 'react'
import { Close } from '@carbon/icons-react'
import { createPost } from '../utils/forumApi'

const ISSUE_TYPES = [
  'Broken Parts',
  'Offline',
  'Screen Issues',
  'Sound Problems',
  'Card Reader Issues',
  'Button Problems',
  'Arcade Closed',
  'Other',
]

/** Report a problem with the cabinets at an arcade. No account needed. */
function ReportDialog({ location, onClose }) {
  const [issues, setIssues] = useState([])
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggle = (issue) =>
    setIssues((current) => (current.includes(issue) ? current.filter((item) => item !== issue) : [...current, issue]))

  const submit = async () => {
    if (!issues.length) return
    setSubmitting(true)
    try {
      // Reports are posted to the arcade's feed and can be sent anonymously.
      await createPost({
        type: 'report',
        issues: [...issues],
        description: description.trim(),
        storeId: location.storeid,
        storeName: location.name,
        address: location.address,
        city: location.city,
        state: location.state,
      })
      setSent(true)
      window.dispatchEvent(new Event('forum-refresh'))
      setTimeout(onClose, 1500)
    } catch (error) {
      console.error('Error submitting report:', error)
      alert(`Couldn't send your report. ${error.message || 'Try again in a moment.'}`)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center sm:p-4 bg-black/50"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        className="rise-in bg-raised border border-line shadow-float w-full sm:max-w-md max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 p-5 pb-0">
          <div>
            <h2 id="report-title" className="text-xl font-medium text-ink">
              Report a cabinet issue
            </h2>
            <p className="mt-1 text-sm text-muted">{location.name}</p>
          </div>
          <button type="button" onClick={onClose} className="icon-btn -mt-1 -mr-2" aria-label="Close">
            <Close size={20} />
          </button>
        </div>

        {sent ? (
          <div className="p-5" role="status">
            <p className="text-lg text-ink">Report sent</p>
            <p className="mt-1 text-sm text-muted">It's now in this arcade's feed for other players to see.</p>
          </div>
        ) : (
          <div className="p-5 flex flex-col gap-5">
            <fieldset>
              <legend className="text-sm font-medium text-ink mb-2">What's wrong? Pick all that apply.</legend>
              <div className="flex flex-wrap gap-2">
                {ISSUE_TYPES.map((issue) => (
                  <button
                    key={issue}
                    type="button"
                    className="chip"
                    aria-pressed={issues.includes(issue)}
                    onClick={() => toggle(issue)}
                  >
                    {issue}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-ink">Details, if it helps</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Which cabinet, which side, what happens"
                rows={3}
                className="w-full px-3 py-2 bg-surface border border-line-strong text-ink placeholder:text-faint focus:outline-none focus:border-brand-text"
              />
            </label>

            <div className="flex gap-2">
              <button type="button" className="btn flex-1" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary flex-1" onClick={submit} disabled={!issues.length || submitting}>
                {submitting ? 'Sending…' : 'Send report'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ReportDialog
