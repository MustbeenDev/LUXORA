import { useState } from 'react';
import { CircleAlert, CircleCheck, LoaderCircle, Send } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { CONTACT_TOPICS } from '../../data/siteConfig';
import { useAuth } from '../../hooks/useAuth';
import { sendMessage } from '../../services/contentService';
import { getTopic } from '../../utils/messages';
import { isValidEmail, isValidPhone } from '../../utils/validation';
import { FieldError, SelectField, TextField } from '../checkout/FormFields';

const MAX_MESSAGE = 1000;
const FIELD_ORDER = ['name', 'email', 'phone', 'topic', 'orderNumber', 'message'];

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Please enter your name.';
  if (!form.email.trim()) errors.email = 'Please enter your email address.';
  else if (!isValidEmail(form.email)) errors.email = 'Please enter a valid email address.';
  if (!isValidPhone(form.phone)) errors.phone = 'Please enter a valid phone number.';
  if (!form.topic) errors.topic = 'Please choose a topic.';
  if (getTopic(form.topic)?.needsOrder && !form.orderNumber.trim()) {
    errors.orderNumber = 'Please enter your order number, e.g. LX-1234567.';
  }
  if (form.message.trim().length < 10) errors.message = 'Please write a few more words (at least 10 characters).';
  return errors;
}

/**
 * Contact form with validation. Pre-fills from the signed-in user and from
 * links like /contact?topic=order&order=LX-1234567. Messages are saved on the server
 * and appear in Admin → Messages.
 */
export default function ContactForm() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const topicParam = searchParams.get('topic');

  const [form, setForm] = useState(() => ({
    name: user ? `${user.firstName} ${user.lastName}`.trim() : '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    topic: getTopic(topicParam) ? topicParam : '',
    orderNumber: searchParams.get('order') ?? '',
    message: '',
  }));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'sending' | 'sent'
  const [sendError, setSendError] = useState('');

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const showErrors = (nextErrors) => {
    setErrors(nextErrors);
    const firstError = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstError) document.getElementById(`contact-${firstError}`)?.focus();
    return Boolean(firstError);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === 'sending' || showErrors(validate(form))) return;

    setStatus('sending');
    setSendError('');
    try {
      await sendMessage(form);
      setStatus('sent');
    } catch (error) {
      // The server checks the form again; its messages use the same field names.
      if (!showErrors(error.fields ?? {})) setSendError(error.message);
      setStatus('idle');
    }
  };

  const startOver = () => {
    setForm((prev) => ({ ...prev, topic: '', orderNumber: '', message: '' }));
    setStatus('idle');
  };

  if (status === 'sent') {
    return (
      <div role="status" className="flex flex-col items-center rounded-md border border-olive/30 bg-olive/10 px-6 py-12 text-center">
        <CircleCheck className="h-12 w-12 text-olive" strokeWidth={1.5} />
        <h3 className="mt-4 font-serif text-[26px] text-ink">Message sent</h3>
        <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-muted">
          Thanks, {form.name.split(' ')[0]}! We’ve received your message and will reply to{' '}
          <span className="font-semibold text-ink">{form.email}</span> within 24 hours.
        </p>
        <button
          type="button"
          onClick={startOver}
          className="mt-6 inline-flex h-11 items-center rounded-md border border-ink px-6 text-[13.5px] font-semibold text-ink hover:bg-ink hover:text-white"
        >
          Send another message
        </button>
      </div>
    );
  }

  const needsOrder = Boolean(getTopic(form.topic)?.needsOrder);
  const sending = status === 'sending';

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <TextField
        idPrefix="contact"
        name="name"
        label="Full name"
        autoComplete="name"
        value={form.name}
        onChange={(event) => update('name', event.target.value)}
        error={errors.name}
      />
      <TextField
        idPrefix="contact"
        name="email"
        type="email"
        label="Email address"
        autoComplete="email"
        value={form.email}
        onChange={(event) => update('email', event.target.value)}
        error={errors.email}
      />
      <TextField
        idPrefix="contact"
        name="phone"
        type="tel"
        label="Phone number"
        optional
        autoComplete="tel"
        placeholder="0300 1234567"
        value={form.phone}
        onChange={(event) => update('phone', event.target.value)}
        error={errors.phone}
      />
      <SelectField
        idPrefix="contact"
        name="topic"
        label="What is it about?"
        placeholder="Choose a topic"
        options={CONTACT_TOPICS}
        value={form.topic}
        onChange={(event) => update('topic', event.target.value)}
        error={errors.topic}
      />

      {needsOrder && (
        <TextField
          idPrefix="contact"
          name="orderNumber"
          label="Order number"
          placeholder="LX-1234567"
          className="sm:col-span-2"
          value={form.orderNumber}
          onChange={(event) => update('orderNumber', event.target.value)}
          error={errors.orderNumber}
        />
      )}

      <div className="sm:col-span-2">
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="contact-message" className="text-[12.5px] font-medium text-ink">
            Message
          </label>
          <span className="text-[11.5px] text-muted" aria-hidden="true">
            {form.message.length}/{MAX_MESSAGE}
          </span>
        </div>
        <textarea
          id="contact-message"
          rows={6}
          maxLength={MAX_MESSAGE}
          value={form.message}
          onChange={(event) => update('message', event.target.value)}
          placeholder="How can we help?"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'contact-message-error' : undefined}
          className={`w-full resize-y rounded-md border bg-card px-3 py-2.5 text-[13.5px] text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/20 ${
            errors.message ? 'border-gold' : 'border-line focus:border-gold'
          }`}
        />
        <FieldError id="contact-message-error" message={errors.message} />
      </div>

      {sendError && (
        <p role="alert" className="flex items-center gap-2 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13px] text-ink sm:col-span-2">
          <CircleAlert className="h-4 w-4 shrink-0 text-gold" />
          Your message wasn’t sent. {sendError}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-muted">We only use your details to reply to your message.</p>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ink px-7 text-[14px] font-semibold text-white hover:bg-olive disabled:cursor-wait disabled:opacity-80"
        >
          {sending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {sending ? 'Sending…' : 'Send Message'}
        </button>
      </div>
    </form>
  );
}