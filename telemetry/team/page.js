// A team's public page (telemetry/team/?n=13115): fills the page from the
// server. Everything a team typed goes in as text, never as HTML, and links
// must be https (the server checks too).
'use strict';

const api = 'https://sqjxfmsxrrudseajzide.supabase.co/functions/v1/api';
const main = document.querySelector('main');
const heading = document.querySelector('h1');

function el(tag, text, className) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (className) e.className = className;
  return e;
}

/** "Sat, Jan 23" from "2027-01-23", the same day everywhere. */
function day(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
}

function section(title, ...children) {
  const s = el('section');
  s.append(el('h2', title), ...children);
  return s;
}

function rows(items) {
  const list = el('ul', null, 'rows');
  for (const [name, detail] of items) {
    const li = el('li');
    li.append(el('strong', name), el('span', detail));
    list.append(li);
  }
  return list;
}

function plural(n, one, many) {
  return `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
}

function show(page) {
  const { team, meets, outreach } = page;
  document.title = `${team.number} ${team.name}`;
  heading.textContent = team.name;
  const place = [team.city, team.stateProv].filter(Boolean).join(', ');
  const parts = [el('p', `FTC Team ${team.number}${place ? ` · ${place}` : ''}`, 'lede')];
  if (page.about) parts.push(el('p', page.about, 'about'));
  const links = page.links.filter((l) => l.url.startsWith('https://'));
  if (links.length) {
    const nav = el('nav', null, 'links');
    nav.setAttribute('aria-label', `${team.name} links`);
    for (const l of links) {
      const a = el('a', l.label);
      a.href = l.url;
      a.rel = 'noopener nofollow ugc';
      a.title = new URL(l.url).hostname;
      nav.append(a);
    }
    parts.push(nav);
  }
  if (meets.next.length) {
    parts.push(section('Next meets', rows(meets.next.map((m) => [
      m.name, [day(m.date), m.venue, m.city].filter(Boolean).join(' · '),
    ]))));
  }
  if (meets.played.length) {
    parts.push(section(`${page.season}-${String(page.season + 1).slice(2)} results`, rows([...meets.played].reverse().map((m) => [
      m.name,
      [
        m.date && day(m.date),
        m.rank && `Ranked ${m.rank} of ${m.teams}`,
        m.rank && `${m.wins}-${m.losses}-${m.ties}`,
      ].filter(Boolean).join(' · '),
    ]))));
  }
  if (outreach && outreach.events > 0) {
    const hours = Math.round(outreach.minutes / 60);
    parts.push(section('Outreach this season', rows([
      [plural(outreach.events, 'event', 'events'), [
        outreach.peopleReached && `${plural(outreach.peopleReached, 'person', 'people')} reached`,
        hours && plural(hours, 'hour', 'hours'),
      ].filter(Boolean).join(' · ')],
    ])));
  }
  const note = el('p', 'Written by the team. ', 'back');
  const report = el('a', 'Report this page');
  report.href = `mailto:${main.dataset.email}?subject=${encodeURIComponent(`Team ${team.number}'s public page`)}`;
  note.append(report);
  parts.push(note);
  main.replaceChildren(...parts);
}

function problem(title, text) {
  heading.textContent = title;
  main.replaceChildren(el('p', text, 'lede'));
}

const number = new URLSearchParams(location.search).get('n') ?? '';
if (!/^[1-9]\d{0,4}$/.test(number)) {
  problem('Which team?', 'This link is missing its team number. Ask the team for a new one.');
} else {
  fetch(`${api}/public/teams/${number}/page`)
    .then(async (res) => {
      const body = await res.json();
      if (res.ok) return show(body);
      if (res.status === 404) return problem(`Team ${number}`, "This team doesn't have a public page right now.");
      problem('Try again later', body.error ?? "The page couldn't load.");
    })
    .catch(() => problem("Couldn't load the page", 'Check your connection, then reload.'));
}
