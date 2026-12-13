import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getDocumentUrl, rowToApplication } from '../lib/db';
import { LEGAL_DOCUMENTS, type Application, type ApplicationStatus, type FileMeta } from '../lib/types';
import { formatDateTime, maskAccount, maskRouting, maskSSN } from '../lib/format';
import { STATUS_LABELS, isApplicationComplete } from '../lib/validation';

interface Row {
  user_id: string;
  status: ApplicationStatus;
  review_note: string;
  submitted_at: string | null;
  updated_at: string;
  data: Partial<Application> | null;
  profiles: { email: string; full_name: string } | { email: string; full_name: string }[] | null;
}

function profileOf(row: Row): { email: string; full_name: string } {
  const p = row.profiles;
  if (Array.isArray(p)) return p[0] ?? { email: '', full_name: '' };
  return p ?? { email: '', full_name: '' };
}

const FILE_FIELDS: { label: string; get: (a: Application) => FileMeta | null }[] = [
  { label: 'SSN card', get: (a) => a.personal.ssnCard },
  { label: 'New CDL front', get: (a) => a.cdl.newCdlFront },
  { label: 'New CDL back', get: (a) => a.cdl.newCdlBack },
  { label: 'Old CDL front', get: (a) => a.cdl.oldCdlFront },
  { label: 'Old CDL back', get: (a) => a.cdl.oldCdlBack },
  { label: 'Work authorization', get: (a) => a.workAuth.document },
  { label: 'Medical certificate', get: (a) => a.medical.certificate },
];

export function Admin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'submitted' | 'draft'>('submitted');

  async function load() {
    const { data, error } = await supabase
      .from('applications')
      .select('user_id, status, review_note, submitted_at, updated_at, data, profiles(email, full_name)')
      .order('updated_at', { ascending: false });
    if (error) {
      setError(error.message);
      return;
    }
    setRows((data ?? []) as unknown as Row[]);
  }

  useEffect(() => {
    void load();
  }, []);

  const visible = useMemo(() => {
    if (!rows) return [];
    if (filter === 'all') return rows;
    return rows.filter((r) => (filter === 'submitted' ? r.status !== 'draft' : r.status === 'draft'));
  }, [rows, filter]);

  const current = rows?.find((r) => r.user_id === selected) ?? null;

  async function setStatus(userId: string, status: ApplicationStatus, note: string) {
    const { error } = await supabase
      .from('applications')
      .update({ status, review_note: note })
      .eq('user_id', userId);
    if (error) {
      setError(error.message);
      return;
    }
    await load();
  }

  if (error) return <div className="alert alert--error">{error}</div>;
  if (!rows) return <p className="muted">Loading applications…</p>;

  return (
    <div className="admin">
      <header className="page-head">
        <div>
          <h1>Owner dashboard</h1>
          <p className="muted">Driver applications and documents. Only you can see this page.</p>
        </div>
        <div className="filter-tabs">
          {(['submitted', 'draft', 'all'] as const).map((f) => (
            <button key={f} className={`btn btn--sm ${filter === f ? 'btn--primary' : 'btn--ghost'}`} onClick={() => setFilter(f)}>
              {f === 'submitted' ? 'Submitted' : f === 'draft' ? 'In progress' : 'All'}
            </button>
          ))}
        </div>
      </header>

      <div className="admin-grid">
        <section className="card admin-list">
          {visible.length === 0 && <p className="muted">No applications here yet.</p>}
          <ul>
            {visible.map((r) => {
              const p = profileOf(r);
              return (
                <li key={r.user_id}>
                  <button className={`admin-row ${selected === r.user_id ? 'is-active' : ''}`} onClick={() => setSelected(r.user_id)}>
                    <strong>{(r.data?.personal?.fullName as string) || p.full_name || p.email}</strong>
                    <small>{p.email}</small>
                    <span className={`badge ${r.status === 'draft' ? '' : 'badge--ok'}`}>{STATUS_LABELS[r.status]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card admin-detail">
          {!current ? (
            <p className="muted">Select an application to review it.</p>
          ) : (
            <Detail
              key={current.user_id}
              row={current}
              onStatus={(status, note) => setStatus(current.user_id, status, note)}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function Detail({
  row,
  onStatus,
}: {
  row: Row;
  onStatus: (status: ApplicationStatus, note: string) => Promise<void>;
}) {
  const app: Application = useMemo(
    () => rowToApplication(row.user_id, { user_id: row.user_id, data: row.data, status: row.status, review_note: row.review_note, submitted_at: row.submitted_at, updated_at: row.updated_at }),
    [row],
  );
  const p = profileOf(row);
  const [note, setNote] = useState(row.review_note ?? '');
  const [links, setLinks] = useState<Record<string, string | null>>({});
  const complete = isApplicationComplete(app);

  useEffect(() => {
    let active = true;
    (async () => {
      const entries = await Promise.all(
        FILE_FIELDS.map(async (f) => {
          const meta = f.get(app);
          return [f.label, meta ? await getDocumentUrl(meta.id) : null] as const;
        }),
      );
      if (active) setLinks(Object.fromEntries(entries));
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.user_id]);

  return (
    <div className="detail">
      <h2>{app.personal.fullName || p.full_name || p.email}</h2>
      <p className="muted">
        {p.email} · {STATUS_LABELS[row.status]}
        {row.submitted_at && ` · submitted ${formatDateTime(row.submitted_at)}`}
      </p>
      {!complete && <div className="alert alert--info">This application is missing some required information.</div>}

      <h3>Personal</h3>
      <dl className="kv">
        <dt>Date of birth</dt><dd>{app.personal.dob || '—'}</dd>
        <dt>Phone</dt><dd>{app.personal.phone || '—'}</dd>
        <dt>SSN</dt><dd>{app.personal.ssnLast4 ? maskSSN(app.personal.ssnLast4) : '—'}</dd>
      </dl>

      <h3>CDL & medical</h3>
      <dl className="kv">
        <dt>CDL number</dt><dd>{app.cdl.licenseNumber || '—'}</dd>
        <dt>Issuing state</dt><dd>{app.cdl.issuingState || '—'}</dd>
        <dt>CDL expires</dt><dd>{app.cdl.expiration || '—'}</dd>
        <dt>Work authorization</dt><dd>{app.workAuth.type || '—'}</dd>
        <dt>Medical expires</dt><dd>{app.medical.expiration || '—'}</dd>
      </dl>

      <h3>Company</h3>
      <dl className="kv">
        <dt>Name</dt><dd>{app.company.name || '—'}</dd>
        <dt>EIN</dt><dd>{app.company.ein || '—'}</dd>
        <dt>Address</dt><dd>{[app.company.address, app.company.address2, app.company.city, app.company.state, app.company.zip].filter(Boolean).join(', ') || '—'}</dd>
      </dl>

      <h3>Banking</h3>
      <dl className="kv">
        <dt>Bank</dt><dd>{app.bank.name || '—'}</dd>
        <dt>Routing</dt><dd>{app.bank.routing ? maskRouting(app.bank.routing) : '—'}</dd>
        <dt>Account</dt><dd>{app.bank.accountLast4 ? maskAccount(app.bank.accountLast4) : '—'}</dd>
      </dl>

      <h3>Documents</h3>
      <ul className="doc-links">
        {FILE_FIELDS.map((f) => {
          const meta = f.get(app);
          const url = links[f.label];
          return (
            <li key={f.label}>
              <span>{f.label}</span>
              {meta && url ? <a href={url} target="_blank" rel="noreferrer">{meta.name}</a> : <span className="muted">{meta ? 'loading…' : 'missing'}</span>}
            </li>
          );
        })}
      </ul>

      <h3>Agreements</h3>
      <ul className="doc-links">
        <li>
          <span>{LEGAL_DOCUMENTS.company.title}</span>
          {app.agreements.company.signed ? (
            <span>Signed by {app.agreements.company.signerName} · {formatDateTime(app.agreements.company.signedAt)}</span>
          ) : (
            <span className="muted">not signed</span>
          )}
        </li>
        <li>
          <span>{LEGAL_DOCUMENTS.lease.title}</span>
          {app.agreements.lease.signed ? (
            <span>Signed by {app.agreements.lease.signerName} · {formatDateTime(app.agreements.lease.signedAt)}</span>
          ) : (
            <span className="muted">not signed</span>
          )}
        </li>
      </ul>
      {app.agreements.company.signature && (
        <div className="sig-row">
          <span>Company signature</span>
          <img className="sig-preview" src={app.agreements.company.signature} alt="Company agreement signature" />
        </div>
      )}
      {app.agreements.lease.signature && (
        <div className="sig-row">
          <span>Lease signature</span>
          <img className="sig-preview" src={app.agreements.lease.signature} alt="Lease agreement signature" />
        </div>
      )}

      <h3>Review</h3>
      <textarea className="input input--area" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note to the driver (optional)" />
      <div className="review-actions">
        <button className="btn btn--primary btn--sm" onClick={() => void onStatus('approved', note)}>Approve</button>
        <button className="btn btn--ghost btn--sm" onClick={() => void onStatus('rejected', note)}>Request changes</button>
        <button className="btn btn--ghost btn--sm" onClick={() => void onStatus('in_review', note)}>Mark in review</button>
      </div>
    </div>
  );
}
