"use client";

import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { RuleError, replyToQuestion } from "@/lib/store/actions";
import { errorTextClass, inputClass, labelClass, primaryButtonClass } from "./styles";

export function ReplyForm({ requestRef }: { requestRef: string }) {
  const { run, me } = useStore();
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    try {
      run((d) => replyToQuestion(d, me.person.id, requestRef, reply, new Date()));
      setReply("");
      setError(null);
    } catch (err) {
      setError(err instanceof RuleError ? err.message : "Your reply was not sent. Please try again.");
    }
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-2">
      <label htmlFor="reply" className={labelClass}>Your reply</label>
      <textarea id="reply" value={reply} onChange={(e) => setReply(e.target.value)} aria-invalid={!!error}
        aria-describedby={error ? "reply-error" : undefined} placeholder="Type your answer" className={`${inputClass} min-h-24`} />
      {error && <p id="reply-error" role="alert" className={errorTextClass}>{error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className={primaryButtonClass}>Send reply</button>
        <p className="text-sm text-[#4A4A4A]">Next: we&apos;ll carry on with the review when you reply.</p>
      </div>
    </form>
  );
}
