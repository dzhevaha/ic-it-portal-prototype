/** Pages used in both modes: notifications, search (mobile), and the admin "Me" tab on mobile. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import { useSession } from '../../lib/session'
import { fullName, initials } from '../../lib/selectors'
import { Avatar, Button, Icon } from '../../components/ui/basics'
import { SearchInput } from '../../components/ui/forms'
import { NotificationList, SearchResults } from '../../components/layout/AppShell'
import { PageHeader } from './parts'

export function NotificationsPage() {
  const { inbox } = useSession()
  const { state, actions } = usePortal()
  const unread = state.notifications.filter(n => n.to === inbox && !n.read).length
  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <PageHeader title="Notifications" subtitle={unread ? `${unread} unread` : 'All caught up'} actions={unread > 0 && <Button icon="done_all" onClick={() => actions.markAllRead(inbox)}>Mark all as read</Button>} />
      <section className="card"><NotificationList /></section>
    </div>
  )
}

export function SearchPage() {
  const [q, setQ] = useState('')
  const { mode } = useSession()
  return (
    <div className="page">
      <SearchInput value={q} onChange={setQ} placeholder={mode === 'admin' ? 'Search people, documents, posts' : 'Search documents and posts'} autoFocus />
      {q.trim().length > 1 ? <section className="card"><SearchResults q={q} onPick={() => setQ('')} /></section> : <p className="t-small c-tertiary" style={{ textAlign: 'center', padding: 24 }}>Type at least 2 letters</p>}
    </div>
  )
}

/** Mobile tab "Me" for HR users: own account + quick links that live in the sidebar on desktop. */
export function AdminMe() {
  const { user } = useSession()
  const nav = useNavigate()
  const links: [string, string, string][] = [['person', 'My profile', '/me/profile'], ['home', 'Switch to My space', '/me'], ['article', 'News & posts', '/admin/news'], ['archive', 'Archive', '/admin/employees/archive'], ['devices', 'IT Assets', '/admin/assets'], ['tune', 'Settings', '/admin/settings'], ['palette', 'Theme & notifications', '/admin/me/settings']]
  return (
    <div className="page">
      <section className="card row" style={{ padding: 16 }}><Avatar text={initials(user)} size={48} /><div className="col" style={{ gap: 2 }}><b className="t-h3">{fullName(user)}</b><span className="t-small c-secondary">HR · Admin · {user.email}</span></div></section>
      <section className="card">
        {links.map(([i, l, to]) => <button key={to + l} className="list-row clickable" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav(to)}><Icon name={i} color="var(--color-icon-brand)" /><span className="t-body grow">{l}</span><Icon name="chevron_right" /></button>)}
      </section>
      <Button variant="ghost" icon="logout" onClick={() => alert('Signed out (demo)')}>Sign out</Button>
    </div>
  )
}
