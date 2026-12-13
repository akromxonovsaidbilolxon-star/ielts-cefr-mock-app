import type { Application, ApplicationStatus } from './types';

export interface FieldErrors {
  [key: string]: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePersonal(a: Application): FieldErrors {
  const e: FieldErrors = {};
  if (!a.personal.fullName.trim()) e.fullName = 'Full legal name is required.';
  if (!a.personal.dob) e.dob = 'Date of birth is required.';
  if (!EMAIL_RE.test(a.personal.email)) e.email = 'Enter a valid email address.';
  if (a.personal.phone && a.personal.phone.replace(/\D/g, '').length < 7)
    e.phone = 'Enter a valid phone number.';
  const ssn = a.personal.ssn.replace(/\D/g, '');
  if (ssn.length !== 9) e.ssn = 'SSN must be 9 digits.';
  if (!a.personal.ssnCard) e.ssnCard = 'Upload a copy of your SSN card or document.';
  return e;
}

export function validateCdl(a: Application): FieldErrors {
  const e: FieldErrors = {};
  if (!a.cdl.licenseNumber.trim()) e.licenseNumber = 'CDL license number is required.';
  if (!a.cdl.issuingState) e.issuingState = 'Select the issuing state.';
  if (!a.cdl.expiration) e.expiration = 'CDL expiration date is required.';
  if (!a.cdl.newCdlFront) e.newCdlFront = 'Upload the front of your new CDL.';
  if (!a.cdl.newCdlBack) e.newCdlBack = 'Upload the back of your new CDL.';
  if (!a.cdl.oldCdlFront) e.oldCdlFront = 'Upload the front of your old CDL.';
  if (!a.cdl.oldCdlBack) e.oldCdlBack = 'Upload the back of your old CDL.';
  return e;
}

export function validateWorkAuth(a: Application): FieldErrors {
  const e: FieldErrors = {};
  if (!a.workAuth.type) e.type = 'Select your work authorization document type.';
  if (!a.workAuth.document) e.document = 'Upload your work authorization document.';
  return e;
}

export function validateMedical(a: Application): FieldErrors {
  const e: FieldErrors = {};
  if (!a.medical.certificate) e.certificate = 'Upload your medical certificate.';
  if (!a.medical.expiration) e.expiration = 'Medical certificate expiration is required.';
  return e;
}

export function validateCompany(a: Application): FieldErrors {
  const e: FieldErrors = {};
  const ein = a.company.ein.replace(/\D/g, '');
  if (ein.length !== 9) e.ein = 'EIN must be 9 digits.';
  if (!a.company.name.trim()) e.name = 'Company name is required.';
  if (!a.company.address.trim()) e.address = 'Company address is required.';
  if (!a.company.city.trim()) e.city = 'City is required.';
  if (!a.company.state) e.state = 'Select the state.';
  if (a.company.zip.replace(/\D/g, '').length < 5) e.zip = 'Enter a valid ZIP code.';
  return e;
}

export function validateBank(a: Application): FieldErrors {
  const e: FieldErrors = {};
  if (!a.bank.name.trim()) e.name = 'Bank name is required.';
  const routing = a.bank.routing.replace(/\D/g, '');
  if (routing.length !== 9) e.routing = 'Routing number must be 9 digits.';
  const account = a.bank.account.replace(/\D/g, '');
  if (account.length < 4) e.account = 'Enter a valid account number.';
  return e;
}

export function validateAgreements(a: Application): FieldErrors {
  const e: FieldErrors = {};
  if (!a.agreements.lease.signed) e.lease = 'You must sign the Lease Agreement.';
  if (!a.agreements.company.signed) e.company = 'You must sign the Company Agreement.';
  return e;
}

export const STEP_VALIDATORS = [
  validatePersonal,
  validateCdl,
  validateWorkAuth,
  validateMedical,
  validateCompany,
  validateBank,
  validateAgreements,
] as const;

/** Returns true when every required section has the data it needs. */
export function isApplicationComplete(a: Application): boolean {
  return STEP_VALIDATORS.every((fn) => Object.keys(fn(a)).length === 0);
}

/** Counts how many of the 7 step-validators currently pass. */
export function completedStepCount(a: Application): number {
  return STEP_VALIDATORS.filter((fn) => Object.keys(fn(a)).length === 0).length;
}

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  in_review: 'In review',
  approved: 'Approved',
  rejected: 'Changes requested',
};
