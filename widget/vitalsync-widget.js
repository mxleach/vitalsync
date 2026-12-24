// VitalSync widget for Scriptable, a free iPhone app that runs JavaScript widgets.
// Setup steps are in VitalSync, under Settings > iPhone widget.

const APP_URL = 'https://YOUR-APP.onrender.com';

const KEY_NAME = 'vitalsync-widget-key';
const CACHE_NAME = 'vitalsync-widget.json';
const TIMEOUT_SECONDS = 20; // the free server can be asleep, so fall back to the last copy
const REFRESH_MINUTES = 20;

const MINUTE = 60 * 1000;
const TEXT = Color.dynamic(new Color('#16181d'), new Color('#eeeff2'));
const MUTED = Color.dynamic(new Color('#5d626c'), new Color('#a2a7b1'));
const GROUND = Color.dynamic(new Color('#ffffff'), new Color('#121316'));

// ---- Data ----

async function askForKey() {
  const alert = new Alert();
  alert.title = 'Connect VitalSync';
  alert.message =
    'In VitalSync, open Settings, then iPhone widget. Make a key and paste it here.';
  alert.addSecureTextField('Widget key');
  alert.addAction('Connect');
  alert.addCancelAction('Cancel');
  if ((await alert.present()) === 0)
    Keychain.set(KEY_NAME, alert.textFieldValue(0).trim());
}

async function loadSummary() {
  const files = FileManager.local();
  const cachePath = files.joinPath(files.cacheDirectory(), CACHE_NAME);
  const request = new Request(`${APP_URL}/api/widget/summary`);
  request.headers = { Authorization: `Bearer ${Keychain.get(KEY_NAME)}` };
  request.timeoutInterval = TIMEOUT_SECONDS;

  try {
    const summary = await request.loadJSON();
    if (request.response.statusCode === 401)
      return { error: 'Key expired. Run the script to reconnect.' };
    if (request.response.statusCode !== 200) throw new Error('Server error');
    files.writeString(cachePath, JSON.stringify(summary));
    return summary;
  } catch (error) {
    if (files.fileExists(cachePath)) return JSON.parse(files.readString(cachePath));
    return { error: 'Can’t reach VitalSync yet.' };
  }
}

// ---- Logic ----

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function nextMedicine({ medicines, doses }, now) {
  const handled = new Set(doses.map((d) => `${d.medicineId}|${d.slot}`));
  const upcoming = [];
  for (const offset of [0, 1]) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    for (const medicine of medicines) {
      if (!medicine.days.includes(day.getDay())) continue;
      for (const time of medicine.times) {
        const [hours, minutes] = time.split(':').map(Number);
        const at = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          hours,
          minutes,
        );
        if (
          handled.has(`${medicine.id}|${dayKey(day)}|${time}`) ||
          at.getTime() < medicine.createdAt
        )
          continue;
        upcoming.push({ name: medicine.name, dosage: medicine.dosage, at });
      }
    }
  }
  return upcoming.sort((a, b) => a.at - b.at)[0];
}

const LEVEL_COLORS = [
  [0, [79, 174, 106]],
  [3, [189, 211, 92]],
  [5, [245, 207, 71]],
  [7, [238, 139, 58]],
  [10, [179, 38, 30]],
];

// Green at 0, yellow in the middle, red at 10, the same as the app.
function levelShade(level) {
  const next = Math.max(
    1,
    LEVEL_COLORS.findIndex(([at]) => at >= level),
  );
  const [low, from] = LEVEL_COLORS[next - 1];
  const [high, to] = LEVEL_COLORS[next];
  const rgb = from.map((c, i) => c + ((to[i] - c) * (level - low)) / (high - low));
  const isLight = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 140;
  return {
    background: new Color(`#${rgb.map((c) => pad(Math.round(c).toString(16))).join('')}`),
    ink: new Color(isLight ? '#16181d' : '#ffffff'),
  };
}

// ---- Drawing ----

function addText(
  stack,
  text,
  { size = 13, weight = 'regular', color = TEXT, lines = 1 } = {},
) {
  const item = stack.addText(String(text));
  item.font = Font[`${weight}SystemFont`](size);
  item.textColor = color;
  item.lineLimit = lines;
  item.minimumScaleFactor = 0.7;
  return item;
}

function addLastLevel(parent, { lastEntry, labels }) {
  const tile = parent.addStack();
  tile.layoutVertically();
  tile.cornerRadius = 10;
  tile.setPadding(8, 12, 8, 12);

  if (!lastEntry) {
    addText(tile, 'Nothing logged yet', { size: 15, weight: 'semibold', lines: 2 });
    return;
  }
  const label = labels.find((l) => l.id === lastEntry.labelId);
  const fallback = lastEntry.level === 0 ? 'No pain' : 'Pain';
  const { background, ink } = levelShade(lastEntry.level);
  tile.backgroundColor = background;
  addText(tile, lastEntry.level, { size: 40, weight: 'bold', color: ink });
  addText(tile, label ? label.name : fallback, { weight: 'semibold', color: ink });
  const ago = tile.addDate(new Date(lastEntry.at));
  ago.applyRelativeStyle();
  ago.font = Font.regularSystemFont(11);
  ago.textColor = ink;
  ago.lineLimit = 1;
}

function addNextMedicine(parent, summary, now) {
  const next = nextMedicine(summary, now);
  const stack = parent.addStack();
  stack.layoutVertically();
  stack.url = `${APP_URL}/?view=medicines`;
  if (!next) {
    addText(stack, 'No medicines due', { color: MUTED });
    return;
  }
  const isDue = next.at <= now;
  const time = next.at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  addText(stack, isDue ? `Due since ${time}` : `Next at ${time}`, {
    size: 12,
    color: isDue ? Color.red() : MUTED,
  });
  addText(stack, next.name, { size: 15, weight: 'semibold' });
}

// Tapping a label in the medium widget opens the app ready to log it.
function addLabelLinks(parent, labels) {
  for (const label of labels.slice(0, 3)) {
    const row = parent.addStack();
    row.centerAlignContent();
    row.spacing = 7;
    row.url = `${APP_URL}/?label=${encodeURIComponent(label.id)}`;
    const dot = row.addStack();
    dot.size = new Size(11, 11);
    dot.cornerRadius = 3;
    dot.backgroundColor = new Color(label.color);
    addText(row, `Log ${label.name}`, { size: 14, weight: 'medium' });
    parent.addSpacer(5);
  }
}

function buildWidget(summary, family, now) {
  const widget = new ListWidget();
  widget.backgroundColor = GROUND;
  widget.setPadding(12, 12, 12, 12);
  widget.url = APP_URL;
  widget.refreshAfterDate = new Date(now.getTime() + REFRESH_MINUTES * MINUTE);

  if (summary.error) {
    addText(widget, 'VitalSync', { weight: 'bold' });
    addText(widget, summary.error, { color: MUTED, lines: 4 });
    return widget;
  }

  if (family === 'small') {
    addLastLevel(widget, summary);
    widget.addSpacer();
    addNextMedicine(widget, summary, now);
    return widget;
  }

  const columns = widget.addStack();
  columns.spacing = 16;
  const left = columns.addStack();
  left.layoutVertically();
  addLastLevel(left, summary);
  const right = columns.addStack();
  right.layoutVertically();
  addLabelLinks(right, summary.labels);
  right.addSpacer(4);
  addNextMedicine(right, summary, now);
  return widget;
}

// ---- Run ----

if (config.runsInApp && !Keychain.contains(KEY_NAME)) await askForKey();

const summary = Keychain.contains(KEY_NAME)
  ? await loadSummary()
  : { error: 'Open Scriptable and run this script to connect.' };

// A bad key is forgotten, so running the script again asks for a new one.
if (config.runsInApp && summary.error && summary.error.startsWith('Key expired'))
  Keychain.remove(KEY_NAME);

const widget = buildWidget(summary, config.widgetFamily || 'medium', new Date());
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
