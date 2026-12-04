"use client";

// Section 4: the agreed scope of the work (opportunities.scope).
// The engineer needs this before starting (see the ready-to-build checklist).

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { friendlyError, textareaClass } from "@/lib/assessment";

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
    <Card>
      <CardHeader>
        <CardTitle>Scope</CardTitle>
        <CardDescription>What will be built, in plain words.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Label htmlFor="scope" className="sr-only">
          Scope
        </Label>
        <textarea
          id="scope"
          className={textareaClass}
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
        {message && <p className="text-sm text-green-600">{message}</p>}
        <div>
          <Button type="button" onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save scope"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
