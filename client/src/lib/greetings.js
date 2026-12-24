const GREETINGS = [
  () => 'How are you holding up?',
  (name) => (name ? `How are you doing, ${name}?` : 'How are you doing?'),
  () => 'Checking in. How’s the pain?',
];

// Starts somewhere different each time the app opens, then takes turns.
let turn = Math.floor(Math.random() * GREETINGS.length);

export function nextGreeting(fullName = '') {
  turn = (turn + 1) % GREETINGS.length;
  return GREETINGS[turn](fullName.trim().split(/\s+/)[0]);
}
