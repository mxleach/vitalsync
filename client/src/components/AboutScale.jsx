import { useTracker } from '@/hooks/useTracker';

const NRS_RESEARCH = 'https://pubmed.ncbi.nlm.nih.gov/21621130/';
const DVPRS_SITE = 'https://dvcipm.usuhs.edu/dvprs';
const MANKOSKI = 'https://www.painscale.com/article/mankoski-pain-scale';

function SourceLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export default function AboutScale() {
  const { state, dispatch } = useTracker();
  const usesMedicine = state.settings.captionSet === 'medicine';
  const switchSet = () =>
    dispatch({
      type: 'settingsChanged',
      changes: { captionSet: usesMedicine ? 'function' : 'medicine' },
    });

  return (
    <section className="about">
      <h2>Why this pain scale</h2>
      <p>
        The 0 to 10 part is the question you’ve probably heard at the doctor’s office.
        It’s called the <SourceLink href={NRS_RESEARCH}>numeric rating scale</SourceLink>.
        I went with it because it’s quick to log on a bad day, and doctors already know
        how to read it.
      </p>
      <p>
        The catch is that my 6 might not be your 6. So every number here comes with a line
        about what you can still do. That idea comes from the{' '}
        <SourceLink href={DVPRS_SITE}>Defense and Veterans Pain Rating Scale</SourceLink>,
        which was made for military and veteran health care.
      </p>
      <p>
        I also looked at face charts, word-only scales and marking a spot on a line. This
        mix was the best fit: fast to use, and a number still means the same thing a month
        later.
      </p>
      <p>
        If it doesn’t fit you, rewrite any level under Level captions. Or if you want
        something more detailed, try the version built around medicine. It asks what it
        takes to get relief, an idea from the{' '}
        <SourceLink href={MANKOSKI}>Mankoski Pain Scale</SourceLink>, which Andrea
        Mankoski made to explain her own chronic pain.
      </p>
      <div className="actions">
        <button className="button" onClick={switchSet}>
          {usesMedicine ? 'Go back to what I can do' : 'Try the medicine version'}
        </button>
      </div>
      <p className="muted">
        The captions are written for this app. It’s not the official veterans or Mankoski
        scale, and it’s not a medical test.
      </p>
    </section>
  );
}
