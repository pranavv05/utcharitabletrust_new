'use client';
import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {HandHeart, UsersRound, BookOpen, Handshake, Megaphone} from 'lucide-react';
import {contactTopics, initialContactTopic} from '@/lib/contact-links';
const turnstileKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, o: {sitekey: string; theme?: string}) => string;
      reset: (id?: string) => void;
    };
  }
}
const icons = [HandHeart, UsersRound, BookOpen, Handshake, Megaphone];
export function RequestForm({
  kind,
  initialSubject = '',
}: {
  kind: 'contact' | 'membership';
  initialSubject?: string;
}) {
  const [state, setState] = useState<{type: string; message: string} | null>(null);
  const [busy, setBusy] = useState(false);
  // Set at once on the first press, before the button has had time to grey out, so a double click sends once.
  const sending = useRef(false);
  const [subject, setSubject] = useState(initialContactTopic(initialSubject));
  const topic = contactTopics.find((t) => t.name === subject) || contactTopics[0];
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!turnstileKey || !widget.current) return;
    const mount = () => {
      if (widget.current && !widgetId.current && window.turnstile)
        widgetId.current = window.turnstile.render(widget.current, {sitekey: turnstileKey, theme: 'light'});
    };
    if (window.turnstile) {
      mount();
      return;
    }
    let script = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.dataset.turnstile = '1';
      document.head.appendChild(script);
    }
    script.addEventListener('load', mount);
    return () => script?.removeEventListener('load', mount);
  }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setState(null);
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    try {
      const r = await fetch('/api/requests', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...data, kind}),
      });
      const result = await r.json();
      setState({type: r.ok ? 'success' : 'error', message: result.message});
      if (r.ok) {
        form.reset();
        setSubject(initialContactTopic(initialSubject));
      }
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
    } catch {
      setState({
        type: 'error',
        message: 'We couldn’t send your request. Please try again or message the trust on WhatsApp.',
      });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <form className={'form-panel ' + (kind === 'contact' ? 'contact-reference-form' : '')} onSubmit={submit}>
      {kind === 'membership' ? (
        <>
          <h2>A little about you</h2>
          <p>Tell us how you would like to contribute. Our team will review your application.</p>
        </>
      ) : (
        <fieldset className="contact-topic-picker">
          <legend>How would you like to help?</legend>
          <div className="contact-topic-options">
            {contactTopics.map((t, i) => {
              const Icon = icons[i];
              return (
                <label className={subject === t.name ? 'selected' : ''} key={t.name}>
                  <input
                    type="radio"
                    name="subject"
                    value={t.name}
                    checked={subject === t.name}
                    onChange={() => setSubject(t.name)}
                  />
                  <Icon size={20} />
                  <span>{t.name}</span>
                </label>
              );
            })}
          </div>
          <p id="contact-topic-hint">{topic.hint}</p>
        </fieldset>
      )}
      <div className="form-grid">
        <label className="field">
          Full name
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            placeholder="Your full name"
          />
        </label>
        {kind === 'contact' ? (
          <>
            <label className="field">
              Phone (optional)
              <input
                name="phone"
                autoComplete="tel"
                type="tel"
                pattern="[+0-9 ()-]{10,18}"
                maxLength={18}
                placeholder="Your contact number"
              />
            </label>
            <label className="field full">
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="you@example.com"
              />
            </label>
          </>
        ) : (
          <>
            <label className="field">
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="you@example.com"
              />
            </label>
            <label className="field">
              Phone number
              <input
                name="phone"
                autoComplete="tel"
                type="tel"
                required
                pattern="[+0-9 ()-]{10,18}"
                maxLength={18}
                placeholder="Your contact number"
              />
            </label>
            <label className="field">
              Blood group (optional)
              <select name="blood_group">
                <option value="">Select blood group</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="field">
              City
              <input
                name="city"
                required
                maxLength={120}
                autoComplete="address-level2"
                placeholder="Your city"
              />
            </label>
            <label className="field">
              Address (optional)
              <input
                name="address"
                maxLength={400}
                autoComplete="street-address"
                placeholder="Your address"
              />
            </label>
          </>
        )}
        <label className="field full">
          {kind === 'membership' ? 'How would you like to help?' : 'Message'}
          <textarea
            name="message"
            required
            minLength={10}
            maxLength={3000}
            aria-describedby={kind === 'contact' ? 'contact-topic-hint' : undefined}
            placeholder={
              kind === 'membership'
                ? 'Share your interests, skills, or the time you can offer…'
                : topic.placeholder
            }
          />
        </label>
        <label className="honeypot" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {turnstileKey && <div ref={widget} className="turnstile-widget" />}
      {state && (
        <div className={`form-message ${state.type}`} role="status">
          {state.message}
        </div>
      )}
      <div className="contact-form-bottom">
        <button className="button" disabled={busy} type="submit">
          {busy ? 'Sending…' : kind === 'membership' ? 'Send membership application' : 'Send message'}
        </button>
        <p className="form-consent">
          We use your details to reply. See our{' '}
          <Link className="text-link" href="/privacy">
            privacy policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
