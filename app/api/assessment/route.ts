import { NextResponse } from "next/server";
import { getAssessment, saveAssessment } from "@/lib/store";

export async function GET(request: Request) {
  const userId = new URL(request.url).searchParams.get("userId");
  if (!userId) return NextResponse.json({ message: "userId is required." }, { status: 400 });
  return NextResponse.json(await getAssessment(userId));
}

export async function POST(request: Request) {
  const body = await request.json();
  if (!body.userId) return NextResponse.json({ message: "userId is required." }, { status: 400 });
  const assessment = await saveAssessment(body.userId, body.answers ?? [], Boolean(body.submit));
  return NextResponse.json(assessment);
}
