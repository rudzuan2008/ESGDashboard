import { NextResponse } from "next/server";
import { createLicense, listAdminData } from "@/lib/store";

export async function GET() {
  return NextResponse.json(await listAdminData());
}

export async function POST(request: Request) {
  const body = await request.json();
  return NextResponse.json(
    await createLicense({
      durationMonths: Number(body.durationMonths),
      clientName: body.clientName,
      tier: body.tier,
      paymentStatus: body.paymentStatus,
      notes: body.notes
    })
  );
}
