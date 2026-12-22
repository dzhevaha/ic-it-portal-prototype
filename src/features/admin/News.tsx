/** HR: news & posts management — list with filters, editor drawer (?new=1 / ?edit=id), pin, delete. */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePortal } from '../../store/PortalStore'
import type { Post, PostType } from '../../types'
import { ago, dmy } from '../../lib/date'
import { Badge, Button, Empty, Icon, Photo } from '../../components/ui/basics'
import { SearchInput, SelectField, TextArea, TextField, Toggle } from '../../components/ui/forms'
import { FilterChip, MoreMenu, Segment } from '../../components/ui/navigation'
import { Drawer } from '../../components/ui/overlays'
import { ConfirmDialog } from '../shared/dialogs'
import { PageHeader } from '../shared/parts'

const TYPES: PostType[] = ['Company news', 'Event', 'Announcement', 'Social']
type Status = 'all' | Post['status']

export function AdminNews() {
  const { state, actions } = usePortal()
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<Status>('all')
  const [q, setQ] = useState('')
  const [types, setTypes] = useState<string[]>([])
  const [del, setDel] = useState<Post | null>(null)
  const editId = params.get('edit'); const isNew = params.get('new') === '1'
  const editing = isNew ? null : state.posts.find(p => p.id === editId)
  const close = () => setParams({})
  const list = state.posts.filter(p => (status === 'all' || p.status === status) && (!types.length || types.includes(p.type)) && (!q || (p.title + p.body).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.publishAt.localeCompare(a.publishAt))
  const n = (s: Post['status']) => state.posts.filter(p => p.status === s).length
  return (
    <div className="page">
      <PageHeader title="News & posts" subtitle="Posts appear in everyone’s dashboard feed. Social posts sync from LinkedIn and Facebook."
        actions={<Button variant="primary" icon="add" onClick={() => setParams({ new: '1' })}>New post</Button>} />
      <div className="row wrap between">
        <div className="row wrap">
          <div style={{ width: 260 }}><SearchInput value={q} onChange={setQ} placeholder="Search posts" /></div>
          <FilterChip label="Type" multi options={TYPES.map(t => ({ value: t, label: t, n: state.posts.filter(p => p.type === t).length }))} value={types} onChange={setTypes} />
        </div>
        <div style={{ maxWidth: '100%', overflowX: 'auto' }}><Segment items={[{ value: 'all', label: 'All' }, { value: 'Published', label: 'Published', n: n('Published') }, { value: 'Scheduled', label: 'Scheduled', n: n('Scheduled') }, { value: 'Draft', label: 'Drafts', n: n('Draft') }, { value: 'Synced', label: 'Synced', n: n('Synced') }]} value={status} onChange={setStatus} /></div>
      </div>
      <section className="card">
        {list.map(p => {
          const external = p.source !== 'Internal'
          return (
            <div key={p.id} className="list-row clickable wraps" onClick={() => !external && setParams({ edit: p.id })}>
              <div style={{ width: 72, flex: 'none' }}><Photo color={p.photos[0] ?? 'grey'} height={52} /></div>
              <div className="grow col" style={{ gap: 2, minWidth: 0 }}>
                <span className="row" style={{ gap: 6 }}>{p.pinned && <Icon name="push_pin" size={16} color="var(--color-icon-accent)" />}<b className="t-small-m truncate">{p.title}</b></span>
                <span className="t-caption c-secondary truncate">{p.body}</span>
                <span className="t-caption c-tertiary">{external ? `${p.source} · synced ${ago(p.publishAt)} · ${p.externalLikes} likes` : `${p.type} · ${p.status === 'Scheduled' ? `goes live ${dmy(p.publishAt.slice(0, 10))} ${p.publishAt.slice(11, 16)}` : dmy(p.publishAt.slice(0, 10))} · ${p.likes.length} likes · ${p.comments.length} comments · ${p.audience}`}</span>
              </div>
              <span className="row-below post"><Badge tone={{ Published: 'success', Scheduled: 'warning', Draft: 'neutral', Synced: 'brand' }[p.status]} dot>{p.status}</Badge></span>
              <span onClick={ev => ev.stopPropagation()}><MoreMenu items={external
                ? [{ label: `Open on ${p.source}`, icon: 'open_in_new', onClick: () => window.open('https://www.linkedin.com', '_blank') }, { label: p.pinned ? 'Unpin' : 'Pin to top', icon: 'push_pin', onClick: () => actions.togglePin(p.id) }, '-', { label: 'Hide from feed', icon: 'visibility_off', danger: true, onClick: () => setDel(p) }]
                : [{ label: 'Edit', icon: 'edit', onClick: () => setParams({ edit: p.id }) }, { label: p.pinned ? 'Unpin' : 'Pin to top', icon: 'push_pin', onClick: () => actions.togglePin(p.id) },
                  ...(p.status === 'Draft' || p.status === 'Scheduled' ? [{ label: 'Publish now', icon: 'send', onClick: () => actions.savePost({ ...p, status: 'Published', publishAt: new Date().toISOString().slice(0, 19) }) }] : []),
                  '-', { label: 'Delete', icon: 'delete', danger: true, onClick: () => setDel(p) }]} /></span>
            </div>
          )
        })}
        {!list.length && <Empty icon="article" title="No posts" text="Change the filters or create a new post." />}
      </section>
      {(isNew || editing) && <PostEditor post={editing ?? undefined} onClose={close} />}
      {del && <ConfirmDialog title={del.source === 'Internal' ? `Delete “${del.title}”?` : 'Hide this post from the feed?'} text={del.source === 'Internal' ? 'The post, its likes and comments are removed for everyone.' : `It stays on ${del.source}.`} confirm={del.source === 'Internal' ? 'Delete' : 'Hide'} danger icon="delete" onClose={() => setDel(null)} onConfirm={() => actions.deletePost(del.id)} />}
    </div>
  )
}

function PostEditor({ post, onClose }: { post?: Post; onClose: () => void }) {
  const { actions } = usePortal()
  const [title, setTitle] = useState(post?.title ?? '')
  const [body, setBody] = useState(post?.body ?? '')
  const [type, setType] = useState<PostType>(post?.type ?? 'Company news')
  const [audience, setAudience] = useState<Post['audience']>(post?.audience ?? 'Everyone')
  const [photos, setPhotos] = useState<string[]>(post?.photos ?? [])
  const [pinned, setPinned] = useState(!!post?.pinned)
  const [when, setWhen] = useState<'now' | 'later'>(post?.status === 'Scheduled' ? 'later' : 'now')
  const [at, setAt] = useState(post?.status === 'Scheduled' ? post.publishAt.slice(0, 16) : '2026-12-01T09:00')
  const [touched, setTouched] = useState(false)
  useEffect(() => setTouched(false), [post?.id])
  const save = (status: Post['status']) => {
    setTouched(true); if (!title.trim()) return
    actions.savePost({ id: post?.id, title, body, type, audience, photos, pinned, source: 'Internal', authorId: 'e8', status, publishAt: status === 'Scheduled' ? `${at}:00` : post?.publishAt && status === 'Draft' ? post.publishAt : new Date().toISOString().slice(0, 19) })
    onClose()
  }
  return (
    <Drawer title={post ? 'Edit post' : 'New post'} onClose={onClose} footer={<>
      <Button onClick={() => save('Draft')}>Save draft</Button>
      <Button variant="primary" icon={when === 'now' ? 'send' : 'schedule'} onClick={() => save(when === 'now' ? 'Published' : 'Scheduled')}>{when === 'now' ? (post?.status === 'Published' ? 'Update' : 'Publish') : 'Schedule'}</Button></>}>
      <TextField label="Title *" value={title} onChange={ev => setTitle(ev.target.value)} state={touched && !title.trim() ? 'error' : 'default'} help={touched && !title.trim() ? 'Add a title' : undefined} autoFocus={!post} />
      <TextArea label="Text" rows={6} value={body} onChange={ev => setBody(ev.target.value)} placeholder="What’s new?" />
      <div className="form-grid two">
        <SelectField label="Type" value={type} onChange={ev => setType(ev.target.value as PostType)} options={TYPES.filter(t => t !== 'Social')} />
        <SelectField label="Audience" value={audience} onChange={ev => setAudience(ev.target.value as Post['audience'])} options={['Everyone', 'Internal', 'External']} />
      </div>
      <div className="col"><span className="field-label">Photos · {photos.length}</span>
        <div className="row wrap" style={{ gap: 8 }}>
          {photos.map((c, i) => <div key={i} style={{ width: 88, position: 'relative' }}><Photo color={c} height={66} /><button className="icon-btn" aria-label="Remove photo" style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, zIndex: 3 }} onClick={() => setPhotos(p => p.filter((_, j) => j !== i))}><Icon name="close" size={16} /></button></div>)}
          <button className="drop-zone" style={{ width: 88, height: 66, padding: 0 }} onClick={() => setPhotos(p => [...p, ['blue', 'orange', 'grey'][p.length % 3]])}><Icon name="add_photo_alternate" color="var(--color-icon-brand)" /></button>
        </div>
      </div>
      <div className="col"><span className="field-label">Publish</span>
        <Segment block items={[{ value: 'now', label: 'Now' }, { value: 'later', label: 'Schedule' }]} value={when} onChange={setWhen} />
        {when === 'later' && <TextField label="Date and time" type="datetime-local" value={at} onChange={ev => setAt(ev.target.value)} />}
      </div>
      <Toggle label="Pin to the top of the feed" checked={pinned} onChange={ev => setPinned(ev.target.checked)} />
    </Drawer>
  )
}
