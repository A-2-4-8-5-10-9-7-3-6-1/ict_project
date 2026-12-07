"use client";

// Scope: the agreed scope of the work (opportunities.scope).
// The engineer needs this before starting (see the ready-to-build checklist).

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/assessment";
import {
  errorTextClass,
  greyTextClass,
  saveButtonClass,
  sectionClass,
  sectionTitleClass,
  successTextClass,
  textareaClass,
} from "./styles";

export function ScopeEditor({
  requestRef,
  savedScope,
  onSaved,
}: {
  requestRef: string;
  savedScope: string | null;
  onSaved: () => Promise<void>;
}) {
  const [scope, setScope] = useState(savedScope ?? "");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    setIsSaving(true);

    const supabase = createClient();
    const trimmed = scope.trim();
    const { data, error } = await supabase
      .from("opportunities")
      .update({ scope: trimmed === "" ? null : trimmed }) // empty = no scope
      .eq("ref", requestRef)
      .select("ref");
    setIsSaving(false);

    if (error) {
      setError(friendlyError(error));
      return;
    }
    // No rows back = row-level security did not allow the update
    if (!data || data.length === 0) {
      setError(friendlyError({ code: "42501", message: "No rows updated" }));
      return;
    }
    setMessage("Scope saved.");
    await onSaved();
  };

  return (
    <section aria-labelledby="scope-title" className={sectionClass}>
      <div>
        <h2 id="scope-title" className={sectionTitleClass}>
          Scope
        </h2>
        <p className={greyTextClass}>What will be built, in plain words.</p>
      </div>
      <textarea
        id="scope"
        aria-labelledby="scope-title"
        className={textareaClass}
        value={scope}
        onChange={(e) => setScope(e.target.value)}
      />
      {error && <p className={errorTextClass}>{error}</p>}
      {message && <p className={successTextClass}>{message}</p>}
      <div>
        <button type="button" className={saveButtonClass} onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save scope"}
        </button>
      </div>
    </section>
  );
}
