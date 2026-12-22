/** Document preview: inside the upload dialog (before sending) and for every stored document. */
import type { EmployeeDocument } from '../../types'
import { usePortal } from '../../store/PortalStore'
import { fullName } from '../../lib/selectors'
import { dmy } from '../../lib/date'
import { fileUrl, isImage } from '../../lib/files'
import { Button, Icon } from '../../components/ui/basics'
import { Dialog } from '../../components/ui/overlays'

/** Shows an image or a PDF from a URL. Phones without a built-in PDF viewer get a link instead. */
export function FilePreview({ url, fileName, compact }: { url: string; fileName: string; compact?: boolean }) {
  return (
    <div className={`file-preview ${compact ? 'compact' : ''}`}>
      {isImage(fileName) ? <img src={url} alt={`Preview of ${fileName}`} />
        : navigator.pdfViewerEnabled ? <iframe src={`${url}#toolbar=0&navpanes=0`} title={`Preview of ${fileName}`} />
        : <div className="col" style={{ alignItems: 'center', gap: 10, padding: 24 }}><Icon name="picture_as_pdf" size={40} /><span className="t-small c-secondary">This browser can’t show PDF files here.</span><a className="btn btn-secondary btn-s" href={url} target="_blank" rel="noreferrer"><Icon name="open_in_new" />Open file</a></div>}
    </div>
  )
}

/** Stand-in for the demo documents, which have no real file. */
function DemoPage({ doc, owner }: { doc: EmployeeDocument; owner: string }) {
  if (doc.type === 'Photograph') return <div className="file-preview"><div className="doc-photo"><Icon name="person" size={120} /></div></div>
  return (
    <div className="file-preview">
      <div className="doc-page">
        <span className="t-label">Sample document</span><b className="t-h2">{doc.name}</b><span className="t-small">{owner}</span>
        {[92, 100, 84, 0, 96, 100, 90, 62, 0, 88, 40].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}
      </div>
    </div>
  )
}

export function PreviewDialog({ doc, onClose, onApprove, onReject }: { doc: EmployeeDocument; onClose: () => void; onApprove?: () => void; onReject?: () => void }) {
  const { state } = usePortal()
  const owner = fullName(state.employees.find(e => e.id === doc.employeeId))
  const url = fileUrl(doc.fileId)
  const review = doc.status === 'review' && !!onApprove
  const download = () => {
    if (!url) { alert(`Downloading ${doc.fileName} (demo)`); return }
    const a = document.createElement('a'); a.href = url; a.download = doc.fileName ?? 'document'; a.click()
  }
  return (
    <Dialog title={doc.name} subtitle={[owner, doc.fileName, doc.sizeKb ? `${doc.sizeKb} KB` : '', doc.uploadedAt ? `uploaded ${dmy(doc.uploadedAt)}` : ''].filter(Boolean).join(' · ')} onClose={onClose} width={720}
      footer={<><Button icon="download" onClick={download}>Download</Button>{review && <><span className="grow hide-mobile" />{onReject && <Button variant="danger" icon="close" onClick={() => { onClose(); onReject() }}>Reject</Button>}<Button variant="primary" icon="check" onClick={() => { onClose(); onApprove!() }}>Approve</Button></>}</>}>
      {url ? <FilePreview url={url} fileName={doc.fileName ?? ''} /> : <DemoPage doc={doc} owner={owner} />}
    </Dialog>
  )
}
