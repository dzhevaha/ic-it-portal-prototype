/**
 * Domain model of the IC-IT portal.
 * These types describe what the backend API is expected to return (see docs/API.md).
 */

export type ID = string
export type ISODate = string // YYYY-MM-DD
export type ISODateTime = string

/** Sections of the HR admin area that a role can open. */
export type Section = 'employees' | 'vacation' | 'news' | 'assets'
/** Created in Settings → Roles & access. */
export interface PortalRole {
  id: ID
  name: string
  sections: Section[]
  /** Built-in Administrator: all sections and Settings, can't be deleted. */
  system?: boolean
}
export type OfficeType = 'Internal' | 'External'
export type Employment = 'Full-time' | 'Part-time' | 'Project-based'

export interface Employee {
  id: ID
  firstName: string
  lastName: string
  position: string
  departmentId: ID
  officeType: OfficeType
  /** Country drives public holidays only (offices are not modelled in iteration 1). */
  country: 'Germany' | 'Czechia' | 'Ukraine'
  city: string
  employment: Employment
  status: 'active' | 'archived'
  email: string
  phone: string
  extension?: string
  birthday: ISODate
  workFrom: ISODate
  contractUntil?: ISODate
  managerId?: ID
  address: string
  // Identity & payroll
  passport?: string
  intlPassport?: string
  intlPassportExpiry?: ISODate
  /** Country that issued the international passport. */
  intlPassportCountry?: string
  residencePermit?: string
  taxId?: string
  taxClass?: string
  insuranceCompany?: string
  insuranceNumber?: string
  iban?: string
  bic?: string
  emergencyName?: string
  emergencyPhone?: string
  /** Portal role; empty = only My space. */
  roleId?: ID
  archivedAt?: ISODate
  archiveReason?: string
}

export type DocumentType =
  | 'Passport' | 'International passport' | 'Residence permit' | 'Employment contract' | 'Non-disclosure agreement'
  | 'Diploma' | 'Photograph' | 'Taxpayer ID' | 'Insurance card' | 'Other'

export type DocumentStatus = 'missing' | 'review' | 'approved' | 'rejected'

export interface EmployeeDocument {
  id: ID
  employeeId: ID
  type: DocumentType
  /** Display name; equals type for required documents. */
  name: string
  fileName?: string
  /** Reference to the stored file. */
  fileId?: ID
  sizeKb?: number
  uploadedAt?: ISODateTime
  uploadedBy?: 'employee' | 'hr'
  status: DocumentStatus
  validUntil?: ISODate
  /** HR comment for rejected documents / requests. */
  comment?: string
  dueDate?: ISODate
  category: 'required' | 'other'
}

export type LeaveType = 'Paid vacation' | 'Sick leave' | 'Unpaid leave'
export type LeaveStatus = 'pending' | 'approved' | 'declined' | 'cancelled'

export interface LeaveRequest {
  id: ID
  employeeId: ID
  type: LeaveType
  from: ISODate
  to: ISODate
  /** Working days, calculated by backend with the holiday calendar. */
  days: number
  halfDay?: boolean
  status: LeaveStatus
  note?: string
  decisionComment?: string
  decidedBy?: ID
  decidedAt?: ISODateTime
  createdAt: ISODateTime
  createdBy: ID
}

/** One field an employee asked to change; the approver approves or rejects each field. */
export interface ProfileChange {
  id: ID
  employeeId: ID
  field: keyof Employee
  label: string
  oldValue: string
  /** What people read, e.g. "Marketing". */
  newValue: string
  /** What is written to the employee record when it differs from newValue, e.g. the department id. */
  value?: string
  /** Employee's comment for the approver. */
  note?: string
  status: 'pending' | 'approved' | 'rejected'
  comment?: string
  createdAt: ISODateTime
}

export interface Comment { id: ID; authorId: ID; text: string; createdAt: ISODateTime }

export type PostType = 'Company news' | 'Event' | 'Announcement' | 'Social'
export type PostSource = 'Internal' | 'LinkedIn' | 'Facebook' | 'Instagram'

export interface Post {
  id: ID
  title: string
  body: string
  type: PostType
  source: PostSource
  status: 'Published' | 'Scheduled' | 'Draft' | 'Synced'
  publishAt: ISODateTime
  authorId?: ID
  photos: string[] // colour keys of placeholder photos
  likes: ID[]
  externalLikes?: number
  comments: Comment[]
  pinned?: boolean
  audience: 'Everyone' | OfficeType
}

export interface Notification {
  id: ID
  /** 'hr' = inbox of all HR users; otherwise an employee id. */
  to: 'hr' | ID
  text: string
  meta: string
  link: string
  read: boolean
  createdAt: ISODateTime
  fromId?: ID
}

export interface HistoryEvent { id: ID; employeeId: ID; text: string; by: string; at: ISODateTime; kind: 'job' | 'personal' | 'document' | 'reminder' | 'leave' }

export interface Department { id: ID; name: string; headId?: ID }

export interface DocumentRule { item: string; kind: 'Document' | 'Field'; required: boolean; expiryCheck: boolean }

export type AssetType = 'Laptop' | 'PC' | 'Mouse' | 'Keyboard' | 'Monitor' | 'Server' | 'Mobile Phone' | 'Backup Station' | 'Portable Power Station'

/** One piece of company equipment (IT Assets). */
export interface Asset {
  id: ID
  type: AssetType
  model: string
  /** Free text, e.g. "1 249 €" — entered as on the invoice. */
  price: string
  purchaseDate: ISODate
  /** Employee who has it; empty = in stock. */
  assignedTo?: ID
}

export interface Integration { id: ID; name: string; icon: string; description: string; connected: boolean; actionLabel: string }

export interface Toast { id: ID; text: string; undo?: () => void }
