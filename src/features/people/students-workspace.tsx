"use client";

import * as React from "react";
import { ArrowUpRight, GraduationCap, Plus, UserCheck } from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

interface StudentRow {
  _id: string;
  admissionNumber: string;
  studentId: string;
  name: string;
  nameBn?: string;
  dob: string;
  gender: string;
  status: "APPLICANT" | "ACTIVE" | "PROMOTED" | "TRANSFERRED" | "ALUMNI";
  currentEnrollment?: {
    sessionId: string;
    classId: string;
    sectionId: string;
    rollNo: number;
  } | null;
}

interface GuardianRow {
  _id: string;
  name: string;
  nameBn?: string;
  phone: string;
  relation: string;
  studentIds: string[];
}

interface RefOption {
  _id: string;
  name: string;
  classId?: string;
}

const STATUS_BADGE: Record<
  StudentRow["status"],
  "default" | "success" | "warning" | "destructive" | "secondary"
> = {
  ACTIVE: "success",
  APPLICANT: "warning",
  PROMOTED: "default",
  TRANSFERRED: "secondary",
  ALUMNI: "secondary",
};

export function StudentsWorkspace() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"students" | "guardians">("students");
  const [students, setStudents] = React.useState<StudentRow[]>([]);
  const [guardians, setGuardians] = React.useState<GuardianRow[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [classes, setClasses] = React.useState<RefOption[]>([]);
  const [sections, setSections] = React.useState<RefOption[]>([]);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [admitOpen, setAdmitOpen] = React.useState(false);
  const [promoteTarget, setPromoteTarget] = React.useState<StudentRow | null>(null);
  const [guardianOpen, setGuardianOpen] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const [admitForm, setAdmitForm] = React.useState({
    admissionNumber: "",
    studentId: "",
    name: "",
    nameBn: "",
    dob: "",
    gender: "male",
    sessionId: "",
    classId: "",
    sectionId: "",
    rollNo: "1",
    guardianName: "",
    guardianPhone: "",
    guardianRelation: "father",
  });

  const [promoteForm, setPromoteForm] = React.useState({
    targetSessionId: "",
    targetClassId: "",
    targetSectionId: "",
    newRollNo: "1",
  });

  const [guardianForm, setGuardianForm] = React.useState({
    name: "",
    nameBn: "",
    phone: "",
    relation: "father",
    studentId: "",
  });

  const fetchAll = React.useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "15" });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);

    const [studRes, guardRes, sessRes, clsRes, secRes] = await Promise.all([
      fetch(`/api/v1/people/students?${params.toString()}`),
      fetch("/api/v1/people/guardians"),
      fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),
      fetch("/api/v1/academics/sections"),
    ]);

    const studJson = await studRes.json();
    const guardJson = await guardRes.json();
    const sessJson = await sessRes.json();
    const clsJson = await clsRes.json();
    const secJson = await secRes.json();

    if (!studRes.ok || !studJson.success) {
      throw new Error(studJson.error?.message ?? "Failed to load students.");
    }

    return {
      students: studJson.data.items as StudentRow[],
      totalPages: studJson.data.totalPages as number,
      guardians: (guardJson.data ?? []) as GuardianRow[],
      sessions: (sessJson.data ?? []) as RefOption[],
      classes: (clsJson.data ?? []) as RefOption[],
      sections: (secJson.data ?? []) as RefOption[],
    };
  }, [page, search, statusFilter]);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setStudents(d.students);
      setTotalPages(d.totalPages);
      setGuardians(d.guardians);
      setSessions(d.sessions);
      setClasses(d.classes);
      setSections(d.sections);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setStudents(d.students);
        setTotalPages(d.totalPages);
        setGuardians(d.guardians);
        setSessions(d.sessions);
        setClasses(d.classes);
        setSections(d.sections);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load records.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        admissionNumber: admitForm.admissionNumber,
        studentId: admitForm.studentId,
        name: admitForm.name,
        nameBn: admitForm.nameBn || undefined,
        dob: admitForm.dob,
        gender: admitForm.gender,
        sessionId: admitForm.sessionId,
        classId: admitForm.classId,
        sectionId: admitForm.sectionId,
        rollNo: Number(admitForm.rollNo),
        guardian:
          admitForm.guardianName && admitForm.guardianPhone
            ? {
                name: admitForm.guardianName,
                phone: admitForm.guardianPhone,
                relation: admitForm.guardianRelation,
              }
            : undefined,
      };

      const res = await fetch("/api/v1/people/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Could not admit student.");
      }
      toast({ type: "success", title: "Student admitted & enrolled" });
      setAdmitOpen(false);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Admission failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoteTarget) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/people/students/${promoteTarget._id}/promote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...promoteForm,
          newRollNo: Number(promoteForm.newRollNo),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Promotion failed.");
      }
      toast({ type: "success", title: `${promoteTarget.name} promoted to new session` });
      setPromoteTarget(null);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Promotion failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/people/guardians", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: guardianForm.name,
          nameBn: guardianForm.nameBn || undefined,
          phone: guardianForm.phone,
          relation: guardianForm.relation,
          studentIds: [guardianForm.studentId],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Failed to link guardian.");
      }
      toast({ type: "success", title: "Guardian linked to student" });
      setGuardianOpen(false);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Guardian creation failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const studentColumns: ColumnDef<StudentRow>[] = [
    {
      key: "id",
      header: "ID / Admission",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.studentId}</p>
          <p className="text-xs text-muted-foreground">Adm: {row.admissionNumber}</p>
        </div>
      ),
    },
    {
      key: "name",
      header: "Student Name",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          {row.nameBn && <p className="text-xs text-muted-foreground">{row.nameBn}</p>}
        </div>
      ),
    },
    {
      key: "dob",
      header: "DOB",
      cell: (row) => formatDateBD(row.dob),
    },
    {
      key: "roll",
      header: "Roll No",
      cell: (row) => row.currentEnrollment?.rollNo ?? "—",
    },
    {
      key: "status",
      header: "Status",
      cell: (row) => <Badge variant={STATUS_BADGE[row.status]}>{row.status}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <Button size="sm" variant="outline" onClick={() => setPromoteTarget(row)}>
          <ArrowUpRight className="h-3.5 w-3.5" />
          Promote
        </Button>
      ),
    },
  ];

  const guardianColumns: ColumnDef<GuardianRow>[] = [
    {
      key: "name",
      header: "Guardian Name",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          {row.nameBn && <p className="text-xs text-muted-foreground">{row.nameBn}</p>}
        </div>
      ),
    },
    { key: "relation", header: "Relation", cell: (row) => row.relation },
    { key: "phone", header: "Phone (+880)", cell: (row) => row.phone },
    {
      key: "children",
      header: "Linked Children",
      cell: (row) => <Badge variant="secondary">{row.studentIds.length} student(s)</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students & Guardians"
        description="Manage student admissions, section enrollments, promotions, and guardian links."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Students & Guardians" }]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setGuardianOpen(true)}>
              <UserCheck className="h-4 w-4" />
              Link Guardian
            </Button>
            <Button size="sm" onClick={() => setAdmitOpen(true)}>
              <Plus className="h-4 w-4" />
              Admit Student
            </Button>
          </>
        }
      />

      <div className="flex gap-2 border-b border-border pb-3">
        <Button
          size="sm"
          variant={tab === "students" ? "default" : "outline"}
          onClick={() => setTab("students")}
        >
          <GraduationCap className="h-4 w-4" />
          Students
        </Button>
        <Button
          size="sm"
          variant={tab === "guardians" ? "default" : "outline"}
          onClick={() => setTab("guardians")}
        >
          <UserCheck className="h-4 w-4" />
          Guardians ({guardians.length})
        </Button>
      </div>

      {tab === "students" ? (
        <DataTable
          data={students}
          columns={studentColumns}
          getRowKey={(r) => r._id}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search name, ID, or admission no..."
          filterSlot={
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-40"
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              <option value="APPLICANT">APPLICANT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PROMOTED">PROMOTED</option>
              <option value="TRANSFERRED">TRANSFERRED</option>
              <option value="ALUMNI">ALUMNI</option>
            </Select>
          }
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      ) : (
        <DataTable
          data={guardians}
          columns={guardianColumns}
          getRowKey={(r) => r._id}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
        />
      )}

      <Dialog
        open={admitOpen}
        onClose={() => setAdmitOpen(false)}
        title="Admit & Enroll Student"
        description="Creates StudentProfile and session Enrollment atomically."
      >
        <form onSubmit={handleAdmit} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label required>Admission No</Label>
            <Input
              value={admitForm.admissionNumber}
              onChange={(e) => setAdmitForm({ ...admitForm, admissionNumber: e.target.value })}
              placeholder="ADM-2026-001"
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Student ID</Label>
            <Input
              value={admitForm.studentId}
              onChange={(e) => setAdmitForm({ ...admitForm, studentId: e.target.value })}
              placeholder="STU-2026-001"
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Full Name (English)</Label>
            <Input
              value={admitForm.name}
              onChange={(e) => setAdmitForm({ ...admitForm, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label>Full Name (বাংলা)</Label>
            <Input
              value={admitForm.nameBn}
              onChange={(e) => setAdmitForm({ ...admitForm, nameBn: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label required>Date of Birth</Label>
            <Input
              type="date"
              value={admitForm.dob}
              onChange={(e) => setAdmitForm({ ...admitForm, dob: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Gender</Label>
            <Select
              value={admitForm.gender}
              onChange={(e) => setAdmitForm({ ...admitForm, gender: e.target.value })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Session</Label>
            <Select
              value={admitForm.sessionId}
              onChange={(e) => setAdmitForm({ ...admitForm, sessionId: e.target.value })}
              required
            >
              <option value="">Select Session</option>
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Class</Label>
            <Select
              value={admitForm.classId}
              onChange={(e) => setAdmitForm({ ...admitForm, classId: e.target.value })}
              required
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Section</Label>
            <Select
              value={admitForm.sectionId}
              onChange={(e) => setAdmitForm({ ...admitForm, sectionId: e.target.value })}
              required
            >
              <option value="">Select Section</option>
              {sections
                .filter((sec) => !admitForm.classId || sec.classId === admitForm.classId)
                .map((sec) => (
                  <option key={sec._id} value={sec._id}>
                    {sec.name}
                  </option>
                ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Roll Number</Label>
            <Input
              type="number"
              min={1}
              value={admitForm.rollNo}
              onChange={(e) => setAdmitForm({ ...admitForm, rollNo: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label>Primary Guardian Name</Label>
            <Input
              value={admitForm.guardianName}
              onChange={(e) => setAdmitForm({ ...admitForm, guardianName: e.target.value })}
              placeholder="Optional"
            />
          </div>
          <div className="space-y-1">
            <Label>Guardian Phone (+880 / 01...)</Label>
            <Input
              value={admitForm.guardianPhone}
              onChange={(e) => setAdmitForm({ ...admitForm, guardianPhone: e.target.value })}
              placeholder="01712345678"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAdmitOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Admit Student
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(promoteTarget)}
        onClose={() => setPromoteTarget(null)}
        title={`Promote ${promoteTarget?.name ?? "Student"}`}
        description="Creates a new Enrollment for the target session while preserving historical sessions."
      >
        <form onSubmit={handlePromote} className="space-y-3">
          <div className="space-y-1">
            <Label required>Target Session</Label>
            <Select
              value={promoteForm.targetSessionId}
              onChange={(e) =>
                setPromoteForm({ ...promoteForm, targetSessionId: e.target.value })
              }
              required
            >
              <option value="">Select Session</option>
              {sessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Target Class</Label>
            <Select
              value={promoteForm.targetClassId}
              onChange={(e) =>
                setPromoteForm({ ...promoteForm, targetClassId: e.target.value })
              }
              required
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Target Section</Label>
            <Select
              value={promoteForm.targetSectionId}
              onChange={(e) =>
                setPromoteForm({ ...promoteForm, targetSectionId: e.target.value })
              }
              required
            >
              <option value="">Select Section</option>
              {sections.map((sec) => (
                <option key={sec._id} value={sec._id}>
                  {sec.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>New Roll No</Label>
            <Input
              type="number"
              min={1}
              value={promoteForm.newRollNo}
              onChange={(e) => setPromoteForm({ ...promoteForm, newRollNo: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPromoteTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Confirm Promotion
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={guardianOpen}
        onClose={() => setGuardianOpen(false)}
        title="Link Guardian to Student"
      >
        <form onSubmit={handleCreateGuardian} className="space-y-3">
          <div className="space-y-1">
            <Label required>Student</Label>
            <Select
              value={guardianForm.studentId}
              onChange={(e) => setGuardianForm({ ...guardianForm, studentId: e.target.value })}
              required
            >
              <option value="">Select Student</option>
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.studentId} — {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1">
            <Label required>Guardian Name</Label>
            <Input
              value={guardianForm.name}
              onChange={(e) => setGuardianForm({ ...guardianForm, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Phone (+880 / 01...)</Label>
            <Input
              value={guardianForm.phone}
              onChange={(e) => setGuardianForm({ ...guardianForm, phone: e.target.value })}
              placeholder="01712345678"
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Relation</Label>
            <Select
              value={guardianForm.relation}
              onChange={(e) => setGuardianForm({ ...guardianForm, relation: e.target.value })}
            >
              <option value="father">Father</option>
              <option value="mother">Mother</option>
              <option value="guardian">Guardian</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setGuardianOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Link Guardian
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
