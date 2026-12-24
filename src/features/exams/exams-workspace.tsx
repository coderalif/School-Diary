"use client";

import * as React from "react";
import { FileSpreadsheet, Lock, Plus, Printer, Unlock } from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface ExamItem {
  _id: string;
  sessionId: string;
  name: string;
  examType: string;
  startDate: string;
  endDate: string;
  isPublished: boolean;
}

interface ReportCardData {
  exam: { name: string; examType: string };
  student: { name: string; nameBn?: string; studentId: string; rollNo?: number };
  marks: {
    _id: string;
    subjectId: string;
    obtainedMarks: number;
    maxMarks: number;
    grade: string;
    gradePoint: number;
    isAbsent: boolean;
  }[];
  gpa: number;
  passedAll: boolean;
}

interface RefOption {
  _id: string;
  name: string;
  studentId?: string;
}

const DEFAULT_BD_SCALE = [
  { minPercentage: 80, maxPercentage: 100, grade: "A+", gradePoint: 5.0 },
  { minPercentage: 70, maxPercentage: 79.99, grade: "A", gradePoint: 4.0 },
  { minPercentage: 60, maxPercentage: 69.99, grade: "A-", gradePoint: 3.5 },
  { minPercentage: 50, maxPercentage: 59.99, grade: "B", gradePoint: 3.0 },
  { minPercentage: 40, maxPercentage: 49.99, grade: "C", gradePoint: 2.0 },
  { minPercentage: 33, maxPercentage: 39.99, grade: "D", gradePoint: 1.0 },
];

export function ExamsWorkspace({ mode }: { mode: "admin" | "teacher" | "viewer" }) {
  const { toast } = useToast();
  const [exams, setExams] = React.useState<ExamItem[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [classes, setClasses] = React.useState<RefOption[]>([]);
  const [subjects, setSubjects] = React.useState<RefOption[]>([]);
  const [students, setStudents] = React.useState<RefOption[]>([]);
  const [reportCard, setReportCard] = React.useState<ReportCardData | null>(null);

  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [marksOpen, setMarksOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const [examForm, setExamForm] = React.useState({
    sessionId: "",
    name: "",
    examType: "half_yearly",
    startDate: "",
    endDate: "",
  });

  const [marksForm, setMarksForm] = React.useState({
    examId: "",
    sessionId: "",
    classId: "",
    subjectId: "",
    studentId: "",
    obtainedMarks: "80",
    maxMarks: "100",
    passMarks: "33",
  });

  const fetchAll = React.useCallback(async () => {
    const [eRes, sessRes, clsRes, subRes, stuRes] = await Promise.all([
      fetch("/api/v1/exams"),
      fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),
      fetch("/api/v1/academics/subjects"),
      fetch("/api/v1/people/students?limit=50"),
    ]);
    const [eJson, sessJson, clsJson, subJson, stuJson] = await Promise.all([
      eRes.json(),
      sessRes.json(),
      clsRes.json(),
      subRes.json(),
      stuRes.json(),
    ]);
    if (!eRes.ok || !eJson.success) {
      throw new Error(eJson.error?.message ?? "Failed to load exams.");
    }
    return {
      exams: (eJson.data ?? []) as ExamItem[],
      sessions: (sessJson.data ?? []) as RefOption[],
      classes: (clsJson.data ?? []) as RefOption[],
      subjects: (subJson.data ?? []) as RefOption[],
      students: (stuJson.data?.items ?? []) as RefOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setExams(d.exams);
      setSessions(d.sessions);
      setClasses(d.classes);
      setSubjects(d.subjects);
      setStudents(d.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load exams.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setExams(d.exams);
        setSessions(d.sessions);
        setClasses(d.classes);
        setSubjects(d.subjects);
        setStudents(d.students);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load exams.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...examForm, gradingScale: DEFAULT_BD_SCALE }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Could not create exam.");
      }
      toast({ type: "success", title: "Exam created with configurable grading scale" });
      setCreateOpen(false);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Exam creation failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePublish = async (exam: ExamItem) => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/exams/${exam._id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !exam.isPublished }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Failed to update publish lock.");
      }
      toast({
        type: "success",
        title: exam.isPublished ? "Exam unlocked for marks editing" : "Exam results published",
      });
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Action failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEnterMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/exams/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: marksForm.examId,
          sessionId: marksForm.sessionId,
          classId: marksForm.classId,
          subjectId: marksForm.subjectId,
          maxMarks: Number(marksForm.maxMarks),
          passMarks: Number(marksForm.passMarks),
          entries: [
            {
              studentId: marksForm.studentId,
              obtainedMarks: Number(marksForm.obtainedMarks),
              isAbsent: false,
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Marks entry failed.");
      }
      toast({ type: "success", title: "Marks saved & GPA computed" });
      setMarksOpen(false);
    } catch (err) {
      toast({
        type: "error",
        title: "Marks entry failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const loadReportCard = async (examId: string, studentId?: string) => {
    try {
      const qs = new URLSearchParams({ examId });
      if (studentId) qs.set("studentId", studentId);
      const res = await fetch(`/api/v1/exams/report-card?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Report card unavailable.");
      }
      setReportCard(json.data);
    } catch (err) {
      toast({
        type: "error",
        title: "Report card error",
        description: err instanceof Error ? err.message : "Unable to load",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Examinations & Results"
          description="Configurable grading scales, marks entry, result publication lock, and print-ready report cards."
          actions={
            <>
              {(mode === "admin" || mode === "teacher") && (
                <Button variant="outline" size="sm" onClick={() => setMarksOpen(true)}>
                  <FileSpreadsheet className="h-4 w-4" />
                  Enter Marks
                </Button>
              )}
              {mode === "admin" && (
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Create Exam
                </Button>
              )}
            </>
          }
        />
      </div>

      {isLoading ? (
        <LoadingState message="Loading examinations..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : exams.length === 0 ? (
        <EmptyState
          title="No examinations found"
          description={
            mode === "viewer"
              ? "Published exam results will appear here once released by the school."
              : "Create an examination term to begin marks entry."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 print:hidden">
          {exams.map((exam) => (
            <Card key={exam._id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle>{exam.name}</CardTitle>
                    <CardDescription>
                      {formatDateBD(exam.startDate)} – {formatDateBD(exam.endDate)}
                    </CardDescription>
                  </div>
                  <Badge variant={exam.isPublished ? "success" : "warning"}>
                    {exam.isPublished ? "Published (Locked)" : "Draft"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {mode === "admin" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isSaving}
                    onClick={() => void handleTogglePublish(exam)}
                  >
                    {exam.isPublished ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" /> Unlock Marks
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Publish Results
                      </>
                    )}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadReportCard(exam._id, students[0]?._id)}
                >
                  View Report Card
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {reportCard && (
        <Card className="print:border-none print:shadow-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Progress Report — {reportCard.exam.name}</CardTitle>
              <CardDescription>
                Student: {reportCard.student.name} ({reportCard.student.studentId}) • Roll:{" "}
                {reportCard.student.rollNo ?? "—"}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <Badge variant={reportCard.passedAll ? "success" : "destructive"}>
                GPA: {reportCard.gpa.toFixed(2)}
              </Badge>
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                  <th className="py-2">Subject</th>
                  <th className="py-2">Obtained</th>
                  <th className="py-2">Max</th>
                  <th className="py-2">Grade</th>
                  <th className="py-2">GP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {reportCard.marks.map((m) => (
                  <tr key={m._id}>
                    <td className="py-2">{m.subjectId}</td>
                    <td className="py-2">{m.isAbsent ? "Absent" : m.obtainedMarks}</td>
                    <td className="py-2">{m.maxMarks}</td>
                    <td className="py-2 font-medium">{m.grade}</td>
                    <td className="py-2">{m.gradePoint.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Exam Term">
        <form onSubmit={handleCreateExam} className="space-y-3">
          <Select
            value={examForm.sessionId}
            onChange={(e) => setExamForm({ ...examForm, sessionId: e.target.value })}
            required
          >
            <option value="">Select Session</option>
            {sessions.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Input
            placeholder="Exam Name (Half Yearly 2026)"
            value={examForm.name}
            onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
            required
          />
          <Select
            value={examForm.examType}
            onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
          >
            <option value="class_test">Class Test</option>
            <option value="half_yearly">Half Yearly</option>
            <option value="final">Final</option>
            <option value="model_test">Model Test</option>
          </Select>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="date"
              value={examForm.startDate}
              onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })}
              required
            />
            <Input
              type="date"
              value={examForm.endDate}
              onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Create Exam
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={marksOpen} onClose={() => setMarksOpen(false)} title="Enter Student Marks">
        <form onSubmit={handleEnterMarks} className="space-y-3">
          <Select
            value={marksForm.examId}
            onChange={(e) => setMarksForm({ ...marksForm, examId: e.target.value })}
            required
          >
            <option value="">Select Exam</option>
            {exams.map((ex) => (
              <option key={ex._id} value={ex._id}>
                {ex.name}
              </option>
            ))}
          </Select>
          <Select
            value={marksForm.sessionId}
            onChange={(e) => setMarksForm({ ...marksForm, sessionId: e.target.value })}
            required
          >
            <option value="">Select Session</option>
            {sessions.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select
            value={marksForm.classId}
            onChange={(e) => setMarksForm({ ...marksForm, classId: e.target.value })}
            required
          >
            <option value="">Select Class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={marksForm.subjectId}
            onChange={(e) => setMarksForm({ ...marksForm, subjectId: e.target.value })}
            required
          >
            <option value="">Select Subject</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.name}
              </option>
            ))}
          </Select>
          <Select
            value={marksForm.studentId}
            onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })}
            required
          >
            <option value="">Select Student</option>
            {students.map((st) => (
              <option key={st._id} value={st._id}>
                {st.studentId} — {st.name}
              </option>
            ))}
          </Select>
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Obtained</Label>
              <Input
                type="number"
                value={marksForm.obtainedMarks}
                onChange={(e) => setMarksForm({ ...marksForm, obtainedMarks: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Max</Label>
              <Input
                type="number"
                value={marksForm.maxMarks}
                onChange={(e) => setMarksForm({ ...marksForm, maxMarks: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Pass</Label>
              <Input
                type="number"
                value={marksForm.passMarks}
                onChange={(e) => setMarksForm({ ...marksForm, passMarks: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setMarksOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save Marks
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
