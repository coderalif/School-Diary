"use client";

import * as React from "react";
import { Briefcase, Link2, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type ColumnDef } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";

interface TeacherRow {
  _id: string;
  employeeId: string;
  name: string;
  nameBn?: string;
  phone: string;
  designation: string;
  employmentStatus: string;
}

interface StaffRow {
  _id: string;
  employeeId: string;
  name: string;
  phone: string;
  department: string;
  designation: string;
  employmentStatus: string;
}

interface RefOption {
  _id: string;
  name: string;
  classId?: string;
}

export function TeachersWorkspace() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"teachers" | "staff">("teachers");
  const [teachers, setTeachers] = React.useState<TeacherRow[]>([]);
  const [staff, setStaff] = React.useState<StaffRow[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [classes, setClasses] = React.useState<RefOption[]>([]);
  const [sections, setSections] = React.useState<RefOption[]>([]);
  const [subjects, setSubjects] = React.useState<RefOption[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [teacherOpen, setTeacherOpen] = React.useState(false);
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [staffOpen, setStaffOpen] = React.useState(false);

  const [teacherForm, setTeacherForm] = React.useState({
    employeeId: "",
    name: "",
    nameBn: "",
    phone: "",
    designation: "Assistant Teacher",
    qualification: "",
  });

  const [assignForm, setAssignForm] = React.useState({
    sessionId: "",
    teacherId: "",
    classId: "",
    sectionId: "",
    subjectId: "",
    isClassTeacher: false,
  });

  const [staffForm, setStaffForm] = React.useState({
    employeeId: "",
    name: "",
    phone: "",
    department: "Administration",
    designation: "Office Assistant",
  });

  const fetchAll = React.useCallback(async () => {
    const [tRes, sRes, sessRes, clsRes, secRes, subRes] = await Promise.all([
      fetch("/api/v1/people/teachers"),
      fetch("/api/v1/people/staff"),
      fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),
      fetch("/api/v1/academics/sections"),
      fetch("/api/v1/academics/subjects"),
    ]);
    const tJson = await tRes.json();
    const sJson = await sRes.json();
    const sessJson = await sessRes.json();
    const clsJson = await clsRes.json();
    const secJson = await secRes.json();
    const subJson = await subRes.json();

    if (!tRes.ok || !tJson.success) {
      throw new Error(tJson.error?.message ?? "Failed to load teachers.");
    }

    return {
      teachers: (tJson.data.teachers ?? []) as TeacherRow[],
      staff: (sJson.data ?? []) as StaffRow[],
      sessions: (sessJson.data ?? []) as RefOption[],
      classes: (clsJson.data ?? []) as RefOption[],
      sections: (secJson.data ?? []) as RefOption[],
      subjects: (subJson.data ?? []) as RefOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setTeachers(d.teachers);
      setStaff(d.staff);
      setSessions(d.sessions);
      setClasses(d.classes);
      setSections(d.sections);
      setSubjects(d.subjects);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load people.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setTeachers(d.teachers);
        setStaff(d.staff);
        setSessions(d.sessions);
        setClasses(d.classes);
        setSections(d.sections);
        setSubjects(d.subjects);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load people.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const submitJson = async (
    url: string,
    payload: unknown,
    successTitle: string,
    onDone: () => void
  ) => {
    setIsSaving(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Request failed");
      }
      toast({ type: "success", title: successTitle });
      onDone();
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Operation failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const teacherColumns: ColumnDef<TeacherRow>[] = [
    { key: "emp", header: "Employee ID", cell: (r) => r.employeeId },
    {
      key: "name",
      header: "Teacher Name",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.name}</p>
          {r.nameBn && <p className="text-xs text-muted-foreground">{r.nameBn}</p>}
        </div>
      ),
    },
    { key: "designation", header: "Designation", cell: (r) => r.designation },
    { key: "phone", header: "Phone (+880)", cell: (r) => r.phone },
    {
      key: "status",
      header: "Status",
      cell: (r) => <Badge variant="success">{r.employmentStatus}</Badge>,
    },
  ];

  const staffColumns: ColumnDef<StaffRow>[] = [
    { key: "emp", header: "Employee ID", cell: (r) => r.employeeId },
    { key: "name", header: "Name", cell: (r) => r.name },
    { key: "dept", header: "Department", cell: (r) => r.department },
    { key: "designation", header: "Designation", cell: (r) => r.designation },
    { key: "phone", header: "Phone (+880)", cell: (r) => r.phone },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers & Staff"
        description="Manage teaching faculty, class/subject assignments, and administrative staff."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Teachers & Staff" }]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setAssignOpen(true)}>
              <Link2 className="h-4 w-4" />
              Assign Subject
            </Button>
            <Button variant="outline" size="sm" onClick={() => setStaffOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Staff
            </Button>
            <Button size="sm" onClick={() => setTeacherOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Teacher
            </Button>
          </>
        }
      />

      <div className="flex gap-2 border-b border-border pb-3">
        <Button
          size="sm"
          variant={tab === "teachers" ? "default" : "outline"}
          onClick={() => setTab("teachers")}
        >
          <Users className="h-4 w-4" />
          Teachers ({teachers.length})
        </Button>
        <Button
          size="sm"
          variant={tab === "staff" ? "default" : "outline"}
          onClick={() => setTab("staff")}
        >
          <Briefcase className="h-4 w-4" />
          Staff ({staff.length})
        </Button>
      </div>

      {tab === "teachers" ? (
        <DataTable
          data={teachers}
          columns={teacherColumns}
          getRowKey={(r) => r._id}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
        />
      ) : (
        <DataTable
          data={staff}
          columns={staffColumns}
          getRowKey={(r) => r._id}
          isLoading={isLoading}
          error={error}
          onRetry={reload}
        />
      )}

      <Dialog open={teacherOpen} onClose={() => setTeacherOpen(false)} title="Add Teacher">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitJson("/api/v1/people/teachers", teacherForm, "Teacher added", () =>
              setTeacherOpen(false)
            );
          }}
          className="space-y-3"
        >
          <div className="space-y-1">
            <Label required>Employee ID</Label>
            <Input
              value={teacherForm.employeeId}
              onChange={(e) => setTeacherForm({ ...teacherForm, employeeId: e.target.value })}
              placeholder="TCH-001"
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Name (English)</Label>
            <Input
              value={teacherForm.name}
              onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label>Name (বাংলা)</Label>
            <Input
              value={teacherForm.nameBn}
              onChange={(e) => setTeacherForm({ ...teacherForm, nameBn: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label required>Phone (+880 / 01...)</Label>
            <Input
              value={teacherForm.phone}
              onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
              placeholder="01712345678"
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Designation</Label>
            <Input
              value={teacherForm.designation}
              onChange={(e) => setTeacherForm({ ...teacherForm, designation: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTeacherOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save Teacher
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Teacher to Class/Section/Subject"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitJson(
              "/api/v1/people/teachers/assignments",
              assignForm,
              "Teacher assigned",
              () => setAssignOpen(false)
            );
          }}
          className="space-y-3"
        >
          <Select
            value={assignForm.sessionId}
            onChange={(e) => setAssignForm({ ...assignForm, sessionId: e.target.value })}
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
            value={assignForm.teacherId}
            onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
            required
          >
            <option value="">Select Teacher</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} ({t.employeeId})
              </option>
            ))}
          </Select>
          <Select
            value={assignForm.classId}
            onChange={(e) => setAssignForm({ ...assignForm, classId: e.target.value })}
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
            value={assignForm.sectionId}
            onChange={(e) => setAssignForm({ ...assignForm, sectionId: e.target.value })}
            required
          >
            <option value="">Select Section</option>
            {sections.map((sec) => (
              <option key={sec._id} value={sec._id}>
                {sec.name}
              </option>
            ))}
          </Select>
          <Select
            value={assignForm.subjectId}
            onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
            required
          >
            <option value="">Select Subject</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.name}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save Assignment
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={staffOpen} onClose={() => setStaffOpen(false)} title="Add Staff Member">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitJson("/api/v1/people/staff", staffForm, "Staff member added", () =>
              setStaffOpen(false)
            );
          }}
          className="space-y-3"
        >
          <Input
            placeholder="Employee ID (STF-001)"
            value={staffForm.employeeId}
            onChange={(e) => setStaffForm({ ...staffForm, employeeId: e.target.value })}
            required
          />
          <Input
            placeholder="Full Name"
            value={staffForm.name}
            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
            required
          />
          <Input
            placeholder="Phone (01712345678)"
            value={staffForm.phone}
            onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
            required
          />
          <Input
            placeholder="Department"
            value={staffForm.department}
            onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
            required
          />
          <Input
            placeholder="Designation"
            value={staffForm.designation}
            onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStaffOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save Staff
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
