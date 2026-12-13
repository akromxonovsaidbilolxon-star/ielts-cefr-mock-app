import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useApplication } from '../lib/useApplication';
import {
  completedStepCount,
  isApplicationComplete,
  STATUS_LABELS,
  STEP_VALIDATORS,
} from '../lib/validation';
import { formatDateTime, maskAccount, maskRouting, maskSSN } from '../lib/format';
import { CheckIcon, PenIcon } from '../components/Icons';

const SECTIONS = [
  { label: 'Personal & SSN', step: 0 },
  { label: 'CDL (new & old)', step: 1 },
  { label: 'Work authorization', step: 2 },
  { label: 'Medical certificate', step: 3 },
  { label: 'Company details', step: 4 },
  { label: 'Banking', step: 5 },
  { label: 'Agreements', step: 6 },
];

export function Dashboard() {
  const { user } = useAuth();
  const { app } = useApplication(user?.id);
  if (!app || !user) return null;

  const done = completedStepCount(app);
  const pct = Math.round((done / SECTIONS.length) * 100);
  const complete = isApplicationComplete(app);
  const submitted = app.status !== 'draft';

  return (
    <div className="dashboard">
      <header className="page-head">
        <div>
          <h1>Welcome, {user.name.split(' ')[0]}</h1>
          <p className="muted">Track your onboarding and keep your documents up to date.</p>
        </div>
        <Link className="btn btn--primary" to="/onboarding">
          {submitted ? 'View application' : done === 0 ? 'Start onboarding' : 'Continue onboarding'}
        </Link>
      </header>

      <div className="dash-grid">
        <section className="card status-card">
          <h2>Application status</h2>
          <span className={`badge badge--${submitted ? 'ok' : 'neutral'}`}>{STATUS_LABELS[app.status]}</span>
          <p className="muted">
            {submitted
              ? `Submitted ${formatDateTime(app.submittedAt)}. Our team will review it and reach out if anything is missing.`
              : complete
                ? 'All sections are complete. Submit your application when you are ready.'
                : 'Finish the sections below to submit your application.'}
          </p>
          {!submitted && complete && (
            <Link className="btn btn--primary btn--sm" to="/onboarding">Review & submit</Link>
          )}
        </section>

        <section className="card">
          <h2>Progress</h2>
          <div className="progress" aria-label={`${pct}% complete`}>
            <div className="progress__bar" style={{ width: `${pct}%` }} />
          </div>
          <p className="muted">{done} of {SECTIONS.length} sections complete · {pct}%</p>
        </section>
      </div>

      <section className="card">
        <h2>Checklist</h2>
        <ul className="checklist">
          {SECTIONS.map((s) => {
            const ok = Object.keys(STEP_VALIDATORS[s.step](app)).length === 0;
            return (
              <li key={s.label} className={ok ? 'is-done' : ''}>
                <span className="checklist__icon">{ok ? <CheckIcon width={14} height={14} /> : '○'}</span>
                <Link to="/onboarding" state={{ step: s.step }}>{s.label}</Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2>Saved details</h2>
        <dl className="kv">
          <dt>Name</dt><dd>{app.personal.fullName || '—'}</dd>
          <dt>SSN</dt><dd>{app.personal.ssnLast4 ? maskSSN(app.personal.ssnLast4) : '—'}</dd>
          <dt>CDL number</dt><dd>{app.cdl.licenseNumber || '—'}</dd>
          <dt>Company</dt><dd>{app.company.name || '—'}</dd>
          <dt>EIN</dt><dd>{app.company.ein || '—'}</dd>
          <dt>Bank</dt><dd>{app.bank.name || '—'}</dd>
          <dt>Routing</dt><dd>{app.bank.routing ? maskRouting(app.bank.routing) : '—'}</dd>
          <dt>Account</dt><dd>{app.bank.accountLast4 ? maskAccount(app.bank.accountLast4) : '—'}</dd>
        </dl>
      </section>

      <section className="card">
        <h2><PenIcon width={18} height={18} /> Agreements</h2>
        <ul className="checklist">
          <li className={app.agreements.company.signed ? 'is-done' : ''}>
            <span className="checklist__icon">{app.agreements.company.signed ? <CheckIcon width={14} height={14} /> : '○'}</span>
            Company Agreement — {app.agreements.company.signed ? `signed ${formatDateTime(app.agreements.company.signedAt)}` : 'not signed'}
          </li>
          <li className={app.agreements.lease.signed ? 'is-done' : ''}>
            <span className="checklist__icon">{app.agreements.lease.signed ? <CheckIcon width={14} height={14} /> : '○'}</span>
            Lease Agreement — {app.agreements.lease.signed ? `signed ${formatDateTime(app.agreements.lease.signedAt)}` : 'not signed'}
          </li>
        </ul>
      </section>
    </div>
  );
}
