import { Logout } from '@carbon/icons-react'
import { loginWithDiscord, logout } from '../utils/authApi'
import { useSession } from '../lib/session'
import discordIcon from '../assets/discord.svg'

export function DiscordSignIn({ label = 'Sign in', compact = false, className = '' }) {
  return (
    <button
      type="button"
      onClick={loginWithDiscord}
      className={`btn btn-sm border-[#5865F2] bg-[#5865F2] text-white hover:bg-[#4752C4] ${className}`}
    >
      <img src={discordIcon} alt="" className={`w-4 h-4 ${compact ? 'hidden sm:block' : ''}`} />
      {label}
    </button>
  )
}

function AuthButton() {
  const { user, userLoaded } = useSession()

  if (!userLoaded) {
    return <span className="w-[5.25rem] h-8" aria-hidden="true" />
  }

  if (!user) {
    return <DiscordSignIn compact />
  }

  return (
    <div className="flex items-center gap-1">
      {user.avatar ? (
        <img src={user.avatar} alt="" className="w-8 h-8 rounded-full" />
      ) : (
        <span className="w-8 h-8 rounded-full bg-sunken flex items-center justify-center text-sm font-medium text-muted">
          {user.username?.charAt(0).toUpperCase() || '?'}
        </span>
      )}
      <span className="hidden lg:block text-sm text-muted max-w-32 truncate px-1">{user.username}</span>
      <button type="button" onClick={logout} className="icon-btn" aria-label="Sign out" title="Sign out">
        <Logout size={18} />
      </button>
    </div>
  )
}

export default AuthButton
