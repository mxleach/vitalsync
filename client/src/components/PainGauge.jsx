import { useTracker } from '@/hooks/useTracker';
import SeverityBar from './SeverityBar';
import SeverityDial from './SeverityDial';

export default function PainGauge(props) {
  const { state, dispatch } = useTracker();
  const isBar = state.settings.gauge === 'bar';
  const Gauge = isBar ? SeverityBar : SeverityDial;
  const other = isBar ? 'dial' : 'bar';

  return (
    <div className="gauge">
      <Gauge {...props} />
      <button
        className="gauge-switch"
        aria-label={`Switch to the ${other}`}
        title={`Switch to the ${other}`}
        onClick={() => dispatch({ type: 'settingsChanged', changes: { gauge: other } })}
      >
        <i className={`gauge-icon icon-${other}`} />
      </button>
    </div>
  );
}
