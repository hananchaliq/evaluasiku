import { cookies } from "next/headers";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { DEMO_PROFILES } from "@/services/dashboard.service";
import type { Profile, Role } from "@/types/database";

const VALID_ROLES: Role[] = ["admin", "guru", "siswa"];

export async function getCurrentSessionProfile(): Promise<Profile | null> {
  const supabase = await createServerSupabaseClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, nama, email, role, avatar_url")
      .eq("id", user.id)
      .single();

    if (profile && VALID_ROLES.includes(profile.role as Role)) {
      return profile as Profile;
    }

    const fallbackRole = (user.user_metadata?.role ?? "siswa") as Role;
    return {
      id: user.id,
      nama: user.user_metadata?.nama ?? user.email?.split("@")[0] ?? "Pengguna",
      email: user.email ?? "",
      role: VALID_ROLES.includes(fallbackRole) ? fallbackRole : "siswa",
    };
  }

  const cookieStore = await cookies();
  const demoRole = cookieStore.get("evaluasiku_demo_role")?.value as
    | Role
    | undefined;

  if (demoRole && VALID_ROLES.includes(demoRole)) {
    return DEMO_PROFILES[demoRole];
  }

  return null;
}
