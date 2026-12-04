"use client";

// Data checks. Does the request use personal or financial data,
// and what is the status of the data protection impact assessment (DPIA)?
// These are NOT part of the score; they are a separate check.
//
// Rule: personal data = Yes and DPIA = "Not needed"  ->  DPIA becomes "Required".

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { DPIA_OPTIONS, applyDpiaRule, friendlyError } from "@/lib/assessment";
import {
  errorTextClass,
  saveButtonClass,
  sectionClass,
  sectionTitleClass,
  selectClass,
  successTextClass,
  warningBoxClass,
} from "./styles";
import type { Opportunity } from "./assessment-screen";

// The dropdowns work with text, the database with true / false / null.
// null means "not answered yet".
function toText(value: boolean | null) {
  if (value === true) return "yes";
  if (value === false) return "no";
  return "";
}
function toBoolean(text: string) {
  if (text === "yes") return true;
  if (text === "no") return false;
  return null;
}

export function DataChecks({
  opportunity,
  onSaved,
}: {
  opportunity: Opportunity;
  onSaved: () => Promise<void>;
}) {
  // Start from the values saved in the database
  const [personalData, setPersonalData] = useState(opportunity.personal_data);
  const [financialData, setFinancialData] = useState(opportunity.financial_data);
  const [dpiaStatus, setDpiaStatus] = useState(opportunity.dpia_status);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // When "Personal data" changes, apply the DPIA rule straight away,
  // so the user sees "Required" before saving.
  const handlePersonalDataChange = (text: string) => {
    const value = toBoolean(text);
    setPersonalData(value);
    setDpiaStatus(applyDpiaRule(value, dpiaStatus));
  };

  // Reasons why extra data checks are needed (empty list = no warning)
  const warnings: string[] = [];
  if (personalData === null || financialData === null)
    warnings.push("Personal and financial data have not both been answered yet.");
  if (personalData === true && dpiaStatus !== "Done")
    warnings.push(
      "The request uses personal data, so a data protection impact assessment (DPIA) must be done. If you accept it before the DPIA is done, it will be Paused until then.",
    );
  if (financialData === true)
    warnings.push("The request uses financial data, so extra data checks are needed.");

  const handleSave = async () => {
    setError(null);
    setMessage(null);
    setIsSaving(true);

    const supabase = createClient();
    // Apply the rule once more when saving, in case the DPIA dropdown was
    // changed back to "Not needed" after choosing Yes.
    const { data, error } = await supabase
      .from("opportunities")
      .update({
        personal_data: personalData,
        financial_data: financialData,
        dpia_status: applyDpiaRule(personalData, dpiaStatus),
      })
      .eq("ref", opportunity.ref)
      .select("ref"); // ask for the updated rows back, see below
    setIsSaving(false);

    if (error) {
      setError(friendlyError(error));
      return;
    }
    // Row-level security does not give an error when an update is not
    // allowed; it just updates nothing. So no rows back = not allowed.
    if (!data || data.length === 0) {
      setError(friendlyError({ code: "42501", message: "No rows updated" }));
      return;
    }
    setDpiaStatus(applyDpiaRule(personalData, dpiaStatus));
    setMessage("Data checks saved.");
    await onSaved();
  };

  return (
    <section aria-labelledby="data-checks" className={sectionClass}>
      <h2 id="data-checks" className={sectionTitleClass}>
        Data checks
      </h2>

      {warnings.length > 0 && (
        <div role="alert" className={warningBoxClass}>
          <p className="font-semibold">Extra data checks are needed</p>
          <ul className="list-disc pl-5">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="personal-data" className="text-sm font-semibold text-[#141414]">
            Personal data
          </label>
          <select
            id="personal-data"
            className={selectClass}
            value={toText(personalData)}
            onChange={(e) => handlePersonalDataChange(e.target.value)}
          >
            <option value="">Not answered yet</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="financial-data" className="text-sm font-semibold text-[#141414]">
            Financial data
          </label>
          <select
            id="financial-data"
            className={selectClass}
            value={toText(financialData)}
            onChange={(e) => setFinancialData(toBoolean(e.target.value))}
          >
            <option value="">Not answered yet</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="dpia-status" className="text-sm font-semibold text-[#141414]">
            DPIA status
          </label>
          <select
            id="dpia-status"
            className={selectClass}
            value={dpiaStatus}
            onChange={(e) => setDpiaStatus(e.target.value)}
          >
            {DPIA_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className={errorTextClass}>{error}</p>}
      {message && <p className={successTextClass}>{message}</p>}
      <div>
        <button type="button" className={saveButtonClass} onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save data checks"}
        </button>
      </div>
    </section>
  );
}
