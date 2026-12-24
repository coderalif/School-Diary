export interface GradingRule {
  minPercentage: number;
  maxPercentage: number;
  grade: string;
  gradePoint: number;
}

export interface ComputedSubjectResult {
  percentage: number;
  grade: string;
  gradePoint: number;
  passed: boolean;
}

/**
 * Computes subject grade and gradePoint strictly from a school-configured grading scale.
 * Never hardcodes a single board grading table.
 */
export function computeSubjectGrade(
  obtainedMarks: number,
  maxMarks: number,
  passMarks: number,
  isAbsent: boolean,
  gradingScale: GradingRule[]
): ComputedSubjectResult {
  if (gradingScale.length === 0) {
    throw new Error("School grading policy must define at least one grading rule.");
  }

  if (isAbsent || obtainedMarks < passMarks) {
    return {
      percentage: maxMarks > 0 ? Math.round((obtainedMarks / maxMarks) * 10000) / 100 : 0,
      grade: "F",
      gradePoint: 0,
      passed: false,
    };
  }

  const percentage = Math.min(100, Math.max(0, (obtainedMarks / maxMarks) * 100));
  const sorted = [...gradingScale].sort((a, b) => b.minPercentage - a.minPercentage);
  const matched = sorted.find(
    (rule) => percentage >= rule.minPercentage && percentage <= rule.maxPercentage
  );

  if (!matched) {
    return {
      percentage: Math.round(percentage * 100) / 100,
      grade: "F",
      gradePoint: 0,
      passed: false,
    };
  }

  return {
    percentage: Math.round(percentage * 100) / 100,
    grade: matched.grade,
    gradePoint: matched.gradePoint,
    passed: true,
  };
}

/**
 * Computes overall GPA across subjects; returns 0 if any compulsory subject failed.
 */
export function computeOverallGPA(results: ComputedSubjectResult[]): number {
  if (results.length === 0) return 0;
  if (results.some((r) => !r.passed)) return 0;
  const totalPoints = results.reduce((sum, r) => sum + r.gradePoint, 0);
  return Math.round((totalPoints / results.length) * 100) / 100;
}
