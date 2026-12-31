// Log in, sign up, forgotten password and choosing a new password. Routes:
//   #/login   #/signup   #/login/forgot   #/login/reset (opened from the password-reset email)
import { sayer } from '../mascot.js';
import { h } from '../util.js';
import { configured, client, currentUser, logIn, signUp, resendConfirm, sendReset, setPassword, linkError } from '../auth.js';
import { working } from '../fx.js';
import { next, hasProgress } from '../gate.js';

function field(label, attrs) {
  const input = h('input', { class: 'auth-in', ...attrs });
  return [h('label', { class: 'auth-l' }, h('span', null, label), input), input];
}

const RESEND_WAIT = 60;   // seconds: the server sends one email a minute to the same address

/** After signing up: where the link went, and a button to send it again. */
function confirmBox(email) {
  const err = h('div', { class: 'auth-err', role: 'alert' }), ok = h('div', { class: 'auth-ok', role: 'status' });
  const btn = h('button', { class: 'btn sec auth-go', type: 'button' });
  const countdown = () => {
    const until = Date.now() + RESEND_WAIT * 1000;
    const tick = () => {
      const left = Math.ceil((until - Date.now()) / 1000);
      btn.disabled = left > 0;
      btn.textContent = left > 0 ? `Send again in ${left} s` : 'Send again';
      if (left <= 0) clearInterval(timer);
    };
    const timer = setInterval(tick, 1000);
    tick();
  };
  btn.addEventListener('click', async () => {
    if (btn.getAttribute('aria-busy')) return;
    err.textContent = ''; ok.textContent = '';
    const w = working(btn);
    try { await resendConfirm(email); } catch (e) { err.textContent = e.message; w.fail(); return; }
    ok.textContent = 'We sent it again. Use the link in the newest email.';
    await w.done('Sent');
    countdown();
  });
  countdown();
  return [h('div', { class: 'auth-ok' }, `Almost done: we sent a link to ${email}. Open it to confirm your email, and you will be logged in.`),
    h('p', { class: 'small muted', style: { margin: 0 } }, 'Nothing there? Look in your spam folder, or send it again.'), err, ok, btn];
}

export async function render(main, args, opts = {}) {
  const mode = opts.mode || (args[0] === 'forgot' ? 'forgot' : args[0] === 'reset' ? 'reset' : 'login');
  const wrap = h('div', { class: 'auth' });
  main.append(wrap);
  const card = h('div', { class: 'auth-card' });
  wrap.append(card);
  card.append(h('a', { class: 'auth-brand', href: '#/' }, h('img', { src: 'img/logo.png?v=3', alt: '' }), h('span', null, 'Chess', h('b', null, 'ora'))));

  if (!configured()) {
    card.append(h('h1', null, 'Accounts are not set up yet'),
      h('p', { class: 'muted' }, 'The site owner has to add the Supabase project URL and key to js/config.js. Everything else on the site works without an account; your progress is kept in this browser.'),
      h('a', { class: 'btn', href: '#/' }, 'Back to the site'));
    return;
  }
  await client();
  const user = await currentUser();
  if (user && (mode === 'login' || mode === 'signup')) { location.hash = next(); return; }

  const err = h('div', { class: 'auth-err', role: 'alert' }, mode === 'login' ? linkError : '');
  const ok = h('div', { class: 'auth-ok', role: 'status' });
  const form = h('form', { class: 'auth-form', novalidate: true });
  const submit = h('button', { class: 'btn auth-go', type: 'submit' });
  // the knight stands on the card
  const hello = { signup: 'Hi! I’ll be your coach.', login: 'Good to see you again.' }[mode];
  const kn = hello ? sayer(hello, { size: 86 }) : null;
  if (kn) { card.classList.add('with-kn'); card.append(kn.el); }
  const busy = async (fn) => {
    err.textContent = ''; ok.textContent = '';
    if (submit.getAttribute('aria-busy')) return;
    const w = working(submit);
    try { await fn(); w.done('Done'); } catch (e) { err.textContent = e.message; w.fail(); kn?.say('Hm, not quite.', 'worried'); }
  };

  if (mode === 'signup') {
    card.append(h('h1', null, 'Create an account'), h('p', { class: 'muted' }, hasProgress() ? 'Chessora now needs an account. The progress already in this browser moves into it.' : 'You need one to use the app. It links your chess.com games and keeps your progress on every device.'));
    const [l1, name] = field('Name', { type: 'text', autocomplete: 'nickname', maxlength: 40, placeholder: 'What should we call you?' });
    const [l2, email] = field('Email', { type: 'email', autocomplete: 'email', required: true });
    const [l3, pw] = field('Password', { type: 'password', autocomplete: 'new-password', minlength: 8, required: true });
    const [l4, pw2] = field('Repeat the password', { type: 'password', autocomplete: 'new-password', required: true });
    submit.textContent = 'Sign up';
    form.append(l1, l2, l3, l4, err, ok, submit);
    form.addEventListener('submit', e => {
      e.preventDefault();
      busy(async () => {
        if (!/^\S+@\S+\.\S+$/.test(email.value)) throw new Error('Enter a valid email address.');
        if (pw.value.length < 8) throw new Error('Use at least 8 characters for the password.');
        if (pw.value !== pw2.value) throw new Error('The two passwords are not the same.');
        const r = await signUp(email.value.trim(), pw.value, name.value.trim());
        if (r.needsConfirm) {
          form.replaceChildren(...confirmBox(email.value.trim()));
        } else location.hash = next();
      });
    });
    card.append(form, h('p', { class: 'auth-alt' }, 'Already have an account? ', h('a', { href: '#/login' }, 'Log in')));
  } else if (mode === 'forgot') {
    card.append(h('h1', null, 'Forgot your password?'), h('p', { class: 'muted' }, 'We will email you a link to choose a new one.'));
    const [l1, email] = field('Email', { type: 'email', autocomplete: 'email', required: true });
    submit.textContent = 'Send the link';
    form.append(l1, err, ok, submit);
    form.addEventListener('submit', e => {
      e.preventDefault();
      busy(async () => { await sendReset(email.value.trim()); ok.textContent = 'If there is an account with that email, the link is on its way.'; });
    });
    card.append(form, h('p', { class: 'auth-alt' }, h('a', { href: '#/login' }, '← Back to log in')));
  } else if (mode === 'reset') {
    card.append(h('h1', null, 'Choose a new password'));
    if (!user) {
      card.append(h('p', { class: 'muted' }, 'This link has expired or was already used. Ask for a new one.'), h('a', { class: 'btn', href: '#/login/forgot' }, 'Send a new link'));
      return;
    }
    const [l1, pw] = field('New password', { type: 'password', autocomplete: 'new-password', minlength: 8, required: true });
    const [l2, pw2] = field('Repeat it', { type: 'password', autocomplete: 'new-password', required: true });
    submit.textContent = 'Save the password';
    form.append(l1, l2, err, ok, submit);
    form.addEventListener('submit', e => {
      e.preventDefault();
      busy(async () => {
        if (pw.value.length < 8) throw new Error('Use at least 8 characters.');
        if (pw.value !== pw2.value) throw new Error('The two passwords are not the same.');
        await setPassword(pw.value);
        location.hash = '#/profile';
      });
    });
    card.append(form);
  } else {
    card.append(h('h1', null, 'Log in'), h('p', { class: 'muted' }, 'Welcome back.'));
    const [l1, email] = field('Email', { type: 'email', autocomplete: 'email', required: true });
    const [l2, pw] = field('Password', { type: 'password', autocomplete: 'current-password', required: true });
    submit.textContent = 'Log in';
    form.append(l1, l2, h('a', { class: 'auth-forgot small', href: '#/login/forgot' }, 'Forgot your password?'), err, ok, submit);
    form.addEventListener('submit', e => {
      e.preventDefault();
      busy(async () => {
        if (!email.value || !pw.value) throw new Error('Enter your email and password.');
        await logIn(email.value.trim(), pw.value);
        location.hash = next();
      });
    });
    card.append(form, h('p', { class: 'auth-alt' }, 'New here? ', h('a', { href: '#/signup' }, 'Create an account')));
  }
  card.querySelector('input')?.focus();
}
