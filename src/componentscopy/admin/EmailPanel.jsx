import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle, Mail, Send } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { fetchEmailStatus, sendTestEmail } from '../../services/emailService';
import { Panel } from './AdminUI';
import { adminButton } from './adminStyles';

const SENT_EMAILS = [
  ['Customers', 'Order confirmation, shipping, delivery and cancellation updates, payment and refund notes, welcome email, password reset and newsletter welcome.'],
  ['You', 'An alert for every new order and Contact message, sent to NOTIFY_EMAIL.'],
];

/** Admin → Settings: whether the store can send emails (set in server/.env), plus a test button. */
export default function EmailPanel() {
  const { user } = useAuth();
  const [status, setStatus] = useState(null); // { enabled, from, host, notifyEmail } or { error }
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }

  useEffect(() => {
    let active = true;
    fetchEmailStatus()
      .then((data) => active && setStatus(data))
      .catch((error) => active && setStatus({ error: error.message }));
    return () => {
      active = false;
    };
  }, []);

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      const { sent, to } = await sendTestEmail();
      setResult(
        sent
          ? { ok: true, text: `Test email sent to ${to}. Check your inbox — and the spam folder if it isn’t there.` }
          : { ok: false, text: 'Emails aren’t set up, so nothing was sent.' },
      );
    } catch (error) {
      setResult({ ok: false, text: error.message });
    }
    setTesting(false);
  };

  let body;
  if (!status) {
    body = (
      <div className="flex justify-center py-4" role="status" aria-label="Loading email settings">
        <LoaderCircle className="h-5 w-5 animate-spin text-muted" />
      </div>
    );
  } else if (status.error) {
    body = (
      <p role="alert" className="flex items-center gap-2 text-[13px] text-ink">
        <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
        Couldn’t check the email settings. {status.error}
      </p>
    );
  } else if (!status.enabled) {
    body = (
      <div className="rounded-md bg-gold/10 px-4 py-3.5 text-[13px] leading-relaxed text-ink">
        <p className="font-semibold">Emails aren’t set up yet</p>
        <p className="mt-1">
          Nothing is sent to customers for now — each email is shown in the server window instead. To send real emails, fill
          in <span className="font-mono text-[12px]">SMTP_HOST</span>, <span className="font-mono text-[12px]">SMTP_USER</span> and{' '}
          <span className="font-mono text-[12px]">SMTP_PASS</span> in <span className="font-mono text-[12px]">server/.env</span>{' '}
          (see .env.example) and restart the server.
        </p>
      </div>
    );
  } else {
    body = (
      <>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13.5px]">
          <dt className="text-muted">Sent from</dt>
          <dd className="min-w-0 break-all text-ink">{status.from}</dd>
          <dt className="text-muted">Mail server</dt>
          <dd className="min-w-0 break-all text-ink">{status.host}</dd>
          <dt className="text-muted">Alerts to</dt>
          <dd className="min-w-0 break-all text-ink">{status.notifyEmail || 'Off — set NOTIFY_EMAIL in server/.env'}</dd>
        </dl>
        <button type="button" onClick={runTest} disabled={testing} className={`${adminButton.secondary} mt-4`}>
          {testing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {testing ? 'Sending…' : `Send a test email to ${user?.email}`}
        </button>
        {result && (
          <p
            role={result.ok ? 'status' : 'alert'}
            className={`mt-3 flex items-start gap-2 text-[13px] leading-relaxed ${result.ok ? 'text-olive' : 'text-ink'}`}
          >
            {result.ok ? <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold" />}
            {result.text}
          </p>
        )}
      </>
    );
  }

  return (
    <Panel
      title="Emails"
      description="Set up in server/.env"
      action={<Mail className="h-4 w-4 text-gold" aria-hidden="true" />}
    >
      {body}
      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[12.5px] leading-relaxed">
        {SENT_EMAILS.map(([who, what]) => (
          <div key={who}>
            <dt className="inline font-medium text-ink">{who} get: </dt>
            <dd className="inline text-muted">{what}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}