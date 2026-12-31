const $ = (id) => document.getElementById(id);
const form = $('form'), statusLine = $('status'), send = form.querySelector('button');

// The automation sleeps when nobody visits. Wake it once a real person starts using the page.
let awake;
const wake = () => { awake ||= fetch('/api/wake').catch(() => {}); };
for (const event of ['pointerdown', 'keydown', 'scroll', 'pointermove']) addEventListener(event, wake, { once: true, passive: true });

// Buying, renting, selling, investing
const tabs = [...document.querySelectorAll('[role=tab]')];
function choose(tab, focus) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => choose(tab));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    const to = step ? tabs[(i + step + tabs.length) % tabs.length] : e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs.at(-1) : null;
    if (to) { e.preventDefault(); choose(to, true); }
  });
});

// Links that start the message. They never replace something the visitor typed.
let starter = '';
for (const link of document.querySelectorAll('[data-start]')) link.addEventListener('click', () => {
  const box = $('message');
  if (!box.value.trim() || box.value === starter) { starter = link.dataset.start; box.value = starter; }
  setTimeout(() => { box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length); }, 60);
});

const checks = {
  message: (v) => starter && v === starter.trim() ? 'Finish the sentence with a place, a size or a budget.' : v.length < 10 ? 'Tell us a little more, at least a few words.' : '',
  name: (v) => v.length < 2 ? 'Enter your name so we know who to reply to.' : '',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address like name@example.com.',
};
function check(id) {
  const problem = checks[id]($(id).value.trim());
  $(id).setAttribute('aria-invalid', Boolean(problem));
  $(id + '-error').textContent = problem;
  return !problem;
}
for (const id of Object.keys(checks)) $(id).addEventListener('input', () => { if ($(id).getAttribute('aria-invalid') === 'true') check(id); });

const wants = { buy: 'Buy', rent: 'Rent', sell: 'Sell', invest: 'Invest' };
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function show(message, data) {
  $('room').hidden = true;
  $('reply').hidden = false;
  $('said').textContent = `"${message}"`;
  $('letter').replaceChildren(...data.reply.split(/\n+/).filter(Boolean).map((line) => Object.assign(document.createElement('p'), { textContent: line })));
  const u = data.understood || {};
  const facts = [['You want to', wants[u.intent]], ['Property', u.property_type], ['Place', u.location], ['Bedrooms', u.bedrooms === '0' ? '' : u.bedrooms], ['Budget', u.budget], ['When', u.timeline]].filter(([, v]) => v);
  $('facts').replaceChildren(...facts.map(([k, v]) => {
    const row = document.createElement('div');
    row.append(Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: capital(String(v)) }));
    return row;
  }));
  $('facts-title').hidden = !facts.length;
  $('reply').focus({ preventScroll: true });
  if ($('reply').getBoundingClientRect().top > innerHeight * .6 || $('reply').getBoundingClientRect().top < 0) $('reply').scrollIntoView();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = Object.keys(checks).filter((id) => !check(id));
  if (bad.length) { $(bad[0]).focus(); return; }
  const data = Object.fromEntries(new FormData(form));
  send.disabled = true;
  statusLine.textContent = 'Sending your message.';
  const slow = setTimeout(() => { statusLine.textContent = 'Still sending. This can take about 20 seconds.'; }, 4000);
  try {
    const res = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    const body = await res.json();
    if (!res.ok) throw Object.assign(new Error(), { shown: body.message });
    statusLine.textContent = 'Sent. Our reply is on this page.';
    show(data.message.trim(), body);
    $('message').value = '';
  } catch (error) {
    statusLine.textContent = error.shown || "Your message didn't go through, but it's still here. Try again, or call 0812 683 2604.";
  } finally { clearTimeout(slow); send.disabled = false; }
});
