import { ReviewReport } from "../types/review.js";
import { supabase } from "../utils/supabase.js";

export const reviewStore = {
  async set(report: ReviewReport) {
    const { error } = await supabase.from("reviews").insert({
      review_id: report.reviewId,
      status: report.status,
      repo_summary: report.repoSummary,
      issue_summary: report.issueSummary,
      findings: report.findings,
      correlations: report.correlations,
      structure: report.structure,
      error_message: report.error ?? null,
    });

    if (error) {
      throw new Error(`Supabase insert failed: ${error.message}`);
    }
  },

  async get(id: string): Promise<ReviewReport | undefined> {
    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .eq("review_id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase get failed: ${error.message}`);
    }

    if (!data) return undefined;

    return {
      reviewId: data.review_id,
      status: data.status,
      repoSummary: data.repo_summary,
      issueSummary: data.issue_summary,
      findings: data.findings ?? [],
      correlations: data.correlations ?? [],
      structure: data.structure ?? [],
      error: data.error_message ?? undefined,
    };
  },

  async update(id: string, patch: Partial<ReviewReport>) {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.repoSummary !== undefined) payload.repo_summary = patch.repoSummary;
    if (patch.issueSummary !== undefined) payload.issue_summary = patch.issueSummary;
    if (patch.findings !== undefined) payload.findings = patch.findings;
    if (patch.correlations !== undefined) payload.correlations = patch.correlations;
    if (patch.structure !== undefined) payload.structure = patch.structure;
    if (patch.error !== undefined) payload.error_message = patch.error;

    const { data, error } = await supabase
      .from("reviews")
      .update(payload)
      .eq("review_id", id)
      .select("*");

    if (error) {
      throw new Error(`Supabase update failed: ${error.message}`);
    }

    if (!data || data.length === 0) {
      throw new Error(`Supabase update failed: no review found for id ${id}`);
    }

    const row = data[0];

    return {
      reviewId: row.review_id,
      status: row.status,
      repoSummary: row.repo_summary,
      issueSummary: row.issue_summary,
      findings: row.findings ?? [],
      correlations: row.correlations ?? [],
      structure: row.structure ?? [],
      error: row.error_message ?? undefined,
    } as ReviewReport;
  },
};