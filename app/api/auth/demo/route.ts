import { NextResponse } from "next/server";
import { z } from "zod";

const demoSchema = z.object({
  role: z.enum(["admin", "guru", "siswa"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = demoSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Peran tidak valid." },
        { status: 400 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      redirectTo: `/dashboard/${parsed.data.role}`,
    });

    response.cookies.set("evaluasiku_demo_role", parsed.data.role, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak dapat diproses." },
      { status: 400 }
    );
  }
}
