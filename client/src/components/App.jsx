import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { SharesProvider, useShares } from '@/hooks/useShares';
import { TrackerProvider, useTracker } from '@/hooks/useTracker';
import { useTheme } from '@/hooks/useTheme';
import { LOCAL_ONLY } from '@/lib/api';
import { dueCheckIns } from '@/lib/checkIns';
import { remindersForDay } from '@/lib/schedule';
import { dayKey } from '@/lib/time';
import { refreshDevice } from '@/lib/push';
import AuthPage from './AuthPage';
import Calendar from './Calendar';
import CheckInPrompt from './CheckInPrompt';
import ConfirmEmailBanner from './ConfirmEmailBanner';
import InvitePage from './InvitePage';
import LabelCheckInPrompt from './LabelCheckInPrompt';
import Medicines from './Medicines';
import PainLogger from './PainLogger';
import Settings from './Settings';
import SharedLog from './SharedLog';

const VIEWS = {
  log: 'Log',
  medicines: 'Medicines',
  calendar: 'Calendar',
  settings: 'Settings',
};

// Lets the widget open straight to a screen: /?view=medicines or /?label=kidney
function readLink(search = window.location.search) {
  const params = new URLSearchParams(search);
  return {
    view: params.get('view'),
    labelId: params.get('label'),
    invite: params.get('invite'),
    shareId: params.get('share'),
  };
}

function startingView(link) {
  if (link.invite) return 'invite';
  if (link.shareId) return 'calendar';
  return Object.hasOwn(VIEWS, link.view) ? link.view : 'log';
}

function Shell({ link, onInviteDone }) {
  const { user } = useAuth();
  const { state, now, toast, syncStatus } = useTracker();
  const { sharedWithMe } = useShares();
  useTheme(state.settings.theme);
  const [view, setView] = useState(startingView(link));
  const [calendarDay, setCalendarDay] = useState(null);
  const [shareId, setShareId] = useState(link.shareId ?? null);
  const openShare = sharedWithMe.find((s) => s.id === shareId);
  const dueCount = remindersForDay(state, dayKey(now), now).filter(
    (r) => r.status === 'due',
  ).length;
  const checkIns = state.doses.filter((d) => d.nextCheckInAt && d.nextCheckInAt <= now);

  function navigate(next, day = null) {
    setCalendarDay(day);
    setView(next);
    window.scrollTo(0, 0);
  }

  function openSharedLog(id) {
    setShareId(id);
    navigate('calendar');
  }

  const userId = user?.id;
  useEffect(() => {
    // Notifications are extra. The app works the same if this fails.
    if (userId) refreshDevice().catch(() => {});
  }, [userId]);

  // Someone who only has an account to look in on another person shouldn't land on Log.
  const hasOwnEntries =
    state.painEntries.length + state.doses.length + state.periods.length > 0;
  const [hasChosenStart, setHasChosenStart] = useState(false);
  if (!hasChosenStart && sharedWithMe.length > 0) {
    setHasChosenStart(true);
    if (view === 'log' && !link.labelId && !hasOwnEntries) {
      setShareId(sharedWithMe[0].id);
      setView('calendar');
    }
  }

  return (
    <>
      <header>
        <span className="wordmark">VitalSync</span>
        {!user && !LOCAL_ONLY && (
          <div className="account-links">
            <button className="text-button" onClick={() => navigate('logIn')}>
              Log in
            </button>
            <button className="button primary" onClick={() => navigate('signUp')}>
              Sign up
            </button>
          </div>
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
        {view === 'calendar' && sharedWithMe.length > 0 && (
          <div className="label-picker" role="group" aria-label="Whose log">
            <button aria-pressed={!openShare} onClick={() => setShareId(null)}>
              Mine
            </button>
            {sharedWithMe.map((share) => (
              <button
                key={share.id}
                aria-pressed={share.id === shareId}
                onClick={() => setShareId(share.id)}
              >
                {share.name}
              </button>
            ))}
          </div>
        )}
        {view === 'calendar' &&
          (openShare ? (
            <SharedLog key={shareId} share={openShare} />
          ) : (
            <Calendar startDay={calendarDay} />
          ))}
        {view === 'settings' && (
          <Settings
            onSignUp={() => navigate('signUp')}
            onLogIn={() => navigate('logIn')}
            onOpenShare={openSharedLog}
          />
        )}
        {(view === 'signUp' || view === 'logIn') && (
          <AuthPage key={view} startWith={view} />
        )}
        {view === 'invite' && (
          <InvitePage
            token={link.invite}
            onAccepted={(id) => {
              onInviteDone();
              openSharedLog(id);
            }}
            onClose={() => {
              onInviteDone();
              navigate('log');
            }}
          />
        )}
      </main>
      <div className="toast" role="status" hidden={!toast}>
        {toast}
      </div>
    </>
  );
}

function Tracker() {
  const { user } = useAuth();
  const [link, setLink] = useState(() => readLink());

  // A tapped notification opens its page here if the app is already running.
  const [linkCount, setLinkCount] = useState(0);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    function follow({ data }) {
      if (data?.type !== 'open') return;
      setLink(readLink(new URL(data.url, window.location.origin).search));
      setLinkCount((count) => count + 1);
    }
    navigator.serviceWorker.addEventListener('message', follow);
    return () => navigator.serviceWorker.removeEventListener('message', follow);
  }, []);

  // Clean the address so a refresh doesn't reopen the same link. An invite stays until
  // it's used, in case the page reloads halfway through signing up.
  useEffect(() => {
    if (window.location.search && !link.invite)
      window.history.replaceState(null, '', window.location.pathname);
  }, [link]);

  return (
    <TrackerProvider key={user?.id ?? 'guest'} user={user}>
      <SharesProvider>
        <Shell key={linkCount} link={link} onInviteDone={() => setLink({})} />
      </SharesProvider>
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
