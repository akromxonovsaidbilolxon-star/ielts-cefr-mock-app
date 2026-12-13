import { useState } from 'react';
import { TextInput } from './Field';

/**
 * Collects a sensitive number (SSN or bank account). The full number is kept
 * only in this input's local state and is never passed up. The parent only
 * receives the last 4 digits, and that is all that gets saved.
 */
export function SecureDigitsInput({
  kind,
  last4,
  invalid,
  onCommit,
}: {
  kind: 'ssn' | 'account';
  last4: string;
  invalid?: boolean;
  onCommit: (last4: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const minDigits = kind === 'ssn' ? 9 : 4;
  const maxDigits = kind === 'ssn' ? 9 : 17;

  function commit() {
    const digits = draft.replace(/\D/g, '');
    if (digits.length >= minDigits) {
      onCommit(digits.slice(-4));
      setDraft('');
    }
  }

  const masked = last4
    ? kind === 'ssn'
      ? `•••-••-${last4}`
      : `•••• •••• ${last4}`
    : '';

  return (
    <TextInput
      invalid={invalid}
      type="password"
      inputMode="numeric"
      autoComplete="off"
      maxLength={maxDigits + 3}
      value={draft}
      placeholder={masked || (kind === 'ssn' ? '9 digits' : 'Account number')}
      onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, maxDigits))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
        }
      }}
    />
  );
}
