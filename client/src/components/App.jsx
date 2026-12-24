import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { TrackerProvider, useTracker } from '@/hooks/useTracker';
import { useTheme } from '@/hooks/useTheme';
import { LOCAL_ONLY } from '@/lib/api';
import { dueCheckIns } from '@/lib/checkIns';
import { remindersForDay } from '@/lib/schedule';
import { dayKey } from '@/lib/time';
import AuthPage from './AuthPage';
import Calendar from './Calendar';
import CheckInPrompt from './CheckInPrompt';
import ConfirmEmailBanner from './ConfirmEmailBanner';
import LabelCheckInPrompt from './LabelCheckInPrompt';
import Medicines from './Medicines';
import PainLogger from './PainLogger';
import Settings from './Settings';

const VIEWS = {
  log: 'Log',
  medicines: 'Medicines',
  calendar: 'Calendar',
  settings: 'Settings',
};

// Lets the widget open straight to a screen: /?view=medicines or /?label=kidney
function readLink() {
  const params = new URLSearchParams(window.location.search);
  return { view: params.get('view'), labelId: params.get('label') };
}

function Shell({ link }) {
  const { user } = useAuth();
  const { state, dispatch, now, toast, syncStatus } = useTracker();
  useTheme(state.settings.theme);
  const [view, setView] = useState(Object.hasOwn(VIEWS, link.view) ? link.view : 'log');
  const dueCount = remindersForDay(state, dayKey(now), now).filter(
    (r) => r.status === 'due',
  ).length;
  const checkIns = state.doses.filter((d) => d.nextCheckInAt && d.nextCheckInAt <= now);

  function navigate(next) {
    setView(next);
    window.scrollTo(0, 0);
  }

  return (
    <>
      <header>
        <span className="wordmark">VitalSync</span>
        {!user && !LOCAL_ONLY && (
          <button className="text-button sign-up" onClick={() => navigate('account')}>
            Sign up
          </button>
        )}
        {syncStatus === 'offline' && user && <small className="offline">Offline</small>}
        <nav aria-label="Main">
          {Object.entries(VIEWS).map(([id, title]) => (
            <button
              key={id}
              aria-current={view === id ? 'page' : undefined}
              onClick={() => navigate(id)}
            >
              {title}
              {id === 'medicines' && dueCount > 0 && (
                <b aria-label={`${dueCount} due`}>{dueCount}</b>
              )}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <ConfirmEmailBanner />
        {state.isSample && (
          <p className="sample-note">
            These are sample entries.{' '}
            <button
              className="text-button"
              onClick={() => dispatch({ type: 'samplesCleared' })}
            >
              Clear and start mine
            </button>
          </p>
        )}
        {checkIns.map((dose) => (
          <CheckInPrompt key={dose.id} dose={dose} />
        ))}
        {dueCheckIns(state, now).map(({ label, askedAt }) => (
          <LabelCheckInPrompt
            key={`${label.id}-${askedAt}`}
            label={label}
            askedAt={askedAt}
          />
        ))}
        {view === 'log' && (
          <PainLogger initialLabelId={link.labelId} onNavigate={navigate} />
        )}
        {view === 'medicines' && <Medicines />}
        {view === 'calendar' && <Calendar />}
        {view === 'settings' && <Settings onSignUp={() => navigate('account')} />}
        {view === 'account' && <AuthPage />}
      </main>
      <div className="toast" role="status" hidden={!toast}>
        {toast}
      </div>
    </>
  );
}

function Tracker() {
  const { user } = useAuth();
  const [link] = useState(readLink);

  // Clean the address so a refresh doesn't reopen the same link.
  useEffect(() => {
    if (window.location.search)
      window.history.replaceState(null, '', window.location.pathname);
  }, []);

  return (
    <TrackerProvider key={user?.id ?? 'guest'} user={user}>
      <Shell link={link} />
    </TrackerProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Tracker />
    </AuthProvider>
  );
}
