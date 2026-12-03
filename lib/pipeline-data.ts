import { createClient } from "@/lib/supabase/server";
import { sampleRequests, STAGES, type PipelineRequest } from "@/lib/pipeline";

/**
 * Loads requests from the Supabase "requests" table.
 * Falls back to sample data while the table does not exist yet, so the board
 * can be built and tested before the database is ready.
 */
export async function getRequests(now: number): Promise<{
  requests: PipelineRequest[];
  usingSample: boolean;
}> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("requests")
      .select(
        "id, ref, title, business_area, owner, stage, stage_changed_at, updated_at, personal_data, possible_duplicate, fast_track, escalated, jira_key, close_reason",
      )
      .order("updated_at", { ascending: true });

    if (error || !data) return { requests: sampleRequests(now), usingSample: true };

    const valid = (data as PipelineRequest[]).filter((r) =>
      (STAGES as readonly string[]).includes(r.stage),
    );
    return { requests: valid, usingSample: false };
  } catch {
    return { requests: sampleRequests(now), usingSample: true };
  }
}
