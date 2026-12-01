import { NextResponse } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const profile = await getCurrentSessionProfile();
  if (!profile) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data: assessmentSummary } = await supabase
      .from("v_assessment_summary")
      .select("*");
    const { data: classSummary } = await supabase
      .from("v_school_class_summary")
      .select("*");

    return NextResponse.json(
      {
        source: "supabase-views",
        assessmentSummary: assessmentSummary ?? [],
        classSummary: classSummary ?? [],
      },
      {
        headers: { "Cache-Control": "private, max-age=30" },
      }
    );
  }

  return NextResponse.json(
    {
      source: "demo-local",
      assessmentSummary: [],
      classSummary: [],
    },
    {
      headers: { "Cache-Control": "private, max-age=30" },
    }
  );
}
