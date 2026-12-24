import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

export default function ConfirmEmailBanner() {
  const { user, emailLinkResult } = useAuth();
  const [status, setStatus] = useState('');

  async function resend() {
    setStatus('Sending…');
    try {
      await api.resendConfirmation();
      setStatus('Sent. Check your spam folder if you don’t see it.');
    } catch (problem) {
      setStatus(problem.message);
    }
  }

  if (!user?.needsConfirmation) {
    return (
      emailLinkResult && (
        <p className="email-banner" role="status">
          {emailLinkResult}
        </p>
      )
    );
  }
  return (
    <div className="email-banner">
      <p role="status">
        {status ||
          emailLinkResult ||
          `Confirm your email with the link we sent to ${user.email}.`}
      </p>
      <button className="text-button" onClick={resend}>
        Send it again
      </button>
    </div>
  );
}
