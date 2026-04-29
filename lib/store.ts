import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { calculateEsgResult, defaultAnswers } from "./scoring";
import type { Assessment, AssessmentAnswer, Database, License, User } from "./types";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "db.json");

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const addMonths = (isoDate: string, months: number) => {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
};

const starterLicenses: License[] = [
  {
    key: "FSC3-ESG-12M-DEMO01",
    tier: "ESG",
    durationMonths: 12,
    status: "Available",
    clientName: "Demo Client",
    type: "ESG",
    paymentStatus: "Test",
    issuedDate: todayIsoDate(),
    expiryDate: addMonths(todayIsoDate(), 12),
    notes: "Seed license for first activation"
  },
  {
    key: "FSC3-ESG-3M-DEMO02",
    tier: "ESG",
    durationMonths: 3,
    status: "Available",
    clientName: "Demo Client",
    type: "ESG",
    paymentStatus: "Test",
    issuedDate: todayIsoDate(),
    expiryDate: addMonths(todayIsoDate(), 3)
  }
];

const initialDb = (): Database => ({
  users: [],
  licenses: starterLicenses,
  assessments: []
});

async function ensureDb() {
  await mkdir(dataDir, { recursive: true });
  try {
    await readFile(dbPath, "utf8");
  } catch {
    await writeFile(dbPath, JSON.stringify(initialDb(), null, 2));
  }
}

export async function readDb(): Promise<Database> {
  await ensureDb();
  return JSON.parse(await readFile(dbPath, "utf8")) as Database;
}

export async function writeDb(db: Database) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dbPath, JSON.stringify(db, null, 2));
}

export function newId(prefix: string) {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 14)}`;
}

export function normalizeKey(key: string) {
  return key.trim().toUpperCase();
}

export function getLicenseStatus(license: License) {
  if (license.status === "Revoked") return "Revoked";
  if (license.expiryDate && license.expiryDate < todayIsoDate()) return "Expired";
  return license.status;
}

export async function activateLicense(username: string, licenseKey: string, machineId?: string) {
  const db = await readDb();
  const key = normalizeKey(licenseKey);
  const license = db.licenses.find((item) => normalizeKey(item.key) === key);

  if (!username.trim()) {
    return { ok: false as const, message: "Username is required." };
  }

  if (!license) {
    return { ok: false as const, message: "No license match found." };
  }

  const currentStatus = getLicenseStatus(license);
  if (currentStatus !== "Available") {
    return { ok: false as const, message: `License is ${currentStatus.toLowerCase()}.` };
  }

  const now = new Date().toISOString();
  const activatedDate = todayIsoDate();
  const user: User = {
    id: newId("usr"),
    username: username.trim(),
    licenseKey: license.key,
    createdAt: now
  };

  license.status = "Used";
  license.assignedUserId = user.id;
  license.activatedDate = activatedDate;
  license.expiryDate = license.expiryDate ?? addMonths(activatedDate, license.durationMonths);
  license.machineId = machineId?.trim() || undefined;
  db.users.push(user);
  db.assessments.push(createAssessment(user.id));

  await writeDb(db);
  return { ok: true as const, user };
}

export async function login(username: string) {
  const db = await readDb();
  const user = db.users.find((item) => item.username.toLowerCase() === username.trim().toLowerCase());
  if (!user) return { ok: false as const, message: "User not found. Activate a license first." };

  const license = db.licenses.find((item) => item.key === user.licenseKey);
  if (!license) return { ok: false as const, message: "Assigned license was not found." };

  const status = getLicenseStatus(license);
  if (status !== "Used") return { ok: false as const, message: `License is ${status.toLowerCase()}.` };

  return { ok: true as const, user };
}

export function createAssessment(userId: string, answers: AssessmentAnswer[] = defaultAnswers()): Assessment {
  return {
    id: newId("asm"),
    userId,
    year: new Date().getFullYear(),
    answers,
    result: calculateEsgResult(answers),
    updatedAt: new Date().toISOString()
  };
}

export async function getAssessment(userId: string) {
  const db = await readDb();
  let assessment = db.assessments.find((item) => item.userId === userId);
  if (!assessment) {
    assessment = createAssessment(userId);
    db.assessments.push(assessment);
    await writeDb(db);
  }

  return assessment;
}

export async function saveAssessment(userId: string, answers: AssessmentAnswer[], submit = false) {
  const db = await readDb();
  const normalized = answers.map((answer) => ({
    questionId: answer.questionId,
    score: Math.max(0, Math.min(4, Number(answer.score)))
  }));
  const existing = db.assessments.find((item) => item.userId === userId);
  const assessment = existing ?? createAssessment(userId, normalized);

  assessment.answers = normalized;
  assessment.result = calculateEsgResult(normalized);
  assessment.updatedAt = new Date().toISOString();
  if (submit) assessment.submittedAt = assessment.updatedAt;

  if (!existing) db.assessments.push(assessment);
  await writeDb(db);

  return assessment;
}

export async function listAdminData() {
  const db = await readDb();
  return {
    ...db,
    licenses: db.licenses.map((license) => ({ ...license, status: getLicenseStatus(license) }))
  };
}

export async function createLicense(input: {
  durationMonths: number;
  clientName?: string;
  tier?: string;
  paymentStatus?: string;
  notes?: string;
}) {
  const db = await readDb();
  const durationMonths = input.durationMonths === 3 ? 3 : 12;
  const issuedDate = todayIsoDate();
  const random = Math.random().toString(36).replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase();
  const license: License = {
    key: `FSC3-ESG-${durationMonths}M-${random}`,
    tier: input.tier?.trim() || "ESG",
    durationMonths,
    status: "Available",
    clientName: input.clientName?.trim() || undefined,
    type: "ESG",
    paymentStatus: input.paymentStatus?.trim() || undefined,
    issuedDate,
    expiryDate: addMonths(issuedDate, durationMonths),
    notes: input.notes?.trim() || undefined
  };

  db.licenses.unshift(license);
  await writeDb(db);
  return license;
}
