import { NextResponse } from "next/server";
import { login } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json();
  const result = await login(body.username ?? "");
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
