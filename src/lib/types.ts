// ---------------------------------------------------------------------------
// Domain types for the Silk Road LLC carrier driver onboarding app.
// ---------------------------------------------------------------------------

export type WorkAuthType =
  | 'employment_authorization'
  | 'green_card'
  | 'passport';

/** Metadata stored in the application record; the blob itself lives in IndexedDB. */
export interface FileMeta {
  id: string;
  name: string;
  type: string;
  size: number;
}

export type AgreementKey = 'company' | 'lease';

export interface Agreement {
  signed: boolean;
  signerName: string;
  signature: string | null; // PNG data URL
  signedAt: string | null; // ISO timestamp
}

export interface PersonalInfo {
  fullName: string;
  dob: string; // YYYY-MM-DD
  email: string;
  phone: string;
  ssn: string; // full SSN entered by the driver (masked in the UI)
  ssnCard: FileMeta | null;
}

export interface CdlInfo {
  licenseNumber: string;
  issuingState: string;
  expiration: string; // YYYY-MM-DD
  newCdlFront: FileMeta | null;
  newCdlBack: FileMeta | null;
  oldCdlFront: FileMeta | null;
  oldCdlBack: FileMeta | null;
}

export interface WorkAuthInfo {
  type: WorkAuthType | '';
  document: FileMeta | null;
}

export interface MedicalInfo {
  certificate: FileMeta | null;
  expiration: string; // YYYY-MM-DD
}

export interface CompanyInfo {
  ein: string;
  name: string;
  address: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
}

export interface BankInfo {
  name: string;
  routing: string;
  account: string;
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'in_review'
  | 'approved'
  | 'rejected';

export interface ReviewState {
  status: 'pending' | 'approved' | 'rejected';
  note: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
}

export interface Application {
  userId: string;
  personal: PersonalInfo;
  cdl: CdlInfo;
  workAuth: WorkAuthInfo;
  medical: MedicalInfo;
  company: CompanyInfo;
  bank: BankInfo;
  agreements: {
    company: Agreement;
    lease: Agreement;
  };
  status: ApplicationStatus;
  review: ReviewState;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}

export interface Account {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

export const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL',
  'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT',
  'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI',
  'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC',
];

export function emptyApplication(userId: string): Application {
  const now = new Date().toISOString();
  return {
    userId,
    personal: { fullName: '', dob: '', email: '', phone: '', ssn: '', ssnCard: null },
    cdl: {
      licenseNumber: '',
      issuingState: '',
      expiration: '',
      newCdlFront: null,
      newCdlBack: null,
      oldCdlFront: null,
      oldCdlBack: null,
    },
    workAuth: { type: '', document: null },
    medical: { certificate: null, expiration: '' },
    company: {
      ein: '',
      name: '',
      address: '',
      address2: '',
      city: '',
      state: '',
      zip: '',
    },
    bank: { name: '', routing: '', account: '' },
    agreements: {
      company: { signed: false, signerName: '', signature: null, signedAt: null },
      lease: { signed: false, signerName: '', signature: null, signedAt: null },
    },
    status: 'draft',
    review: { status: 'pending', note: '', reviewedAt: null, reviewedBy: null },
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
  };
}

/** The two legal documents every driver must sign. */
export const LEGAL_DOCUMENTS = {
  lease: {
    key: 'lease' as const,
    title: 'Silk Road LLC — Lease Agreement',
    file: 'SILKROAD_LLC_Lease_Agreement.pdf',
    description:
      'The contractual lease between you and Silk Road LLC covering the equipment you will operate.',
  },
  company: {
    key: 'company' as const,
    title: 'Silk Road LLC — Driver Safety Policy & Procedures Handbook',
    file: 'SILKROAD_LLC_Driver_Safety_Policy_and_Procedures_Handbook.pdf',
    description:
      'The company agreement / driver safety policy and procedures you must acknowledge and follow.',
  },
};
