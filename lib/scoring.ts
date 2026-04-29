import { questions } from "./esg-data";
import type {
  AssessmentAnswer,
  AttentionArea,
  EsgResult,
  MaturityLevel,
  Pillar,
  PillarScore,
  RiskSignal,
  ScoreStatus,
  ThemeScore
} from "./types";

const roundScore = (value: number) => Math.round(value * 10000) / 10000;

const average = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;

export function getScoreStatus(score: number): ScoreStatus {
  if (score <= 1.5) return "Immediate Focus";
  if (score <= 2.5) return "Needs Improvement";
  if (score <= 3.5) return "Stable";
  return "Strong";
}

export function getMaturityLevel(score: number): MaturityLevel {
  if (score <= 1) return "Beginner";
  if (score <= 2) return "Developing";
  if (score <= 3) return "Managed";
  return "Advanced";
}

export function getRiskSignal(minThemeScore: number): RiskSignal {
  if (minThemeScore <= 1.5) return "Critical Control Gap Detected";
  if (minThemeScore <= 2.5) return "Improvement Required";
  return "Business Systems Stable";
}

export function getProgressBand(score: number): AttentionArea["progressBand"] {
  if (score <= 1.5) return "Critical";
  if (score <= 2.5) return "Needs Improvement";
  return "Monitor";
}

export function calculateEsgResult(answers: AssessmentAnswer[]): EsgResult {
  const answerMap = new Map(answers.map((answer) => [answer.questionId, answer.score]));

  const themes = Array.from(new Set(questions.map((question) => `${question.pillar}|${question.theme}`)));
  const themeScores: ThemeScore[] = themes.map((themeKey) => {
    const [pillar, theme] = themeKey.split("|") as [Pillar, string];
    const themeQuestions = questions.filter(
      (question) => question.pillar === pillar && question.theme === theme
    );
    const score = roundScore(
      average(themeQuestions.map((question) => answerMap.get(question.id) ?? question.defaultScore))
    );

    return { pillar, theme, score, status: getScoreStatus(score) };
  });

  const pillarNames = Array.from(new Set(questions.map((question) => question.pillar)));
  const pillarScores: PillarScore[] = pillarNames.map((pillar) => {
    const pillarQuestions = questions.filter((question) => question.pillar === pillar);
    const score = roundScore(
      average(pillarQuestions.map((question) => answerMap.get(question.id) ?? question.defaultScore))
    );

    return { pillar, score, status: getScoreStatus(score) };
  });

  const overallScore = roundScore(average(pillarScores.map((pillar) => pillar.score)));
  const minThemeScore = Math.min(...themeScores.map((theme) => theme.score));
  const topAttentionAreas = themeScores
    .slice()
    .sort((left, right) => left.score - right.score || left.theme.localeCompare(right.theme))
    .slice(0, 3)
    .map((theme) => ({
      pillar: theme.pillar,
      theme: theme.theme,
      score: theme.score,
      progressBand: getProgressBand(theme.score)
    }));

  return {
    overallScore,
    maturityLevel: getMaturityLevel(overallScore),
    riskSignal: getRiskSignal(minThemeScore),
    pillarScores,
    themeScores,
    topAttentionAreas
  };
}

export function defaultAnswers(): AssessmentAnswer[] {
  return questions.map((question) => ({ questionId: question.id, score: question.defaultScore }));
}
