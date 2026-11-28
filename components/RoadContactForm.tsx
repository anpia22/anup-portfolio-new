"use client";

import { useState } from "react";
import { saveContactMessage, trackEvent } from "@/lib/firebase";

const TOPICS = ["Full-time role", "Full-stack web app", "CRM or dashboard", "Freelance project"];

export default function RoadContactForm() {
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState({ text: "", error: false });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const payload = {
      name: value("name"),
      email: value("email"),
      type: value("type"),
      message: value("message"),
    };

    if (!payload.name || payload.message.length < 10) {
      setStatus({ text: "Add your name and a message of at least 10 characters.", error: true });
      return;
    }

    setSending(true);
    setStatus({ text: "Sending…", error: false });
    const result = await saveContactMessage(payload);
    setSending(false);

    if (!result.success) {
      setStatus({ text: "Your message was not sent. Please try again or email me directly.", error: true });
      return;
    }
    form.reset();
    setStatus({ text: "Message sent. I'll get back to you soon.", error: false });
    trackEvent("generate_lead", { event_category: "contact", service_type: payload.type });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="name" placeholder="Name" aria-label="Name" autoComplete="name" required />
      <input name="email" type="email" placeholder="Email" aria-label="Email" autoComplete="email" required />
      <select name="type" aria-label="Topic">
        {TOPICS.map((topic) => (
          <option key={topic}>{topic}</option>
        ))}
      </select>
      <textarea name="message" placeholder="Message (10+ characters)" aria-label="Message" required minLength={10} />
      <button className="btn dark" type="submit" disabled={sending}>
        {sending ? "Sending…" : "Send message"}
      </button>
      <div id="msg" role="status" className={status.error ? "error" : undefined}>
        {status.text}
      </div>
    </form>
  );
}
