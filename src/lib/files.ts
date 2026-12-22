/**
 * Prototype only: files picked in this browser tab, kept in memory so they can be previewed after "upload".
 * In production the file is stored by the backend and `GET /documents/:id/file` returns a short-lived link.
 */
const files = new Map<string, string>()
export const keepFile = (fileId: string, url: string) => { files.set(fileId, url) }
export const fileUrl = (fileId?: string) => (fileId ? files.get(fileId) : undefined)

export const MAX_FILE_MB = 10
export const isImage = (fileName = '') => /\.(jpe?g|png)$/i.test(fileName)
/** Returns the reason why a file can't be uploaded, or '' when it is fine. */
export const checkFile = (f: File) =>
  !/\.(pdf|jpe?g|png)$/i.test(f.name) ? 'This format is not supported. Choose a PDF, JPG or PNG file.'
    : f.size > MAX_FILE_MB * 1024 * 1024 ? `The file is larger than ${MAX_FILE_MB} MB.` : ''
