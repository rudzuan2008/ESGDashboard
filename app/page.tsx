"use client";

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  LockKeyhole,
  Plus,
  Save,
  ShieldCheck,
  UserRound
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { questions } from "@/lib/esg-data";
import type { Assessment, AssessmentAnswer, Database, License, Pillar, User } from "@/lib/types";

type Session = User | null;
type View = "assessment" | "dashboard" | "admin";

const scoreLabels = [
  "Not in place",
  "Informal practice",
  "Basic implementation",
  "Structured & documented",
  "Integrated & monitored"
];

const formatScore = (score: number) => score.toFixed(2).replace(/\.00$/, "");

export default function Home() {
  const [session, setSession] = useState<Session>(null);
  const [view, setView] = useState<View>("assessment");

  return (
    <main>
      {!session ? (
        <EntryPanel onSession={setSession} />
      ) : (
        <AppShell session={session} view={view} setView={setView} setSession={setSession} />
      )}
    </main>
  );
}

function EntryPanel({ onSession }: { onSession: (user: User) => void }) {
  const [mode, setMode] = useState<"activate" | "login">("activate");
  const [username, setUsername] = useState("");
  const [licenseKey, setLicenseKey] = useState("FSC3-ESG-12M-DEMO01");
  const [machineId, setMachineId] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const endpoint = mode === "activate" ? "/api/activate" : "/api/login";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, licenseKey, machineId })
    });
    const payload = await response.json();
    setBusy(false);

    if (!response.ok || !payload.ok) {
      setMessage(payload.message ?? "Request failed.");
      return;
    }
    onSession(payload.user);
  }

  return (
    <section className="entry">
      <div className="entry__copy">
        <p className="eyebrow">FSC3 ESG Calculator</p>
        <h1>Business system maturity assessment</h1>
        <p>
          Score Environment, Social, and Governance controls, then review maturity,
          attention areas, and business risk signals in one dashboard.
        </p>
      </div>
      <form className="auth-panel" onSubmit={submit}>
        <div className="segmented">
          <button type="button" className={mode === "activate" ? "active" : ""} onClick={() => setMode("activate")}>
            <KeyRound size={16} /> Activate
          </button>
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>
            <UserRound size={16} /> Login
          </button>
        </div>
        <label>
          Username
          <input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Client username" />
        </label>
        {mode === "activate" && (
          <>
            <label>
              License key
              <input value={licenseKey} onChange={(event) => setLicenseKey(event.target.value)} />
            </label>
            <label>
              Device ID <span>optional</span>
              <input value={machineId} onChange={(event) => setMachineId(event.target.value)} placeholder="Device or branch identifier" />
            </label>
          </>
        )}
        {message && <p className="form-error">{message}</p>}
        <button className="primary" disabled={busy}>
          <LockKeyhole size={17} />
          {busy ? "Checking..." : mode === "activate" ? "Activate License" : "Open Assessment"}
        </button>
        <p className="hint">Seed key for testing: FSC3-ESG-12M-DEMO01</p>
      </form>
    </section>
  );
}

function AppShell({
  session,
  view,
  setView,
  setSession
}: {
  session: User;
  view: View;
  setView: (view: View) => void;
  setSession: (user: Session) => void;
}) {
  const [assessment, setAssessment] = useState<Assessment | null>(null);

  async function refreshAssessment() {
    const response = await fetch(`/api/assessment?userId=${session.id}`);
    setAssessment(await response.json());
  }

  useEffect(() => {
    refreshAssessment();
  }, [session.id]);

  return (
    <>
      <header className="topbar">
        <div>
          <p className="eyebrow">FSC3 ESG Calculator</p>
          <h1>{view === "dashboard" ? "Dashboard" : view === "admin" ? "License Admin" : "Assessment"}</h1>
        </div>
        <nav>
          <button className={view === "assessment" ? "active" : ""} onClick={() => setView("assessment")}>
            <ClipboardList size={16} /> Assessment
          </button>
          <button className={view === "dashboard" ? "active" : ""} onClick={() => setView("dashboard")}>
            <BarChart3 size={16} /> Dashboard
          </button>
          <button className={view === "admin" ? "active" : ""} onClick={() => setView("admin")}>
            <ShieldCheck size={16} /> Admin
          </button>
          <button onClick={() => setSession(null)}>Logout</button>
        </nav>
      </header>
      <section className="user-strip">
        <span>{session.username}</span>
        <span>{session.licenseKey}</span>
      </section>
      {view === "assessment" && assessment && (
        <AssessmentView session={session} assessment={assessment} onSaved={setAssessment} onDashboard={() => setView("dashboard")} />
      )}
      {view === "dashboard" && assessment && <Dashboard assessment={assessment} />}
      {view === "admin" && <AdminView />}
    </>
  );
}

function AssessmentView({
  session,
  assessment,
  onSaved,
  onDashboard
}: {
  session: User;
  assessment: Assessment;
  onSaved: (assessment: Assessment) => void;
  onDashboard: () => void;
}) {
  const [answers, setAnswers] = useState<AssessmentAnswer[]>(assessment.answers);
  const [saving, setSaving] = useState(false);

  const answerMap = useMemo(() => new Map(answers.map((answer) => [answer.questionId, answer.score])), [answers]);
  const grouped = useMemo(() => {
    return questions.reduce<Record<Pillar, Record<string, typeof questions>>>(
      (groups, question) => {
        groups[question.pillar][question.theme] ??= [];
        groups[question.pillar][question.theme].push(question);
        return groups;
      },
      { Environment: {}, Social: {}, Governance: {} }
    );
  }, []);

  function updateScore(questionId: string, score: number) {
    setAnswers((current) =>
      current.map((answer) => (answer.questionId === questionId ? { ...answer, score } : answer))
    );
  }

  async function save(submit = false) {
    setSaving(true);
    const response = await fetch("/api/assessment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: session.id, answers, submit })
    });
    const payload = await response.json();
    setSaving(false);
    onSaved(payload);
    if (submit) onDashboard();
  }

  return (
    <section className="workspace">
      <div className="assessment-heading">
        <div>
          <h2>Score controls from 0 to 4</h2>
          <p>Use the scale from the original workbook. Scores are saved to the server and recalculated immediately.</p>
        </div>
        <div className="action-row">
          <button onClick={() => save(false)} disabled={saving}>
            <Save size={16} /> {saving ? "Saving..." : "Save"}
          </button>
          <button className="primary" onClick={() => save(true)} disabled={saving}>
            <CheckCircle2 size={16} /> Submit & View
          </button>
        </div>
      </div>
      {Object.entries(grouped).map(([pillar, themes]) => (
        <section className="pillar-section" key={pillar}>
          <h2>{pillar}</h2>
          {Object.entries(themes).map(([theme, themeQuestions]) => (
            <div className="theme-block" key={theme}>
              <h3>{theme}</h3>
              {themeQuestions.map((question) => (
                <article className="question-row" key={question.id}>
                  <div>
                    <strong>{question.title}</strong>
                    <p>{question.rationale}</p>
                  </div>
                  <div className="score-picker" aria-label={`Score for ${question.title}`}>
                    {[0, 1, 2, 3, 4].map((score) => (
                      <button
                        type="button"
                        title={scoreLabels[score]}
                        className={answerMap.get(question.id) === score ? "selected" : ""}
                        onClick={() => updateScore(question.id, score)}
                        key={score}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          ))}
        </section>
      ))}
    </section>
  );
}

function Dashboard({ assessment }: { assessment: Assessment }) {
  const result = assessment.result;
  const riskClass = result.riskSignal === "Critical Control Gap Detected" ? "critical" : result.riskSignal === "Improvement Required" ? "warn" : "ok";

  return (
    <section className="workspace dashboard">
      <div className="kpi-grid">
        <div className="kpi hero-kpi">
          <span>Overall Score</span>
          <strong>{formatScore(result.overallScore)}</strong>
          <em>/ 4</em>
        </div>
        <div className="kpi">
          <span>Maturity Level</span>
          <strong>{result.maturityLevel}</strong>
        </div>
        <div className={`kpi ${riskClass}`}>
          <span>Business Risk Signal</span>
          <strong>{result.riskSignal}</strong>
        </div>
      </div>

      <div className="panel-grid">
        <section className="panel">
          <h2>Pillar Scores</h2>
          {result.pillarScores.map((pillar) => (
            <ScoreBar label={pillar.pillar} score={pillar.score} detail={pillar.status} key={pillar.pillar} />
          ))}
        </section>
        <section className="panel">
          <h2>Top Attention Areas</h2>
          {result.topAttentionAreas.map((area) => (
            <div className="attention" key={`${area.pillar}-${area.theme}`}>
              <AlertTriangle size={17} />
              <div>
                <strong>{area.theme}</strong>
                <p>{area.pillar} · {formatScore(area.score)} / 4 · {area.progressBand}</p>
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className="panel">
        <h2>Theme Breakdown</h2>
        <div className="theme-table">
          {result.themeScores.map((theme) => (
            <ScoreBar
              label={`${theme.pillar}: ${theme.theme}`}
              score={theme.score}
              detail={theme.status}
              key={`${theme.pillar}-${theme.theme}`}
            />
          ))}
        </div>
      </section>
    </section>
  );
}

function ScoreBar({ label, score, detail }: { label: string; score: number; detail: string }) {
  return (
    <div className="score-bar">
      <div>
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      <div className="track">
        <span style={{ width: `${(score / 4) * 100}%` }} />
      </div>
      <b>{formatScore(score)}</b>
    </div>
  );
}

function AdminView() {
  const [data, setData] = useState<(Database & { licenses: License[] }) | null>(null);
  const [durationMonths, setDurationMonths] = useState(12);
  const [clientName, setClientName] = useState("");

  async function load() {
    const response = await fetch("/api/admin/licenses");
    setData(await response.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    await fetch("/api/admin/licenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ durationMonths, clientName, paymentStatus: "Manual" })
    });
    setClientName("");
    await load();
  }

  return (
    <section className="workspace">
      <form className="admin-create" onSubmit={create}>
        <label>
          Client name
          <input value={clientName} onChange={(event) => setClientName(event.target.value)} placeholder="Client or company" />
        </label>
        <label>
          Duration
          <select value={durationMonths} onChange={(event) => setDurationMonths(Number(event.target.value))}>
            <option value={12}>12 months</option>
            <option value={3}>3 months</option>
          </select>
        </label>
        <button className="primary">
          <Plus size={16} /> Create License
        </button>
      </form>

      <section className="panel">
        <h2>Licenses</h2>
        <div className="license-table">
          <div className="license-header">
            <span>Key</span><span>Status</span><span>Client</span><span>Expiry</span><span>User</span>
          </div>
          {data?.licenses.map((license) => {
            const user = data.users.find((item) => item.id === license.assignedUserId);
            return (
              <div className="license-row" key={license.key}>
                <strong>{license.key}</strong>
                <span className={`badge ${license.status.toLowerCase()}`}>{license.status}</span>
                <span>{license.clientName ?? "Unassigned"}</span>
                <span>{license.expiryDate ?? "Not set"}</span>
                <span>{user?.username ?? "-"}</span>
              </div>
            );
          })}
        </div>
      </section>
    </section>
  );
}
