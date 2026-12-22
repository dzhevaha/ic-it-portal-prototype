/** Sidebar + topbar on desktop, header + bottom tab bar on mobile. */
import { PixelDrift } from './PixelDrift'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import { setAdminUser, useCounters, useIsMobile, useSession } from '../../lib/session'
import { APPROVER_ID, CURRENT_HR_ID } from '../../data/seed'
import { canOpen, completeness, fullName, initials } from '../../lib/selectors'
import { ago } from '../../lib/date'
import { Avatar, Count, Empty, Icon, IconButton } from '../ui/basics'
import { Menu, Popover, Segment } from '../ui/navigation'
import { Dialog, Toasts } from '../ui/overlays'
import { Logo, LogoMark } from './Logo'
import { NewLeaveDialog } from '../../features/shared/dialogs'
import { useTheme } from '../../lib/theme'
import type { Section } from '../../types'

interface NavDef { to: string; label: string; icon: string; count?: number; end?: boolean }

function useNav(): { main: NavDef[]; tabs: NavDef[] } {
  const { mode, role } = useSession()
  const c = useCounters()
  const { state } = usePortal()
  if (mode === 'admin') {
    const main = [
      { to: '/admin', label: 'Dashboard', icon: 'home', end: true },
      { to: '/admin/inbox', label: 'Inbox', icon: 'inbox', count: c.approvals },
      { to: '/admin/employees', label: 'Employees', icon: 'group' },
      { to: '/admin/vacation', label: 'Vacation', icon: 'flight', count: c.pendingLeave },
      { to: '/admin/news', label: 'News & posts', icon: 'article' },
      { to: '/admin/assets', label: 'IT Assets', icon: 'devices' },
    ].filter(n => canOpen(role, n.to))
    const tab = (to: string, label?: string) => main.filter(n => n.to === to).map(n => ({ ...n, label: label ?? n.label }))
    // Five places at most: a role without Employees or Vacation gets its other sections here instead.
    const tabs = [...tab('/admin'), ...tab('/admin/employees', 'People'), ...tab('/admin/inbox'), ...tab('/admin/vacation'), ...tab('/admin/news', 'News'), ...tab('/admin/assets', 'Assets')].slice(0, 4)
    return { main, tabs: [...tabs, { to: '/admin/me', label: 'Me', icon: 'person' }] }
  }
  const me = state.employees.find(e => e.id === 'e1')!
  const missing = completeness(me, state.documents, state.documentRules[me.officeType]).missing
  const main = [
    { to: '/me', label: 'Dashboard', icon: 'home', end: true },
    { to: '/me/news', label: 'News', icon: 'article' },
    { to: '/me/vacation', label: 'Vacation', icon: 'flight' },
    { to: '/me/profile', label: 'My profile', icon: 'person', count: missing },
    { to: '/me/documents', label: 'My documents', icon: 'description' },
  ]
  return { main, tabs: [main[0], main[1], main[2], { to: '/me/profile', label: 'Me', icon: 'person' }] }
}

/** Prototype only: switch between the employee and HR views (in production shown only to HR/admin users). */
export function ModeSwitch() {
  const { mode } = useSession()
  const nav = useNavigate()
  return <Segment block items={[{ value: 'me', label: 'My space' }, { value: 'admin', label: 'HR admin' }]} value={mode} onChange={v => nav(v === 'admin' ? '/admin' : '/me')} />
}

function UserCard() {
  const { mode, user, canApprove, role } = useSession()
  const { state } = usePortal()
  const nav = useNavigate()
  const pct = mode === 'me' ? completeness(user, state.documents, state.documentRules[user.officeType]).percent : undefined
  return (
    <Popover direction="up" width={220} trigger={(_, toggle) => (
      <button className="user-card" onClick={toggle}>
        <Avatar text={initials(user)} progress={pct} />
        <span className="grow col" style={{ gap: 0 }}>
          <span className="t-small-m truncate">{fullName(user)}</span>
          <span className={`t-caption truncate ${mode === 'me' ? 'c-accent' : 'c-secondary'}`}>{mode === 'me' ? `Profile · ${pct}%` : `${canApprove ? 'Approver · ' : ''}${role?.name ?? 'No role'}`}</span>
        </span>
        <Icon name="expand_less" />
      </button>
    )}>
      {close => <Menu title={user.email} onClose={close} items={mode === 'admin'
        ? [{ label: 'My profile', icon: 'person', onClick: () => nav('/me/profile') }, { label: 'Switch to My space', icon: 'home', onClick: () => nav('/me') }, { label: 'Notification settings', icon: 'notifications', onClick: () => nav('/admin/me/settings') }, '-', canApprove ? { label: 'Demo: sign in as Nataliia (HR)', icon: 'swap_horiz', onClick: () => setAdminUser(CURRENT_HR_ID) } : { label: 'Demo: sign in as Illya (approver)', icon: 'swap_horiz', onClick: () => setAdminUser(APPROVER_ID) }, '-', { label: 'Sign out', icon: 'logout', danger: true, onClick: () => alert('Signed out (demo)') }]
        : [{ label: 'My profile', icon: 'person', onClick: () => nav('/me/profile') }, { label: 'Settings', icon: 'tune', onClick: () => nav('/me/settings') }, '-', { label: 'Sign out', icon: 'logout', danger: true, onClick: () => alert('Signed out (demo)') }]} />}
    </Popover>
  )
}

function Sidebar() {
  const { main } = useNav()
  const { mode, base, role } = useSession()
  return (
    <aside className="sidebar">
      <Link to={base} className="sidebar-logo"><Logo /></Link>
      <ModeSwitch />
      <div className="nav-label t-label c-tertiary">Menu</div>
      <nav className="col" style={{ gap: 2 }}>
        {main.map(n => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Icon name={n.icon} />{n.label}{n.count ? <Count n={n.count} /> : null}</NavLink>)}
      </nav>
      <div className="sidebar-spacer"><div className="pixel-clip"><PixelDrift /></div></div>
      {(mode === 'me' || role?.system) && <NavLink to={mode === 'admin' ? '/admin/settings' : '/me/settings'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Icon name="tune" />Settings</NavLink>}
      <UserCard />
    </aside>
  )
}

/** Global search across people (section Employees only), documents and posts. */
export function useSearch(q: string) {
  const { state } = usePortal()
  const { mode, userId, role, sees } = useSession()
  const people = mode === 'admin' && sees.employees, drafts = mode === 'admin' && canOpen(role, '/admin/news')
  return useMemo(() => {
    const s = q.trim().toLowerCase()
    if (s.length < 2) return null
    const found = people ? state.employees.filter(e => fullName(e).toLowerCase().includes(s) || e.position.toLowerCase().includes(s)).slice(0, 5) : []
    const docs = state.documents.filter(d => (people || d.employeeId === userId) && d.status !== 'missing' &&
      (d.name.toLowerCase().includes(s) || fullName(state.employees.find(e => e.id === d.employeeId)).toLowerCase().includes(s))).slice(0, 4)
    const posts = state.posts.filter(p => (drafts || ['Published', 'Synced'].includes(p.status)) && (p.title + ' ' + p.body).toLowerCase().includes(s)).slice(0, 4)
    return { people: found, docs, posts }
  }, [q, state, people, drafts, userId])
}

export function SearchResults({ q, onPick }: { q: string; onPick: () => void }) {
  const r = useSearch(q)
  const { state } = usePortal()
  const { mode } = useSession()
  const nav = useNavigate()
  if (!r) return <div className="t-small c-tertiary" style={{ padding: 12 }}>Type at least 2 letters</div>
  const go = (to: string) => { onPick(); nav(to) }
  const total = r.people.length + r.docs.length + r.posts.length
  if (!total) return <div className="t-small c-tertiary" style={{ padding: 12 }}>Nothing found for “{q}”</div>
  const Row = ({ icon, title, sub, to }: { icon: ReactNode; title: string; sub: string; to: string }) => (
    <button className="menu-item" onClick={() => go(to)}>{icon}<span className="grow col" style={{ gap: 0 }}><span className="t-small-m">{title}</span><span className="t-caption c-secondary">{sub}</span></span></button>
  )
  return (
    <div className="col" style={{ gap: 2 }}>
      {r.people.length > 0 && <div className="menu-title t-label c-tertiary">People</div>}
      {r.people.map(e => <Row key={e.id} icon={<Avatar text={initials(e)} />} title={fullName(e)} sub={`${e.position}${e.status === 'archived' ? ' · Archived' : ''}`} to={`/admin/employees/${e.id}`} />)}
      {r.docs.length > 0 && <div className="menu-title t-label c-tertiary">Documents</div>}
      {r.docs.map(d => { const e = state.employees.find(x => x.id === d.employeeId)!; return <Row key={d.id} icon={<Icon name="description" />} title={mode === 'admin' ? `${fullName(e)} · ${d.name}` : d.name} sub={d.status === 'review' ? 'To review' : d.fileName ?? ''} to={mode === 'admin' ? `/admin/employees/${e.id}/documents` : '/me/documents'} /> })}
      {r.posts.length > 0 && <div className="menu-title t-label c-tertiary">Posts</div>}
      {r.posts.map(p => <Row key={p.id} icon={<Icon name="article" />} title={p.title} sub={`${p.type} · ${p.publishAt.slice(0, 10)}`} to={mode === 'admin' ? '/admin/news' : `/me/news/${p.id}`} />)}
    </div>
  )
}

function GlobalSearch() {
  const [q, setQ] = useState('')
  const { mode } = useSession()
  return (
    <div className="global-search">
      <Popover width={400} trigger={(open, toggle) => (
        <div className="search-box">
          <Icon name="search" />
          <input className="control" value={q} placeholder={mode === 'admin' ? 'Search people, posts, documents…' : 'Search posts and documents…'}
            onChange={e => { setQ(e.target.value); if (!open) toggle() }} onFocus={() => { if (!open) toggle() }} />
          <span className="kbd">⌘K</span>
        </div>
      )}>
        {close => <SearchResults q={q} onPick={() => { close(); setQ('') }} />}
      </Popover>
    </div>
  )
}

export function NotificationList({ limit, compact, onPick }: { limit?: number; compact?: boolean; onPick?: () => void }) {
  const { state, actions } = usePortal()
  const { inbox } = useSession()
  const nav = useNavigate()
  const list = state.notifications.filter(n => n.to === inbox).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)
  return (
    <div className="col" style={{ gap: 0 }}>
      {list.map(n => {
        const from = state.employees.find(e => e.id === n.fromId)
        return (
          <button key={n.id} className="list-row clickable" style={{ border: 0, borderTop: '1px solid var(--color-border-default)', background: n.read ? 'transparent' : 'var(--color-bg-brand-subtle)', textAlign: 'left', width: '100%', padding: compact ? '10px 14px' : undefined }}
            onClick={() => { actions.markRead(n.id); onPick?.(); nav(n.link) }}>
            <Avatar text={from ? initials(from) : 'IC'} />
            <span className="grow col" style={{ gap: 2 }}><span className="t-small-m">{n.text}</span><span className="t-caption c-secondary">{ago(n.createdAt)} · {n.meta}</span></span>
            {!n.read && <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--color-bg-brand)' }} />}
          </button>
        )
      })}
      {!list.length && <div className="t-small c-tertiary" style={{ padding: 16 }}>No notifications</div>}
    </div>
  )
}

/** Desktop light/dark switch in the header (mobile: Settings → Appearance). */
function ThemeToggle() {
  const { dark, toggle } = useTheme()
  return <IconButton icon={dark ? 'light_mode' : 'dark_mode'} label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggle} />
}

function Bell() {
  const { state, actions } = usePortal()
  const { inbox, base } = useSession()
  const nav = useNavigate()
  const unread = state.notifications.filter(n => n.to === inbox && !n.read).length
  return (
    <Popover align="right" width={400} trigger={(_, toggle) => (
      <span className="bell"><IconButton icon="notifications" label="Notifications" onClick={toggle} />{unread > 0 && <span className="dot" />}</span>
    )}>
      {close => (
        <div className="col" style={{ gap: 0, margin: -6 }}>
          <div className="row between" style={{ padding: '12px 14px 8px' }}><b className="t-body-m">Notifications</b><button className="link-btn" onClick={() => actions.markAllRead(inbox)}>Mark all as read</button></div>
          <NotificationList limit={6} compact onPick={close} />
          <div className="row" style={{ justifyContent: 'center', padding: 10, borderTop: '1px solid var(--color-border-default)' }}>
            <button className="link-btn" onClick={() => { close(); nav(base === '/admin' ? '/admin/inbox' : '/me/notifications') }}>{base === '/admin' ? 'Open inbox' : 'All notifications'}</button>
          </div>
        </div>
      )}
    </Popover>
  )
}

function QuickAdd() {
  const nav = useNavigate()
  const { mode, role } = useSession()
  // Employee: no header button. Vacation is requested from the "My vacation" card and the Vacation page (mobile: the + button).
  if (mode === 'me' || !role) return null
  const can = (s: Section) => role.sections.includes(s)
  return (
    <Popover align="right" width={240} trigger={(_, toggle) => <button className="btn btn-primary" onClick={toggle}><Icon name="add" />New</button>}>
      {close => <Menu onClose={close} items={[
        ...(can('news') ? [{ label: 'New post', icon: 'campaign', onClick: () => nav('/admin/news?new=1') }] : []),
        ...(can('employees') ? [{ label: 'Add employee', icon: 'person_add', onClick: () => nav('/admin/employees/new') }] : []),
        ...(can('vacation') ? [{ label: 'Add absence', icon: 'flight', onClick: () => nav('/admin/vacation?add=1') }] : []),
        ...(can('employees') ? [{ label: 'Upload document', icon: 'upload', onClick: () => nav('/admin/employees?upload=1') },
          '-' as const, { label: 'Send reminder', icon: 'notifications', onClick: () => nav('/admin/employees?incomplete=1') }] : []),
      ]} />}
    </Popover>
  )
}

function Topbar() {
  return <header className="topbar"><GlobalSearch /><span className="grow" /><QuickAdd /><ThemeToggle /><Bell /></header>
}

const TITLES: [RegExp, string][] = [
  [/^\/admin\/?$/, 'Dashboard'], [/^\/admin\/inbox/, 'Inbox'], [/^\/admin\/employees\/new/, 'Add employee'], [/^\/admin\/employees\/archive/, 'Archive'],
  [/^\/admin\/employees\/.+/, 'Employee'], [/^\/admin\/employees/, 'People'], [/^\/admin\/vacation/, 'Vacation'], [/^\/admin\/news/, 'News & posts'],
  [/^\/admin\/assets/, 'IT Assets'], [/^\/admin\/settings/, 'Settings'], [/^\/admin\/me\/settings/, 'Settings'], [/^\/admin\/me/, 'Me'], [/notifications/, 'Notifications'], [/search/, 'Search'],
  [/^\/me\/?$/, 'Dashboard'], [/^\/me\/news\/.+/, 'Post'], [/^\/me\/news/, 'News'], [/^\/me\/vacation/, 'Vacation'], [/^\/me\/profile/, 'My profile'],
  [/^\/me\/documents/, 'Documents'], [/^\/me\/settings/, 'Settings'],
]

function MobileHeader() {
  const { pathname } = useLocation()
  const { state } = usePortal()
  const { inbox, base } = useSession()
  const nav = useNavigate()
  const title = TITLES.find(([r]) => r.test(pathname))?.[1] ?? ''
  const unread = state.notifications.some(n => n.to === inbox && !n.read)
  return (
    <header className="m-header">
      <LogoMark /><h1>{title}</h1>
      <IconButton icon="search" label="Search" plain onClick={() => nav(`${base}/search`)} />
      <span className="bell"><IconButton icon="notifications" label="Notifications" plain onClick={() => nav(`${base}/notifications`)} />{unread && <span className="dot" />}</span>
    </header>
  )
}

function TabBar() {
  const { tabs } = useNav()
  const { mode, userId } = useSession()
  const nav = useNavigate()
  const [sheet, setSheet] = useState(false)
  const [leave, setLeave] = useState(false)
  const items = tabs.map(t => (
    <NavLink key={t.to + t.label} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
      <Icon name={t.icon} />{t.label}{t.count ? <span className="dot" /> : null}
    </NavLink>
  ))
  return (
    <nav className="tabbar">
      {mode === 'me' ? <>{items.slice(0, 2)}<button className="fab" aria-label="Create" onClick={() => setSheet(true)}><Icon name="add" /></button>{items.slice(2)}</> : items}
      {sheet && <Dialog title="Create" onClose={() => setSheet(false)}>
        <div className="col" style={{ gap: 2 }}>
          <button className="menu-item" onClick={() => { setSheet(false); setLeave(true) }}><Icon name="flight" />Request vacation</button>
          <button className="menu-item" onClick={() => { setSheet(false); nav('/me/documents?upload=1') }}><Icon name="upload" />Upload document</button>
          <button className="menu-item" onClick={() => { setSheet(false); nav('/me/profile?hr=1') }}><Icon name="edit" />Request a change to HR data</button>
        </div>
      </Dialog>}
      {leave && <NewLeaveDialog employeeId={userId} onClose={() => setLeave(false)} />}
    </nav>
  )
}

export function AppShell() {
  const mobile = useIsMobile()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  return (
    <div className="shell">
      {!mobile && <Sidebar />}
      <div className="main">
        {mobile ? <MobileHeader /> : <Topbar />}
        <Outlet />
      </div>
      {mobile && <TabBar />}
      <Toasts />
    </div>
  )
}

/** Route guard: the pages inside open only when the role has this section ("settings" = Administrator). It does not read the URL. */
export function RequireSection({ section }: { section: Section | 'settings' }) {
  const { role } = useSession()
  const allowed = section === 'settings' ? !!role?.system : !!role?.sections.includes(section)
  return allowed ? <Outlet /> : <div className="page"><section className="card"><Empty icon="lock" title="No access to this section" text="Your role does not include it. Ask an administrator." /></section></div>
}
