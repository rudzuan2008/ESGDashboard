export type Pillar = "Environment" | "Social" | "Governance";

export type LicenseStatus = "Available" | "Used" | "Expired" | "Revoked";

export type Question = {
  id: string;
  pillar: Pillar;
  theme: string;
  title: string;
  rationale: string;
  defaultScore: number;
};

export type User = {
  id: string;
  username: string;
  licenseKey: string;
  createdAt: string;
};

export type License = {
  key: string;
  tier: string;
  durationMonths: number;
  status: LicenseStatus;
  clientName?: string;
  type: string;
  paymentStatus?: string;
  invoiceNumber?: string;
  amount?: number;
  issuedDate?: string;
  activatedDate?: string;
  expiryDate?: string;
  assignedUserId?: string;
  machineId?: string;
  notes?: string;
};

export type AssessmentAnswer = {
  questionId: string;
  score: number;
};

export type Assessment = {
  id: string;
  userId: string;
  year: number;
  answers: AssessmentAnswer[];
  result: EsgResult;
  updatedAt: string;
  submittedAt?: string;
};

export type ScoreStatus = "Immediate Focus" | "Needs Improvement" | "Stable" | "Strong";
export type MaturityLevel = "Beginner" | "Developing" | "Managed" | "Advanced";
export type RiskSignal =
  | "Critical Control Gap Detected"
  | "Improvement Required"
  | "Business Systems Stable";

export type ThemeScore = {
  pillar: Pillar;
  theme: string;
  score: number;
  status: ScoreStatus;
};

export type PillarScore = {
  pillar: Pillar;
  score: number;
  status: ScoreStatus;
};

export type AttentionArea = {
  pillar: Pillar;
  theme: string;
  score: number;
  progressBand: "Critical" | "Needs Improvement" | "Monitor";
};

export type EsgResult = {
  overallScore: number;
  maturityLevel: MaturityLevel;
  riskSignal: RiskSignal;
  pillarScores: PillarScore[];
  themeScores: ThemeScore[];
  topAttentionAreas: AttentionArea[];
};

export type Database = {
  users: User[];
  licenses: License[];
  assessments: Assessment[];
};
