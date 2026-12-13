import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Field, Select, TextInput } from '../components/Field';
import { FileField } from '../components/FileField';
import { Stepper } from '../components/Stepper';
import { AgreementStep } from '../components/AgreementStep';
import { SecureDigitsInput } from '../components/SecureDigitsInput';
import { useAuth } from '../lib/auth';
import { useApplication } from '../lib/useApplication';
import { US_STATES, LEGAL_DOCUMENTS, type Agreement, type Application, type WorkAuthType } from '../lib/types';
import {
  STEP_VALIDATORS,
  isApplicationComplete,
  type FieldErrors,
} from '../lib/validation';

const STEPS = [
  'Personal',
  'CDL',
  'Work authorization',
  'Medical',
  'Company',
  'Banking',
  'Agreements',
];

const WORK_AUTH_OPTIONS: { value: WorkAuthType; label: string }[] = [
  { value: 'employment_authorization', label: 'Employment Authorization Document (EAD)' },
  { value: 'green_card', label: 'Permanent Resident Card (Green Card)' },
  { value: 'passport', label: 'U.S. Passport / Passport Card' },
];

export function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialStep = (location.state as { step?: number } | null)?.step ?? 0;
  const { app, update, loadError, saveError } = useApplication(user?.id);
  const [step, setStep] = useState(initialStep);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);

  const completed = useMemo(
    () => (app ? STEP_VALIDATORS.map((fn) => Object.keys(fn(app)).length === 0) : []),
    [app],
  );

  if (loadError) return <div className="alert alert--error">{loadError}</div>;
  if (!app || !user) return <p className="muted">Loading your application…</p>;

  const locked = app.status === 'submitted' || app.status === 'in_review' || app.status === 'approved';

  function setSection<K extends keyof Application>(key: K, patch: Partial<Application[K]>) {
    update((prev) => ({ ...prev, [key]: { ...(prev[key] as object), ...patch } as Application[K] }));
  }

  function validateCurrent(a: Application): FieldErrors {
    return STEP_VALIDATORS[step](a);
  }

  function next() {
    const errs = validateCurrent(app!);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  }

  function goTo(i: number) {
    setErrors({});
    setStep(i);
  }

  function submit() {
    const allErrs: FieldErrors = {};
    STEP_VALIDATORS.forEach((fn) => Object.assign(allErrs, fn(app!)));
    if (!isApplicationComplete(app!)) {
      const firstBad = completed.findIndex((ok) => !ok);
      setErrors(STEP_VALIDATORS[firstBad](app!));
      setStep(firstBad);
      setSubmitMsg('Some sections are incomplete. Please finish them before submitting.');
      return;
    }
    update((prev) => ({
      ...prev,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      review: { status: 'pending', note: '', reviewedAt: null, reviewedBy: null },
    }));
    navigate('/dashboard');
  }

  const e = errors;
  const p = app.personal;
  const c = app.cdl;
  const co = app.company;
  const b = app.bank;

  return (
    <div className="onboarding">
      <header className="page-head">
        <div>
          <h1>Driver onboarding</h1>
          <p className="muted">Complete each section. Your progress saves automatically.</p>
        </div>
        <span className={`badge badge--${app.status === 'draft' ? 'neutral' : 'ok'}`}>
          {app.status === 'draft' ? 'Draft' : 'Submitted'}
        </span>
      </header>

      <Stepper steps={STEPS} current={step} completed={completed} onStepClick={goTo} />

      {locked && (
        <div className="alert alert--info">
          Your application has been submitted and is read-only while it is reviewed.
        </div>
      )}
      {submitMsg && <div className="alert alert--error">{submitMsg}</div>}
      {saveError && <div className="alert alert--error">{saveError}</div>}

      <fieldset disabled={locked} className="fieldset-reset">
        <section className="card">
          {step === 0 && (
            <>
              <h2>Personal information</h2>
              <div className="grid-2">
                <Field label="Full legal name" required error={e.fullName}>
                  <TextInput invalid={!!e.fullName} value={p.fullName} onChange={(ev) => setSection('personal', { fullName: ev.target.value })} />
                </Field>
                <Field label="Date of birth" required error={e.dob}>
                  <TextInput invalid={!!e.dob} type="date" value={p.dob} onChange={(ev) => setSection('personal', { dob: ev.target.value })} />
                </Field>
                <Field label="Email" required error={e.email}>
                  <TextInput invalid={!!e.email} type="email" value={p.email} onChange={(ev) => setSection('personal', { email: ev.target.value })} />
                </Field>
                <Field label="Phone" error={e.phone}>
                  <TextInput invalid={!!e.phone} type="tel" value={p.phone} onChange={(ev) => setSection('personal', { phone: ev.target.value })} />
                </Field>
                <Field label="Social Security Number (SSN)" required error={e.ssn} hint={p.ssnLast4 ? `On file: •••-••-${p.ssnLast4}. Type a new number to replace it.` : 'Enter 9 digits. Only the last 4 are stored.'}>
                  <SecureDigitsInput kind="ssn" invalid={!!e.ssn} last4={p.ssnLast4} onCommit={(v) => setSection('personal', { ssnLast4: v })} />
                </Field>
              </div>
              <FileField
                label="SSN card (or Social Security document)"
                required
                value={p.ssnCard}
                onChange={(m) => setSection('personal', { ssnCard: m })}
              />
              {e.ssnCard && <p className="field__error">{e.ssnCard}</p>}
            </>
          )}

          {step === 1 && (
            <>
              <h2>Commercial Driver's License (CDL)</h2>
              <p className="muted">Upload both your new CDL and your previous CDL (front and back).</p>
              <div className="grid-3">
                <Field label="CDL number" required error={e.licenseNumber}>
                  <TextInput invalid={!!e.licenseNumber} value={c.licenseNumber} onChange={(ev) => setSection('cdl', { licenseNumber: ev.target.value })} />
                </Field>
                <Field label="Issuing state" required error={e.issuingState}>
                  <Select invalid={!!e.issuingState} value={c.issuingState} onChange={(ev) => setSection('cdl', { issuingState: ev.target.value })}>
                    <option value="">Select…</option>
                    {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </Field>
                <Field label="New CDL expiration" required error={e.expiration}>
                  <TextInput invalid={!!e.expiration} type="date" value={c.expiration} onChange={(ev) => setSection('cdl', { expiration: ev.target.value })} />
                </Field>
              </div>
              <h3 className="subhead">New CDL</h3>
              <div className="grid-2">
                <FileField label="Front" required value={c.newCdlFront} onChange={(m) => setSection('cdl', { newCdlFront: m })} />
                <FileField label="Back" required value={c.newCdlBack} onChange={(m) => setSection('cdl', { newCdlBack: m })} />
              </div>
              <h3 className="subhead">Old CDL</h3>
              <div className="grid-2">
                <FileField label="Front" required value={c.oldCdlFront} onChange={(m) => setSection('cdl', { oldCdlFront: m })} />
                <FileField label="Back" required value={c.oldCdlBack} onChange={(m) => setSection('cdl', { oldCdlBack: m })} />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2>Work authorization</h2>
              <p className="muted">Choose the document you will provide to verify your eligibility to work in the U.S.</p>
              <div className="radio-group">
                {WORK_AUTH_OPTIONS.map((opt) => (
                  <label key={opt.value} className={`radio-card ${app.workAuth.type === opt.value ? 'is-selected' : ''}`}>
                    <input
                      type="radio"
                      name="workAuth"
                      checked={app.workAuth.type === opt.value}
                      onChange={() => setSection('workAuth', { type: opt.value })}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
              {e.type && <p className="field__error">{e.type}</p>}
              <FileField
                label="Upload document (Employment Authorization, Green Card, or Passport)"
                required
                value={app.workAuth.document}
                onChange={(m) => setSection('workAuth', { document: m })}
              />
              {e.document && <p className="field__error">{e.document}</p>}
            </>
          )}

          {step === 3 && (
            <>
              <h2>Medical certificate</h2>
              <p className="muted">Upload your current DOT medical examiner's certificate.</p>
              <div className="grid-2">
                <Field label="Medical certificate expiration" required error={e.expiration}>
                  <TextInput invalid={!!e.expiration} type="date" value={app.medical.expiration} onChange={(ev) => setSection('medical', { expiration: ev.target.value })} />
                </Field>
              </div>
              <FileField label="Medical certificate" required value={app.medical.certificate} onChange={(m) => setSection('medical', { certificate: m })} />
              {e.certificate && <p className="field__error">{e.certificate}</p>}
            </>
          )}

          {step === 4 && (
            <>
              <h2>Driver company information</h2>
              <div className="grid-2">
                <Field label="Company name" required error={e.name}>
                  <TextInput invalid={!!e.name} value={co.name} onChange={(ev) => setSection('company', { name: ev.target.value })} />
                </Field>
                <Field label="Company EIN" required error={e.ein} hint="9-digit Employer Identification Number">
                  <TextInput invalid={!!e.ein} inputMode="numeric" maxLength={10} value={co.ein} onChange={(ev) => setSection('company', { ein: ev.target.value })} />
                </Field>
                <Field label="Street address" required error={e.address}>
                  <TextInput invalid={!!e.address} value={co.address} onChange={(ev) => setSection('company', { address: ev.target.value })} />
                </Field>
                <Field label="Address line 2">
                  <TextInput value={co.address2} onChange={(ev) => setSection('company', { address2: ev.target.value })} />
                </Field>
                <Field label="City" required error={e.city}>
                  <TextInput invalid={!!e.city} value={co.city} onChange={(ev) => setSection('company', { city: ev.target.value })} />
                </Field>
                <div className="grid-2 grid-2--tight">
                  <Field label="State" required error={e.state}>
                    <Select invalid={!!e.state} value={co.state} onChange={(ev) => setSection('company', { state: ev.target.value })}>
                      <option value="">Select…</option>
                      {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </Field>
                  <Field label="ZIP" required error={e.zip}>
                    <TextInput invalid={!!e.zip} inputMode="numeric" maxLength={10} value={co.zip} onChange={(ev) => setSection('company', { zip: ev.target.value })} />
                  </Field>
                </div>
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <h2>Banking information</h2>
              <p className="muted">Used for direct deposit of settlements. Stored masked after entry.</p>
              <div className="grid-2">
                <Field label="Bank name" required error={e.name}>
                  <TextInput invalid={!!e.name} value={b.name} onChange={(ev) => setSection('bank', { name: ev.target.value })} />
                </Field>
                <Field label="Routing number" required error={e.routing} hint="9-digit ABA routing number">
                  <TextInput invalid={!!e.routing} inputMode="numeric" maxLength={9} value={b.routing} onChange={(ev) => setSection('bank', { routing: ev.target.value })} />
                </Field>
                <Field label="Account number" required error={e.account} hint={b.accountLast4 ? `On file: •••• ${b.accountLast4}. Type a new number to replace it.` : 'Only the last 4 digits are stored.'}>
                  <SecureDigitsInput kind="account" invalid={!!e.account} last4={b.accountLast4} onCommit={(v) => setSection('bank', { accountLast4: v })} />
                </Field>
              </div>
            </>
          )}

          {step === 6 && (
            <>
              <h2>Sign your agreements</h2>
              <p className="muted">Read each Silk Road LLC document in full, then sign both to finish onboarding.</p>
              <div className="agreements">
                <AgreementStep
                  title={LEGAL_DOCUMENTS.company.title}
                  description={LEGAL_DOCUMENTS.company.description}
                  pdfPath={`./${LEGAL_DOCUMENTS.company.file}`}
                  agreement={app.agreements.company}
                  defaultName={p.fullName}
                  error={e.company}
                  onSign={(a: Agreement) => setSection('agreements', { company: a })}
                  onUnsign={() => setSection('agreements', { company: { signed: false, signerName: '', signature: null, signedAt: null } })}
                />
                <AgreementStep
                  title={LEGAL_DOCUMENTS.lease.title}
                  description={LEGAL_DOCUMENTS.lease.description}
                  pdfPath={`./${LEGAL_DOCUMENTS.lease.file}`}
                  agreement={app.agreements.lease}
                  defaultName={p.fullName}
                  error={e.lease}
                  onSign={(a: Agreement) => setSection('agreements', { lease: a })}
                  onUnsign={() => setSection('agreements', { lease: { signed: false, signerName: '', signature: null, signedAt: null } })}
                />
              </div>
            </>
          )}
        </section>
      </fieldset>

      <div className="wizard-nav">
        <button className="btn btn--ghost" onClick={back} disabled={step === 0}>← Back</button>
        <span className="muted">Step {step + 1} of {STEPS.length}</span>
        {step < STEPS.length - 1 ? (
          <button className="btn btn--primary" onClick={next} disabled={locked}>Save &amp; continue →</button>
        ) : (
          <button className="btn btn--primary" onClick={submit} disabled={locked}>Submit application</button>
        )}
      </div>
    </div>
  );
}
