'use client';
import { useActionState } from 'react';
import { submitContact, type ContactState } from './actions';

const initial: ContactState = { status: 'idle', errors: {}, values: {} };

export function ContactForm({ locations }: { locations: { slug: string; city: string }[] }) {
  const [state, action, pending] = useActionState(submitContact, initial);

  if (state.status === 'received') {
    return (
      <div className="notice" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <h2 style={{ fontSize: '1.5rem' }}>Thank you, {state.name}.</h2>
        <p style={{ margin: 0 }}>
          Your message passed every check. This is a demonstration site, so it was not sent to anyone.
        </p>
      </div>
    );
  }

  const err = state.errors;
  const field = (name: keyof ContactState['errors']) => ({
    'aria-invalid': err[name] ? true : undefined,
    'aria-describedby': err[name] ? `${name}-error` : undefined,
  });

  return (
    <form action={action} className="form" noValidate aria-describedby="form-note">
      {state.status === 'invalid' ? (
        <p className="notice" role="alert" style={{ margin: 0 }}>
          Some fields need another look. Each one says what to change.
        </p>
      ) : null}
      <div className="field">
        <label htmlFor="name">Your name</label>
        <input id="name" name="name" autoComplete="name" required defaultValue={state.values.name} {...field('name')} />
        {err.name ? <span id="name-error" className="field__error">{err.name}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="email">E-mail address</label>
        <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state.values.email} {...field('email')} />
        {err.email ? <span id="email-error" className="field__error">{err.email}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="location">Location (optional)</label>
        <select id="location" name="location" defaultValue={state.values.location ?? ''}>
          <option value="">Any location</option>
          {locations.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.city}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="topic">What is it about?</label>
        <select id="topic" name="topic" required defaultValue={state.values.topic ?? ''} {...field('topic')}>
          <option value="" disabled>
            Choose one
          </option>
          {['Reservation', 'Private event', 'Press', 'Careers', 'Something else'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {err.topic ? <span id="topic-error" className="field__error">{err.topic}</span> : null}
      </div>
      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea id="message" name="message" required defaultValue={state.values.message} {...field('message')} />
        {err.message ? <span id="message-error" className="field__error">{err.message}</span> : null}
      </div>
      <div className="trap" aria-hidden="true">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? 'Sending' : 'Send message'}
        </button>
      </div>
      <p id="form-note" className="privacy">
        We use your details only to answer this message and delete them after ninety days. This demonstration site
        does not send or store messages.
      </p>
    </form>
  );
}
