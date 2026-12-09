'use server';

export type ContactState = {
  status: 'idle' | 'invalid' | 'received';
  errors: Partial<Record<'name' | 'email' | 'topic' | 'message', string>>;
  values: Record<string, string>;
  name?: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOPICS = ['Reservation', 'Private event', 'Press', 'Careers', 'Something else'];

/**
 * Validates on the server (the browser's own checks are a convenience, not the gate). A filled trap field is
 * treated as received and dropped silently (gestion BU13). This demonstration site sends nothing: a real build
 * would hand the message to the client's mail provider here, with a copy to the agency (BU12).
 */
export async function submitContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  const v = (k: string) => String(form.get(k) ?? '').trim();
  const values = { name: v('name'), email: v('email'), location: v('location'), topic: v('topic'), message: v('message') };
  if (v('website')) return { status: 'received', errors: {}, values: {}, name: values.name };

  const errors: ContactState['errors'] = {};
  if (values.name.length < 2) errors.name = 'Tell us your name.';
  if (!EMAIL.test(values.email)) errors.email = 'Use an address like name@mail.example.';
  if (!TOPICS.includes(values.topic)) errors.topic = 'Choose what your message is about.';
  if (values.message.length < 10) errors.message = 'Write a little more, at least ten characters.';
  if (values.message.length > 4000) errors.message = 'Keep it under 4,000 characters.';

  if (Object.keys(errors).length) return { status: 'invalid', errors, values };
  return { status: 'received', errors: {}, values: {}, name: values.name };
}
