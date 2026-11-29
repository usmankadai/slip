import { useEffect, useState } from 'react';
import { listAudit } from '../../storage/auditLog.ts';
import { AuditView, type AuditState } from './AuditView.tsx';

export function AuditScreen({
  pairKey,
  persisted,
}: {
  pairKey: string;
  persisted: boolean | null;
}) {
  const [state, setState] = useState<AuditState>({ status: 'loading' });
  useEffect(() => {
    let current = true;
    void listAudit(pairKey).then((entries) => {
      if (current) setState(entries === null ? { status: 'error' } : { status: 'ready', entries });
    });
    return () => {
      current = false;
    };
  }, [pairKey]);
  return <AuditView state={state} persisted={persisted} />;
}
