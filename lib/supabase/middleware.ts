import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Role } from "@/types/database";

const VALID_ROLES: Role[] = ["admin", "guru", "siswa"];

const ROLE_HOME: Record<Role, string> = {
  admin: "/dashboard/admin",
  guru: "/dashboard/guru",
  siswa: "/dashboard/siswa",
};

const ROLE_PROTECTED_PREFIXES: { prefix: string; role: Role }[] = [
  { prefix: "/dashboard/admin", role: "admin" },
  { prefix: "/dashboard/guru", role: "guru" },
  { prefix: "/dashboard/siswa", role: "siswa" },
];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isLoginRoute = pathname === "/login";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hasSupabase =
    Boolean(supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith("http"));

  let userRole: Role | null = null;

  if (hasSupabase && supabaseUrl && supabaseAnonKey) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      const candidate = (profile?.role ??
        user.user_metadata?.role ??
        "siswa") as Role;
      if (VALID_ROLES.includes(candidate)) {
        userRole = candidate;
      }
    }
  } else {
    // Fallback mode demo lokal ketika env Supabase belum diisi
    const demoCookie = request.cookies.get("evaluasiku_demo_role")?.value as
      | Role
      | undefined;
    if (demoCookie && VALID_ROLES.includes(demoCookie)) {
      userRole = demoCookie;
    }
  }

  // Redirect pengguna yang belum login dari rute dashboard ke /login
  if (isDashboardRoute && !userRole) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect pengguna yang sudah login dari /login atau /dashboard ke dashboard perannya
  if (userRole && (isLoginRoute || pathname === "/dashboard")) {
    const target = request.nextUrl.clone();
    target.pathname = ROLE_HOME[userRole];
    target.search = "";
    return NextResponse.redirect(target);
  }

  // Kunci akses antar-peran
  if (userRole) {
    const matched = ROLE_PROTECTED_PREFIXES.find((item) =>
      pathname.startsWith(item.prefix)
    );
    if (matched && matched.role !== userRole) {
      const target = request.nextUrl.clone();
      target.pathname = ROLE_HOME[userRole];
      return NextResponse.redirect(target);
    }
  }

  return response;
}
