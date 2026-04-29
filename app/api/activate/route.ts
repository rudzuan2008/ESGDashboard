import { NextResponse } from "next/server";
import { activateLicense } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json();
  const result = await activateLicense(body.username ?? "", body.licenseKey ?? "", body.machineId);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
