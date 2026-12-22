/**
 * Demo data. All people are fictional. Mirrors the data used in the Figma mockups (v2).
 * Replace with API calls (see docs/API.md) when the backend is ready.
 */
import type {
  Asset, Department, DocumentRule, Employee, EmployeeDocument, HistoryEvent, Integration, LeaveRequest,
  Notification, OfficeType, PortalRole, Post, ProfileChange,
} from '../types'

/** The mockups are drawn for Friday 27 November 2026; the demo keeps that date as "today". */
export const DEMO_TODAY = '2026-11-27'

export const CURRENT_EMPLOYEE_ID = 'e1' // Volodymyr — "My space"
export const CURRENT_HR_ID = 'e8' // Nataliia — "HR admin"
/** Iteration 1: every vacation / sick leave request and every profile change is approved by one person — Illya Tkachuk. */
export const APPROVER_ID = 'e12'

export const roles: PortalRole[] = [
  { id: 'admin', name: 'Administrator', sections: ['employees', 'vacation', 'news', 'assets'], system: true },
  { id: 'hr', name: 'HR', sections: ['employees', 'vacation', 'news', 'assets'] },
  { id: 'office', name: 'Office manager', sections: ['vacation', 'news'] },
  { id: 'news', name: 'News & posts', sections: ['news'] },
]

const emp = (e: Partial<Employee> & Pick<Employee, 'id' | 'firstName' | 'lastName' | 'position' | 'departmentId' | 'officeType' | 'country' | 'city'>): Employee => ({
  employment: 'Full-time', status: 'active', email: `${e.firstName[0].toLowerCase()}.${e.lastName.toLowerCase().replace(/[^a-z]/g, '')}@ic-it.eu`,
  phone: '+49 231 000 00 00', birthday: '1990-01-01', workFrom: '2022-01-01', address: `Hauptstraße ${e.id.slice(1)}, ${e.city}`,
  passport: 'XX 000000', intlPassport: 'FX 000000', intlPassportExpiry: '2030-01-01', intlPassportCountry: e.country, taxId: '00 000 000 000',
  insuranceCompany: 'Techniker Krankenkasse', insuranceNumber: '00000000A000', iban: 'DE00 0000 0000 0000 0000 00', bic: 'COBADEFFXXX',
  emergencyName: 'Contact person', emergencyPhone: '+49 000 000 000', taxClass: '1', residencePermit: 'RP 000000',
  ...e,
})

export const employees: Employee[] = [
  emp({ id: 'e1', firstName: 'Volodymyr', lastName: 'Dzhevaha', position: 'UI/UX Designer', departmentId: 'ds', officeType: 'Internal', country: 'Czechia', city: 'Pilsen',
    email: 'v.dzhevaha@ic-it.eu', phone: '+420 777 123 456', extension: '214', birthday: '1990-06-14', workFrom: '2021-03-01', managerId: 'e9',
    address: 'Americká 12, 301 00 Plzeň', passport: 'EK 123456', intlPassport: 'FX 987654', intlPassportExpiry: undefined, intlPassportCountry: 'Ukraine', residencePermit: undefined,
    taxId: '12 345 678 901', taxClass: '1', insuranceNumber: '65140690D512', iban: 'DE89 3704 0044 0532 0130 00', emergencyName: undefined, emergencyPhone: undefined }),
  emp({ id: 'e2', firstName: 'Kateryna', lastName: 'Bondar', position: 'QA Engineer', departmentId: 'dev', officeType: 'Internal', country: 'Czechia', city: 'Pilsen', employment: 'Part-time', managerId: 'e14', birthday: '1994-03-02', residencePermit: undefined }),
  emp({ id: 'e3', firstName: 'Tomáš', lastName: 'Novák', position: 'Backend Developer', departmentId: 'dev', officeType: 'Internal', country: 'Czechia', city: 'Pilsen', managerId: 'e14', email: 't.novak@ic-it.eu', emergencyName: undefined, emergencyPhone: undefined }),
  emp({ id: 'e4', firstName: 'Lukas', lastName: 'Hoffmann', position: 'IT Administrator', departmentId: 'infra', officeType: 'Internal', country: 'Germany', city: 'Dortmund', managerId: 'e13', intlPassportExpiry: '2027-01-24' }),
  emp({ id: 'e5', firstName: 'Petra', lastName: 'Svobodová', position: 'Accountant', departmentId: 'acc', officeType: 'Internal', country: 'Czechia', city: 'Pilsen', employment: 'Part-time', managerId: 'e8', email: 'p.svobodova@ic-it.eu', taxId: undefined, iban: undefined, emergencyName: undefined, emergencyPhone: undefined }),
  emp({ id: 'e6', firstName: 'Felix', lastName: 'Wagner', position: 'Sales Manager', departmentId: 'ds', officeType: 'Internal', country: 'Germany', city: 'Dortmund', managerId: 'e9', taxClass: undefined, insuranceNumber: undefined }),
  emp({ id: 'e7', firstName: 'Jan', lastName: 'Dvořák', position: 'Support Engineer', departmentId: 'sup', officeType: 'Internal', country: 'Czechia', city: 'Pilsen', managerId: 'e20', email: 'j.dvorak@ic-it.eu', intlPassportExpiry: undefined }),
  emp({ id: 'e8', firstName: 'Nataliia', lastName: 'Ukho', position: 'HR Manager', departmentId: 'acc', officeType: 'Internal', country: 'Germany', city: 'Dortmund', roleId: 'admin', birthday: '1988-12-23', workFrom: '2020-03-01', email: 'nataliia.ukho@ic-it.eu' }),
  emp({ id: 'e9', firstName: 'Anna', lastName: 'Weber', position: 'Head of Design & Sales', departmentId: 'ds', officeType: 'Internal', country: 'Germany', city: 'Dortmund', roleId: 'hr', workFrom: '2021-12-15', birthday: '1985-07-04' }),
  emp({ id: 'e10', firstName: 'Markus', lastName: 'Schneider', position: 'Account Manager', departmentId: 'ds', officeType: 'Internal', country: 'Germany', city: 'Dortmund', managerId: 'e9' }),
  emp({ id: 'e11', firstName: 'Jonas', lastName: 'Becker', position: 'Sales Manager', departmentId: 'ds', officeType: 'Internal', country: 'Germany', city: 'Dortmund', managerId: 'e9', roleId: 'office' }),
  emp({ id: 'e12', firstName: 'Illya', lastName: 'Tkachuk', position: 'Managing Director', departmentId: 'mgmt', officeType: 'Internal', country: 'Germany', city: 'Dortmund', roleId: 'admin', workFrom: '2019-01-01' }),
  emp({ id: 'e13', firstName: 'Stefan', lastName: 'Krüger', position: 'Head of Infrastructure', departmentId: 'infra', officeType: 'Internal', country: 'Germany', city: 'Dortmund', email: 's.krueger@ic-it.eu' }),
  emp({ id: 'e14', firstName: 'Ihor', lastName: 'Melnyk', position: 'Head of Development', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Kyiv', intlPassportExpiry: '2027-01-07', phone: '+380 67 000 00 01' }),
  emp({ id: 'e15', firstName: 'Olena', lastName: 'Kovalenko', position: 'Frontend Developer', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Cherkasy', employment: 'Project-based', managerId: 'e14', workFrom: '2025-01-04' }),
  emp({ id: 'e16', firstName: 'Iryna', lastName: 'Savchuk', position: 'Accountant', departmentId: 'acc', officeType: 'External', country: 'Ukraine', city: 'Kyiv', employment: 'Part-time', managerId: 'e8' }),
  emp({ id: 'e17', firstName: 'Taras', lastName: 'Hnatiuk', position: 'Support Engineer', departmentId: 'sup', officeType: 'External', country: 'Ukraine', city: 'Kyiv', managerId: 'e20' }),
  emp({ id: 'e18', firstName: 'Maksym', lastName: 'Tkachenko', position: 'QA Engineer', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Cherkasy', employment: 'Project-based', managerId: 'e14', birthday: '1996-12-28' }),
  emp({ id: 'e19', firstName: 'Oksana', lastName: 'Lysenko', position: 'Backend Developer', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Kyiv', managerId: 'e14', address: '—', iban: undefined, emergencyName: undefined, emergencyPhone: undefined, taxId: undefined }),
  emp({ id: 'e20', firstName: 'Dmytro', lastName: 'Poltavets', position: 'Head of Support', departmentId: 'sup', officeType: 'External', country: 'Ukraine', city: 'Kyiv', birthday: '1989-12-09' }),
  emp({ id: 'e21', firstName: 'Serhii', lastName: 'Sakovskyi', position: 'Developer', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Cherkasy', managerId: 'e14', birthday: '1993-11-27' }),
  emp({ id: 'e22', firstName: 'Andrii', lastName: 'Shevchuk', position: 'DevOps Engineer', departmentId: 'infra', officeType: 'External', country: 'Ukraine', city: 'Kyiv', employment: 'Project-based', managerId: 'e13' }),
  // Archive
  emp({ id: 'e30', firstName: 'Viktor', lastName: 'Chmil', position: 'Support Engineer', departmentId: 'sup', officeType: 'External', country: 'Ukraine', city: 'Kyiv', status: 'archived', workFrom: '2019-02-01', archivedAt: '2026-10-31', archiveReason: 'Resignation' }),
  emp({ id: 'e31', firstName: 'Julia', lastName: 'Krämer', position: 'Office Manager', departmentId: 'acc', officeType: 'Internal', country: 'Germany', city: 'Dortmund', status: 'archived', workFrom: '2021-05-01', archivedAt: '2026-06-30', archiveReason: 'End of contract' }),
  emp({ id: 'e32', firstName: 'Roman', lastName: 'Bilyk', position: 'Frontend Developer', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Cherkasy', status: 'archived', workFrom: '2022-03-01', archivedAt: '2026-04-15', archiveReason: 'Resignation' }),
  emp({ id: 'e33', firstName: 'Sophie', lastName: 'Braun', position: 'Sales Assistant', departmentId: 'ds', officeType: 'Internal', country: 'Germany', city: 'Dortmund', status: 'archived', workFrom: '2023-02-01', archivedAt: '2025-12-31', archiveReason: 'End of contract' }),
  emp({ id: 'e34', firstName: 'Petro', lastName: 'Hrytsenko', position: 'QA Engineer', departmentId: 'dev', officeType: 'External', country: 'Ukraine', city: 'Kyiv', status: 'archived', workFrom: '2020-06-01', archivedAt: '2025-09-30', archiveReason: 'Resignation' }),
]

export const departments: Department[] = [
  { id: 'mgmt', name: 'Management', headId: 'e12' },
  { id: 'dev', name: 'Development', headId: 'e14' },
  { id: 'ds', name: 'Design & Sales', headId: 'e9' },
  { id: 'infra', name: 'Infrastructure', headId: 'e13' },
  { id: 'sup', name: 'Support', headId: 'e20' },
  { id: 'acc', name: 'Accounting & HR', headId: 'e8' },
]

/** Required items per office type. `countries` limits a rule to employees in these countries. */
export type Rule = DocumentRule & { countries?: Employee['country'][] }
export const documentRules: Record<OfficeType, Rule[]> = {
  Internal: [
    { item: 'Passport', kind: 'Document', required: true, expiryCheck: false },
    { item: 'International passport', kind: 'Document', required: true, expiryCheck: true },
    { item: 'Residence permit', kind: 'Document', required: true, expiryCheck: true, countries: ['Czechia'] },
    { item: 'Employment contract', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Non-disclosure agreement', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Diploma', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Photograph', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Taxpayer ID', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Insurance card', kind: 'Document', required: true, expiryCheck: false, countries: ['Germany'] },
    { item: 'Tax class', kind: 'Field', required: true, expiryCheck: false, countries: ['Germany'] },
    { item: 'Emergency contact', kind: 'Field', required: true, expiryCheck: false },
    { item: 'Bank account (IBAN)', kind: 'Field', required: true, expiryCheck: false },
  ],
  External: [
    { item: 'Passport', kind: 'Document', required: true, expiryCheck: false },
    { item: 'International passport', kind: 'Document', required: true, expiryCheck: true },
    { item: 'Residence permit', kind: 'Document', required: false, expiryCheck: false },
    { item: 'Employment contract', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Non-disclosure agreement', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Diploma', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Photograph', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Taxpayer ID', kind: 'Document', required: true, expiryCheck: false },
    { item: 'Insurance card', kind: 'Document', required: false, expiryCheck: false },
    { item: 'Tax class', kind: 'Field', required: false, expiryCheck: false },
    { item: 'Emergency contact', kind: 'Field', required: true, expiryCheck: false },
    { item: 'Bank account (IBAN)', kind: 'Field', required: true, expiryCheck: false },
  ],
}

const HR_DOCS = ['Employment contract', 'Non-disclosure agreement']
const docMeta: Record<string, [string, number]> = {
  Passport: ['passport.jpg', 2100], 'International passport': ['intl_passport.pdf', 1400], 'Residence permit': ['residence_permit.pdf', 1100],
  'Employment contract': ['contract.pdf', 1200], 'Non-disclosure agreement': ['nda.pdf', 340], Diploma: ['diploma.pdf', 900],
  Photograph: ['photo.jpg', 800], 'Taxpayer ID': ['tin.pdf', 120], 'Insurance card': ['insurance_card.pdf', 230],
}
/** Per-employee exceptions: documents that are missing / under review. */
const docExceptions: Record<string, Partial<Record<string, Partial<EmployeeDocument>>>> = {
  e1: { 'Residence permit': { status: 'missing', comment: 'Reminded 20.11.2026' }, Diploma: { status: 'review', fileName: 'diploma_scan.pdf', sizeKb: 900, uploadedAt: '2026-11-27T09:20:00', uploadedBy: 'employee' } },
  e2: { 'Residence permit': { status: 'missing' } },
  e4: { 'International passport': { validUntil: '2027-01-24' } },
  e14: { 'International passport': { validUntil: '2027-01-07' } },
  e18: { Diploma: { status: 'missing' }, Photograph: { status: 'missing' } },
}

let docSeq = 1
export const documents: EmployeeDocument[] = []
for (const e of employees.filter(x => x.status === 'active')) {
  for (const r of documentRules[e.officeType]) {
    if (r.kind !== 'Document' || !r.required) continue
    if (r.countries && !r.countries.includes(e.country)) continue
    const ex = docExceptions[e.id]?.[r.item] ?? {}
    const [fileName, sizeKb] = docMeta[r.item] ?? ['file.pdf', 100]
    const approved = (ex.status ?? 'approved') === 'approved'
    documents.push({
      id: `d${docSeq++}`, employeeId: e.id, type: r.item as EmployeeDocument['type'], name: r.item, category: 'required', status: 'approved',
      ...(approved ? { fileName, sizeKb, uploadedAt: e.workFrom + 'T10:00:00', uploadedBy: HR_DOCS.includes(r.item) ? 'hr' : 'employee' } : {}),
      ...ex,
    })
  }
}
documents.push(
  { id: `d${docSeq++}`, employeeId: 'e1', type: 'Other', name: 'Payslip November 2026', fileName: 'payslip_2026_11.pdf', sizeKb: 90, uploadedAt: '2026-11-25T08:00:00', uploadedBy: 'hr', status: 'approved', category: 'other' },
  { id: `d${docSeq++}`, employeeId: 'e1', type: 'Other', name: 'Vacation confirmation Aug 2026', fileName: 'vacation_aug.pdf', sizeKb: 60, uploadedAt: '2026-08-02T08:00:00', uploadedBy: 'hr', status: 'approved', category: 'other' },
  { id: `d${docSeq++}`, employeeId: 'e1', type: 'Other', name: 'Certificate of employment', fileName: 'certificate.pdf', sizeKb: 110, uploadedAt: '2026-05-14T08:00:00', uploadedBy: 'hr', status: 'approved', category: 'other' },
)

export const leaveRequests: LeaveRequest[] = [
  { id: 'r1', employeeId: 'e15', type: 'Paid vacation', from: '2026-11-27', to: '2026-12-02', days: 4, status: 'approved', createdAt: '2026-11-10T10:00:00', createdBy: 'e15', decidedBy: 'e12' },
  { id: 'r2', employeeId: 'e15', type: 'Paid vacation', from: '2026-12-22', to: '2026-12-23', days: 2, status: 'pending', createdAt: '2026-11-25T11:00:00', createdBy: 'e15' },
  { id: 'r3', employeeId: 'e1', type: 'Paid vacation', from: '2026-12-22', to: '2026-12-23', days: 2, status: 'pending', note: 'Christmas with family', createdAt: '2026-11-26T16:40:00', createdBy: 'e1' },
  { id: 'r4', employeeId: 'e16', type: 'Paid vacation', from: '2026-12-01', to: '2026-12-05', days: 5, status: 'pending', createdAt: '2026-11-27T08:10:00', createdBy: 'e16' },
  { id: 'r5', employeeId: 'e11', type: 'Unpaid leave', from: '2026-12-01', to: '2026-12-01', days: 1, status: 'pending', createdAt: '2026-11-27T08:30:00', createdBy: 'e11' },
  { id: 'r6', employeeId: 'e17', type: 'Sick leave', from: '2026-11-27', to: '2026-11-27', days: 1, status: 'approved', createdAt: '2026-11-27T07:30:00', createdBy: 'e17' },
  { id: 'r9', employeeId: 'e1', type: 'Paid vacation', from: '2026-08-11', to: '2026-08-22', days: 10, status: 'approved', decidedBy: 'e12', createdAt: '2026-07-01T09:00:00', createdBy: 'e1' },
  { id: 'r10', employeeId: 'e1', type: 'Paid vacation', from: '2026-07-06', to: '2026-07-08', days: 3, status: 'declined', decisionComment: 'Release week — the whole team is needed.', decidedBy: 'e12', createdAt: '2026-06-20T09:00:00', createdBy: 'e1' },
  { id: 'r11', employeeId: 'e1', type: 'Sick leave', from: '2026-03-02', to: '2026-03-03', days: 2, status: 'approved', decidedBy: 'e12', note: 'Doctor’s note sent by e-mail', createdAt: '2026-03-02T08:00:00', createdBy: 'e1' },
  { id: 'r12', employeeId: 'e10', type: 'Paid vacation', from: '2026-12-14', to: '2026-12-18', days: 5, status: 'approved', createdAt: '2026-10-01T09:00:00', createdBy: 'e10' },
  { id: 'r13', employeeId: 'e9', type: 'Paid vacation', from: '2026-12-24', to: '2026-12-28', days: 3, status: 'approved', createdAt: '2026-10-01T09:00:00', createdBy: 'e9' },
  { id: 'r15', employeeId: 'e10', type: 'Paid vacation', from: '2026-06-01', to: '2026-06-26', days: 20, status: 'approved', createdAt: '2026-04-01T09:00:00', createdBy: 'e10' },
  { id: 'r16', employeeId: 'e9', type: 'Paid vacation', from: '2026-07-13', to: '2026-08-07', days: 20, status: 'approved', createdAt: '2026-04-01T09:00:00', createdBy: 'e9' },
  { id: 'r17', employeeId: 'e15', type: 'Paid vacation', from: '2026-05-04', to: '2026-05-15', days: 10, status: 'approved', createdAt: '2026-04-01T09:00:00', createdBy: 'e15' },
  // Earlier years, for the year switch on the employee page.
  { id: 'r101', employeeId: 'e1', type: 'Paid vacation', from: '2025-10-13', to: '2025-10-17', days: 5, status: 'approved', decidedBy: 'e12', createdAt: '2025-09-08T09:00:00', createdBy: 'e1' },
  { id: 'r102', employeeId: 'e1', type: 'Paid vacation', from: '2025-08-04', to: '2025-08-22', days: 15, status: 'approved', decidedBy: 'e12', createdAt: '2025-06-30T09:00:00', createdBy: 'e1' },
  { id: 'r103', employeeId: 'e1', type: 'Unpaid leave', from: '2025-05-05', to: '2025-05-05', days: 1, status: 'approved', decidedBy: 'e12', createdAt: '2025-03-31T09:00:00', createdBy: 'e1' },
  { id: 'r104', employeeId: 'e1', type: 'Sick leave', from: '2025-02-10', to: '2025-02-13', days: 4, status: 'approved', decidedBy: 'e12', createdAt: '2025-02-10T09:00:00', createdBy: 'e1' },
  { id: 'r105', employeeId: 'e1', type: 'Paid vacation', from: '2024-09-09', to: '2024-09-20', days: 10, status: 'approved', decidedBy: 'e12', createdAt: '2024-08-05T09:00:00', createdBy: 'e1' },
  { id: 'r106', employeeId: 'e1', type: 'Paid vacation', from: '2024-07-08', to: '2024-07-26', days: 15, status: 'approved', decidedBy: 'e12', createdAt: '2024-06-03T09:00:00', createdBy: 'e1' },
  { id: 'r107', employeeId: 'e1', type: 'Sick leave', from: '2024-11-04', to: '2024-11-05', days: 2, status: 'approved', decidedBy: 'e12', createdAt: '2024-11-04T09:00:00', createdBy: 'e1' },
  { id: 'r108', employeeId: 'e1', type: 'Paid vacation', from: '2023-08-14', to: '2023-08-25', days: 10, status: 'approved', decidedBy: 'e12', createdAt: '2023-07-10T09:00:00', createdBy: 'e1' },
  { id: 'r109', employeeId: 'e1', type: 'Paid vacation', from: '2023-06-12', to: '2023-06-30', days: 15, status: 'approved', decidedBy: 'e12', createdAt: '2023-05-08T09:00:00', createdBy: 'e1' },
  { id: 'r110', employeeId: 'e1', type: 'Paid vacation', from: '2022-08-01', to: '2022-08-19', days: 15, status: 'approved', decidedBy: 'e12', createdAt: '2022-06-27T09:00:00', createdBy: 'e1' },
  { id: 'r111', employeeId: 'e1', type: 'Paid vacation', from: '2021-08-09', to: '2021-08-20', days: 10, status: 'approved', decidedBy: 'e12', createdAt: '2021-07-05T09:00:00', createdBy: 'e1' },
  { id: 'r112', employeeId: 'e15', type: 'Paid vacation', from: '2025-07-14', to: '2025-07-25', days: 10, status: 'approved', decidedBy: 'e12', createdAt: '2025-06-09T09:00:00', createdBy: 'e15' },
  { id: 'r113', employeeId: 'e15', type: 'Sick leave', from: '2025-03-10', to: '2025-03-12', days: 3, status: 'approved', decidedBy: 'e12', createdAt: '2025-03-10T09:00:00', createdBy: 'e15' },
  { id: 'r114', employeeId: 'e9', type: 'Paid vacation', from: '2025-07-07', to: '2025-07-25', days: 15, status: 'approved', decidedBy: 'e12', createdAt: '2025-06-02T09:00:00', createdBy: 'e9' },
]

export const profileChanges: ProfileChange[] = [
  { id: 'pc1', employeeId: 'e1', field: 'phone', label: 'Phone · mobile', oldValue: '+420 777 123 456', newValue: '+420 608 555 210', status: 'pending', createdAt: '2026-11-27T09:14:00' },
  { id: 'pc2', employeeId: 'e1', field: 'address', label: 'Address', oldValue: 'Americká 12, 301 00 Plzeň', newValue: 'Klatovská 45, 301 00 Plzeň', status: 'pending', createdAt: '2026-11-27T09:14:00' },
]

export const posts: Post[] = [
  { id: 'p1', title: 'Year-end party 2026: save the date', body: 'Dec 18 · Restaurant “Ozero”, Cherkasy & Dortmund office. Bring your +1 — registration closes Dec 10.', type: 'Event', source: 'Internal', status: 'Published', publishAt: '2026-11-27T08:00:00', authorId: 'e8', photos: ['blue'], likes: ['e2', 'e3', 'e15'], comments: [], pinned: true, audience: 'Everyone' },
  { id: 'p2', title: 'Christmas gifts for kids — sign up', body: 'Dear colleagues! This year Santa visits our offices on Dec 19. Please register your kids (name, age) by Dec 10 so we can prepare gifts.', type: 'Announcement', source: 'Internal', status: 'Scheduled', publishAt: '2026-12-01T09:00:00', authorId: 'e8', photos: ['orange', 'blue'], likes: [], comments: [], audience: 'Everyone' },
  { id: 'p3', title: 'ISO/IEC 27001 re-certified', body: 'We are proud to be ISO/IEC 27001:2022 certified again. Thanks to our infrastructure team for an audit with zero findings.', type: 'Social', source: 'LinkedIn', status: 'Synced', publishAt: '2026-11-27T06:00:00', photos: ['grey'], likes: [], externalLikes: 128, comments: [], audience: 'Everyone' },
  { id: 'p4', title: 'Welcome Maksym to Development', body: 'Maksym joins our QA team in Cherkasy. Say hi!', type: 'Company news', source: 'Internal', status: 'Draft', publishAt: '2026-11-18T09:00:00', authorId: 'e8', photos: ['blue'], likes: [], comments: [], audience: 'Everyone' },
  { id: 'p5', title: 'Summer team event in pictures', body: 'Friday 13th, quad bikes and a sunset — our summer team event in pictures. Swipe to see who drove best.', type: 'Social', source: 'Facebook', status: 'Synced', publishAt: '2026-08-14T12:00:00', photos: ['orange'], likes: [], externalLikes: 128, comments: [], audience: 'Everyone' },
  { id: 'p6', title: 'New Year party 2025', body: 'Where: our favourite restaurant “Ozero”, Cherkasy — and a parallel party in the Dortmund and Pilsen offices. We celebrated all night long. Thank you all for an amazing year!', type: 'Event', source: 'Internal', status: 'Published', publishAt: '2025-12-17T10:00:00', authorId: 'e8',
    photos: Array.from({ length: 24 }, (_, i) => ['blue', 'orange', 'grey'][i % 3]), likes: Array.from({ length: 23 }, (_, i) => `x${i}`),
    comments: [
      { id: 'c1', authorId: 'e15', text: 'Best party ever! Thanks to the organisers 🎉', createdAt: '2025-12-18T10:00:00' },
      { id: 'c2', authorId: 'e10', text: 'Greetings from Dortmund — we had Glühwein 😄', createdAt: '2025-12-18T12:00:00' },
      { id: 'c3', authorId: 'e16', text: 'Can we get the photos in full resolution?', createdAt: '2025-12-18T20:00:00' },
    ], audience: 'Everyone' },
  { id: 'p7', title: 'Christmas gifts for kids', body: 'Santa visits all three offices on Dec 19. Register your kids by Dec 10.', type: 'Announcement', source: 'Internal', status: 'Published', publishAt: '2025-12-12T10:00:00', photos: Array(6).fill('orange'), likes: Array(14).fill('x'), comments: [], audience: 'Everyone' },
  { id: 'p8', title: 'ISO/IEC 27001 certified', body: 'Zero findings in this year’s audit. Thanks to the infrastructure team!', type: 'Company news', source: 'Internal', status: 'Published', publishAt: '2025-12-03T10:00:00', photos: ['grey', 'grey'], likes: Array(14).fill('x'), comments: [], audience: 'Everyone' },
  { id: 'p9', title: 'Sunset quad ride', body: 'Friday 13th, quad bikes and a sunset — our summer team event.', type: 'Event', source: 'Internal', status: 'Published', publishAt: '2025-08-15T10:00:00', photos: Array(31).fill('orange'), likes: Array(14).fill('x'), comments: [], audience: 'Everyone' },
  { id: 'p10', title: 'Welcome to the team, Olena!', body: 'Olena joins Development in Cherkasy as a Frontend Developer.', type: 'Company news', source: 'Internal', status: 'Published', publishAt: '2025-08-04T10:00:00', photos: ['blue'], likes: Array(14).fill('x'), comments: [], audience: 'Everyone' },
  { id: 'p11', title: 'Summer BBQ in Dortmund', body: 'Grill, garden games and the best potato salad in North Rhine-Westphalia.', type: 'Event', source: 'Internal', status: 'Published', publishAt: '2025-08-01T10:00:00', photos: Array(18).fill('grey'), likes: Array(14).fill('x'), comments: [], audience: 'Everyone' },
]

export const notifications: Notification[] = [
  { id: 'n1', to: 'hr', text: 'Volodymyr Dzhevaha requested profile changes', meta: 'Profile changes', link: '/admin/employees/e1', read: false, createdAt: '2026-11-27T09:14:00', fromId: 'e1' },
  { id: 'n2', to: 'hr', text: 'Volodymyr Dzhevaha uploaded Diploma', meta: 'Documents', link: '/admin/employees/e1/documents', read: false, createdAt: '2026-11-27T09:20:00', fromId: 'e1' },
  { id: 'n3', to: 'hr', text: 'Iryna Savchuk requests Paid vacation', meta: 'Vacation', link: '/admin/vacation/requests', read: false, createdAt: '2026-11-27T08:10:00', fromId: 'e16' },
  { id: 'n4', to: 'hr', text: 'Jonas Becker requests Unpaid leave', meta: 'Vacation', link: '/admin/vacation/requests', read: false, createdAt: '2026-11-27T08:30:00', fromId: 'e11' },
  { id: 'n5', to: 'hr', text: 'Ihor Melnyk: international passport expires in 41 days', meta: 'Documents', link: '/admin/employees/e14/documents', read: true, createdAt: '2026-11-26T09:00:00', fromId: 'e14' },
  { id: 'n7', to: 'e1', text: 'HR asks you to add your international passport expiry date', meta: 'Profile', link: '/me/profile', read: false, createdAt: '2026-11-27T10:00:00' },
  { id: 'n8', to: 'e1', text: 'Year-end party 2026: save the date', meta: 'News', link: '/me/news/p1', read: true, createdAt: '2026-11-26T08:00:00' },
  { id: 'n9', to: 'e1', text: 'It’s Serhii Sakovskyi’s birthday today 🎉', meta: 'Birthdays', link: '/me', read: true, createdAt: '2026-11-27T07:00:00', fromId: 'e21' },
  { id: 'n10', to: 'e1', text: 'Your vacation Aug 11 – Aug 22 was approved', meta: 'Vacation', link: '/me/vacation', read: true, createdAt: '2026-08-02T09:00:00' },
]

export const history: HistoryEvent[] = [
  { id: 'h1', employeeId: 'e1', text: 'Reminder sent: Residence permit, Emergency contact, 2 documents', by: 'Nataliia Ukho', at: '2026-11-20T10:00:00', kind: 'reminder' },
  { id: 'h2', employeeId: 'e1', text: 'Document uploaded: Taxpayer identification number', by: 'employee', at: '2026-03-15T10:00:00', kind: 'document' },
  { id: 'h3', employeeId: 'e1', text: 'Phone number changed', by: 'employee', at: '2026-02-02T10:00:00', kind: 'personal' },
  { id: 'h4', employeeId: 'e1', text: 'Position: Junior Designer → UI/UX Designer', by: 'Nataliia Ukho', at: '2024-01-01T10:00:00', kind: 'job' },
  { id: 'h5', employeeId: 'e1', text: 'Employment type: Project-based → Full-time', by: 'Nataliia Ukho', at: '2024-01-01T10:00:00', kind: 'job' },
  { id: 'h6', employeeId: 'e1', text: 'Office type: External → Internal', by: 'Nataliia Ukho', at: '2023-09-01T10:00:00', kind: 'job' },
  { id: 'h7', employeeId: 'e1', text: 'Manager: Ihor Melnyk → Anna Weber', by: 'Nataliia Ukho', at: '2023-09-01T10:00:00', kind: 'job' },
  { id: 'h8', employeeId: 'e1', text: 'Hired · Project-based · Kyiv', by: 'Nataliia Ukho', at: '2021-03-01T10:00:00', kind: 'job' },
]

/** Iteration 1: one rule for everybody, no carry-over, not editable in Settings. */
export const VACATION_DAYS_PER_YEAR = 30

export const ASSET_TYPES = ['Laptop', 'PC', 'Mouse', 'Keyboard', 'Monitor', 'Server', 'Mobile Phone', 'Backup Station', 'Portable Power Station'] as const

export const assets: Asset[] = [
  { id: 'a1', type: 'Laptop', model: 'MacBook Pro 14" M3 Pro', price: '2 399 €', purchaseDate: '2024-02-12', assignedTo: 'e1' },
  { id: 'a2', type: 'Monitor', model: 'Dell U2723QE 27"', price: '579 €', purchaseDate: '2024-02-12', assignedTo: 'e1' },
  { id: 'a3', type: 'Mouse', model: 'Logitech MX Master 3S', price: '99 €', purchaseDate: '2024-02-12', assignedTo: 'e1' },
  { id: 'a4', type: 'Keyboard', model: 'Logitech MX Keys S', price: '119 €', purchaseDate: '2024-02-12', assignedTo: 'e1' },
  { id: 'a5', type: 'Mobile Phone', model: 'iPhone 15', price: '849 €', purchaseDate: '2025-03-03', assignedTo: 'e1' },
  { id: 'a6', type: 'Laptop', model: 'Lenovo ThinkPad T14 Gen 4', price: '1 349 €', purchaseDate: '2023-09-18', assignedTo: 'e2' },
  { id: 'a7', type: 'Laptop', model: 'Dell Latitude 7440', price: '1 489 €', purchaseDate: '2024-05-06', assignedTo: 'e3' },
  { id: 'a8', type: 'Monitor', model: 'LG 27UP850-W 27"', price: '449 €', purchaseDate: '2024-05-06', assignedTo: 'e3' },
  { id: 'a9', type: 'PC', model: 'Dell OptiPlex 7010 Tower', price: '1 099 €', purchaseDate: '2023-01-23', assignedTo: 'e4' },
  { id: 'a10', type: 'Server', model: 'Dell PowerEdge R660xs', price: '6 850 €', purchaseDate: '2023-06-01', assignedTo: 'e4' },
  { id: 'a11', type: 'Backup Station', model: 'Synology DS923+ 4×8 TB', price: '1 690 €', purchaseDate: '2023-06-01', assignedTo: 'e4' },
  { id: 'a12', type: 'Laptop', model: 'HP EliteBook 840 G10', price: '1 279 €', purchaseDate: '2022-11-14', assignedTo: 'e5' },
  { id: 'a13', type: 'Laptop', model: 'MacBook Air 13" M2', price: '1 199 €', purchaseDate: '2023-03-20', assignedTo: 'e6' },
  { id: 'a14', type: 'Mobile Phone', model: 'Samsung Galaxy S24', price: '799 €', purchaseDate: '2024-04-08', assignedTo: 'e6' },
  { id: 'a15', type: 'Laptop', model: 'Lenovo ThinkPad E14 Gen 5', price: '899 €', purchaseDate: '2024-01-15', assignedTo: 'e7' },
  { id: 'a16', type: 'Laptop', model: 'MacBook Air 15" M3', price: '1 599 €', purchaseDate: '2024-06-10', assignedTo: 'e8' },
  { id: 'a17', type: 'Laptop', model: 'MacBook Pro 16" M3 Max', price: '3 999 €', purchaseDate: '2024-01-08', assignedTo: 'e12' },
  { id: 'a18', type: 'Mobile Phone', model: 'iPhone 15 Pro', price: '1 199 €', purchaseDate: '2024-01-08', assignedTo: 'e12' },
  { id: 'a19', type: 'Laptop', model: 'Dell XPS 15 9530', price: '1 899 €', purchaseDate: '2023-10-02', assignedTo: 'e14' },
  { id: 'a20', type: 'Laptop', model: 'Lenovo ThinkPad T14 Gen 4', price: '1 349 €', purchaseDate: '2025-01-04', assignedTo: 'e15' },
  { id: 'a21', type: 'Portable Power Station', model: 'EcoFlow River 2 Pro', price: '449 €', purchaseDate: '2024-11-20', assignedTo: 'e15' },
  { id: 'a22', type: 'Portable Power Station', model: 'EcoFlow Delta 2', price: '799 €', purchaseDate: '2024-11-20', assignedTo: 'e17' },
  { id: 'a23', type: 'Laptop', model: 'ASUS ExpertBook B5', price: '1 049 €', purchaseDate: '2023-08-28', assignedTo: 'e17' },
  { id: 'a24', type: 'Server', model: 'HPE ProLiant DL380 Gen11', price: '7 420 €', purchaseDate: '2024-03-11', assignedTo: 'e22' },
  { id: 'a25', type: 'Laptop', model: 'Lenovo ThinkPad T14 Gen 4', price: '1 349 €', purchaseDate: '2025-10-13' },
  { id: 'a26', type: 'Monitor', model: 'Dell P2425H 24"', price: '219 €', purchaseDate: '2025-10-13' },
]

export const integrations: Integration[] = [
  { id: 'ms365', name: 'Microsoft 365', icon: 'mail', description: 'Sign-in (SSO) and work e-mail. Users and departments sync every night.', connected: true, actionLabel: 'Manage' },
  { id: 'linkedin', name: 'LinkedIn', icon: 'work', description: 'Company page posts appear in the dashboard feed with a link to like and comment.', connected: true, actionLabel: 'Manage' },
  { id: 'facebook', name: 'Facebook', icon: 'thumb_up', description: 'Posts from the Intercomputer page appear in the feed.', connected: true, actionLabel: 'Manage' },
  { id: 'instagram', name: 'Instagram', icon: 'photo_camera', description: 'Show company posts and photo albums in the feed.', connected: false, actionLabel: 'Connect' },
  { id: 'email', name: 'E-mail notifications', icon: 'notifications', description: 'Approvals, rejections and reminders by e-mail.', connected: true, actionLabel: 'Configure' },
  { id: 'calendar', name: 'Calendar sync', icon: 'event', description: 'Approved vacations appear in Outlook calendars.', connected: false, actionLabel: 'Connect' },
]

/** Public holidays shown in the calendar, by country. */
export const holidays: Record<Employee['country'], { date: ISODateLike; name: string }[]> = {
  Germany: [{ date: '2026-12-25', name: 'Christmas Day' }, { date: '2026-12-26', name: 'St. Stephen’s Day' }],
  Czechia: [{ date: '2026-12-24', name: 'Christmas Eve' }, { date: '2026-12-25', name: 'Christmas Day' }, { date: '2026-12-26', name: 'St. Stephen’s Day' }],
  Ukraine: [{ date: '2026-12-25', name: 'Christmas Day' }],
}
type ISODateLike = string
