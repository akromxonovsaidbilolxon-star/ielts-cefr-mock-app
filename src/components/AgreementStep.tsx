import { useState } from 'react';
import { Field, TextInput } from './Field';
import { SignaturePad } from './SignaturePad';
import { CheckIcon } from './Icons';
import type { Agreement } from '../lib/types';
import { formatDateTime } from '../lib/format';

export function AgreementStep({
  title,
  description,
  pdfPath,
  agreement,
  onSign,
  onUnsign,
  error,
  defaultName,
}: {
  title: string;
  description: string;
  pdfPath: string;
  agreement: Agreement;
  onSign: (a: Agreement) => void;
  onUnsign: () => void;
  error?: string;
  defaultName: string;
}) {
  const [read, setRead] = useState(false);
  const [name, setName] = useState(agreement.signerName || defaultName);
  const [sig, setSig] = useState<string | null>(agreement.signature);
  const [localErr, setLocalErr] = useState<string | null>(null);

  function sign() {
    if (!read) return setLocalErr('Open the document and confirm you have read it.');
    if (!name.trim()) return setLocalErr('Type your full legal name.');
    if (!sig) return setLocalErr('Draw your signature above.');
    setLocalErr(null);
    onSign({ signed: true, signerName: name.trim(), signature: sig, signedAt: new Date().toISOString() });
  }

  if (agreement.signed) {
    return (
      <div className="agreement agreement--signed">
        <div className="agreement__signed-head">
          <span className="badge badge--ok"><CheckIcon width={14} height={14} /> Signed</span>
          <span className="muted">{formatDateTime(agreement.signedAt)}</span>
        </div>
        <p>
          <strong>{title}</strong> signed by <strong>{agreement.signerName}</strong>.
        </p>
        {agreement.signature && <img className="sig-preview" src={agreement.signature} alt="Your signature" />}
        <div>
          <a className="btn btn--ghost btn--sm" href={pdfPath} target="_blank" rel="noreferrer">View document</a>
          <button className="btn btn--ghost btn--sm" onClick={onUnsign}>Sign again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="agreement">
      <h3>{title}</h3>
      <p className="muted">{description}</p>

      <div className="pdf-frame">
        <iframe src={pdfPath} title={title} />
      </div>
      <div className="pdf-actions">
        <a className="btn btn--ghost btn--sm" href={pdfPath} target="_blank" rel="noreferrer">Open in new tab</a>
        <label className="check">
          <input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} />
          <span>I have read this document in full.</span>
        </label>
      </div>

      <div className="grid-2">
        <Field label="Type your full legal name" required>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
      </div>
      <span className="field__label">Signature <span className="field__req">*</span></span>
      <SignaturePad initialValue={sig} onChange={setSig} />

      {(localErr || error) && <div className="alert alert--error" role="alert">{localErr ?? error}</div>}

      <div className="agreement__footer">
        <button className="btn btn--primary" onClick={sign}>Sign agreement</button>
      </div>
    </div>
  );
}
