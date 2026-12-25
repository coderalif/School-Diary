"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

type TabKey = "profile" | "sessions" | "classes" | "sections" | "holidays";

interface SchoolProfile {
  _id: string;
  name: string;
  nameBn?: string;
  code: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  address?: {
    division?: string;
    district?: string;
    upazila?: string;
    street?: string;
    streetBn?: string;
  };
}

interface AcademicSessionItem {
  _id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface ShiftItem {
  _id: string;
  name: string;
  nameBn?: string;
  startTime: string;
  endTime: string;
}

interface ClassItem {
  _id: string;
  name: string;
  nameBn?: string;
  numericOrder: number;
}

interface SectionItem {
  _id: string;
  sessionId: string;
  classId: string;
  shiftId?: string;
  name: string;
  capacity: number;
}

interface SubjectItem {
  _id: string;
  classId: string;
  name: string;
  nameBn?: string;
  code: string;
  isOptional: boolean;
}

interface HolidayItem {
  _id: string;
  sessionId: string;
  title: string;
  titleBn?: string;
  type: "government" | "school";
  startDate: string;
  endDate: string;
}

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "profile", label: "School Profile", icon: Building2 },
  { key: "sessions", label: "Academic Sessions", icon: Calendar },
  { key: "classes", label: "Shifts & Classes", icon: GraduationCap },
  { key: "sections", label: "Sections & Subjects", icon: Layers },
  { key: "holidays", label: "Holidays", icon: Clock },
];

async function apiJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
  });
  const payload = (await res.json()) as {
    success: boolean;
    data?: T;
    error?: { message: string };
  };
  if (!res.ok || !payload.success) {
    throw new Error(payload.error?.message ?? "Request failed");
  }
  return payload.data as T;
}

export function AcademicsWorkspace() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState<TabKey>("profile");
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [school, setSchool] = React.useState<SchoolProfile | null>(null);
  const [sessions, setSessions] = React.useState<AcademicSessionItem[]>([]);
  const [shifts, setShifts] = React.useState<ShiftItem[]>([]);
  const [classes, setClasses] = React.useState<ClassItem[]>([]);
  const [sections, setSections] = React.useState<SectionItem[]>([]);
  const [subjects, setSubjects] = React.useState<SubjectItem[]>([]);
  const [holidays, setHolidays] = React.useState<HolidayItem[]>([]);

  // Form states
  const [sessionForm, setSessionForm] = React.useState({
    name: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
  });
  const [shiftForm, setShiftForm] = React.useState({
    name: "",
    nameBn: "",
    startTime: "08:00",
    endTime: "12:30",
  });
  const [classForm, setClassForm] = React.useState({
    name: "",
    nameBn: "",
    numericOrder: "1",
  });
  const [sectionForm, setSectionForm] = React.useState({
    sessionId: "",
    classId: "",
    shiftId: "",
    name: "",
    capacity: "40",
  });
  const [subjectForm, setSubjectForm] = React.useState({
    classId: "",
    name: "",
    nameBn: "",
    code: "",
    isOptional: false,
  });
  const [holidayForm, setHolidayForm] = React.useState({
    sessionId: "",
    title: "",
    titleBn: "",
    type: "school" as "government" | "school",
    startDate: "",
    endDate: "",
  });

  const [deleteTarget, setDeleteTarget] = React.useState<{
    label: string;
    endpoint: string;
  } | null>(null);

  const fetchAllData = React.useCallback(async () => {
    const [
      schoolData,
      sessionData,
      shiftData,
      classData,
      sectionData,
      subjectData,
      holidayData,
    ] = await Promise.all([
      apiJson<SchoolProfile | null>("/api/v1/academics/school"),
      apiJson<AcademicSessionItem[]>("/api/v1/academics/sessions"),
      apiJson<ShiftItem[]>("/api/v1/academics/shifts"),
      apiJson<ClassItem[]>("/api/v1/academics/classes"),
      apiJson<SectionItem[]>("/api/v1/academics/sections"),
      apiJson<SubjectItem[]>("/api/v1/academics/subjects"),
      apiJson<HolidayItem[]>("/api/v1/academics/holidays"),
    ]);
    return {
      schoolData,
      sessionData,
      shiftData,
      classData,
      sectionData,
      subjectData,
      holidayData,
    };
  }, []);

  const applyFetchedData = React.useCallback(
    (data: Awaited<ReturnType<typeof fetchAllData>>) => {
      setSchool(data.schoolData);
      setSessions(data.sessionData);
      setShifts(data.shiftData);
      setClasses(data.classData);
      setSections(data.sectionData);
      setSubjects(data.subjectData);
      setHolidays(data.holidayData);
    },
    []
  );

  const loadAll = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAllData();
      applyFetchedData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load academic setup.");
    } finally {
      setIsLoading(false);
    }
  }, [applyFetchedData, fetchAllData]);

  React.useEffect(() => {
    let active = true;
    fetchAllData()
      .then((data) => {
        if (active) applyFetchedData(data);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load academic setup.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyFetchedData, fetchAllData]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setIsSaving(true);
    try {
      const updated = await apiJson<SchoolProfile>("/api/v1/academics/school", {
        method: "PATCH",
        body: JSON.stringify({
          name: school.name,
          nameBn: school.nameBn ?? "",
          phone: school.phone ?? "",
          email: school.email ?? "",
          logoUrl: school.logoUrl ?? "",
          address: school.address ?? {},
        }),
      });
      setSchool(updated);
      toast({ type: "success", title: "School profile updated" });
    } catch (err) {
      toast({
        type: "error",
        title: "Update failed",
        description: err instanceof Error ? err.message : "Invalid school data",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !school) return;
    setIsSaving(true);
    try {
      const sign = await apiJson<{
        cloudName: string;
        apiKey: string;
        timestamp: number;
        folder: string;
        signature: string;
      }>("/api/v1/uploads/sign", {
        method: "POST",
        body: JSON.stringify({ mimeType: file.type, sizeBytes: file.size }),
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", sign.apiKey);
      formData.append("timestamp", String(sign.timestamp));
      formData.append("folder", sign.folder);
      formData.append("signature", sign.signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`,
        { method: "POST", body: formData }
      );
      const uploadJson = (await uploadRes.json()) as { secure_url?: string };
      if (!uploadRes.ok || !uploadJson.secure_url) {
        throw new Error("Cloudinary upload failed");
      }

      setSchool({ ...school, logoUrl: uploadJson.secure_url });
      toast({ type: "success", title: "Logo uploaded. Click Save Profile to persist." });
    } catch (err) {
      toast({
        type: "error",
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload logo",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async (
    endpoint: string,
    payload: unknown,
    successTitle: string,
    reset: () => void
  ) => {
    setIsSaving(true);
    try {
      await apiJson(endpoint, { method: "POST", body: JSON.stringify(payload) });
      toast({ type: "success", title: successTitle });
      reset();
      await loadAll();
    } catch (err) {
      toast({
        type: "error",
        title: "Action failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSaving(true);
    try {
      await apiJson(deleteTarget.endpoint, { method: "DELETE" });
      toast({ type: "success", title: `${deleteTarget.label} deleted` });
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      toast({
        type: "error",
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Unable to delete record",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <LoadingState message="Loading school & academic setup..." />;
  if (error) return <ErrorState message={error} onRetry={loadAll} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="School & Academic Setup"
        description="Configure your school profile, academic sessions, shifts, classes, sections, subjects, and holidays."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "School & Academics" },
        ]}
        actions={
          <Link
            href="/admin/routine"
            className="inline-flex min-h-[44px] sm:min-h-0 sm:h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary/60"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            Class Routine
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <Button
              key={tab.key}
              type="button"
              variant={active ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab(tab.key)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </Button>
          );
        })}
      </div>

      {activeTab === "profile" && (
        <Card>
          <CardHeader>
            <CardTitle>School Profile (Bangladesh Configuration)</CardTitle>
            <CardDescription>
              Timezone: Asia/Dhaka • Currency: BDT (৳) • Supports English &amp; বাংলা names
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!school ? (
              <EmptyState
                title="No school profile found"
                description="Ensure your account is linked to an active school record."
              />
            ) : (
              <form onSubmit={handleProfileSave} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="schoolName" required>
                    School Name (English)
                  </Label>
                  <Input
                    id="schoolName"
                    value={school.name}
                    onChange={(e) => setSchool({ ...school, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="schoolNameBn">School Name (বাংলা)</Label>
                  <Input
                    id="schoolNameBn"
                    value={school.nameBn ?? ""}
                    onChange={(e) => setSchool({ ...school, nameBn: e.target.value })}
                    placeholder="ঢাকা আইডিয়াল মডেল স্কুল"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="schoolPhone">Phone (+880)</Label>
                  <Input
                    id="schoolPhone"
                    value={school.phone ?? ""}
                    onChange={(e) => setSchool({ ...school, phone: e.target.value })}
                    placeholder="+8801712345678"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="schoolEmail">Official Email</Label>
                  <Input
                    id="schoolEmail"
                    type="email"
                    value={school.email ?? ""}
                    onChange={(e) => setSchool({ ...school, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="division">Division</Label>
                  <Input
                    id="division"
                    value={school.address?.division ?? ""}
                    onChange={(e) =>
                      setSchool({
                        ...school,
                        address: { ...school.address, division: e.target.value },
                      })
                    }
                    placeholder="Dhaka"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="district">District / Upazila</Label>
                  <Input
                    id="district"
                    value={school.address?.district ?? ""}
                    onChange={(e) =>
                      setSchool({
                        ...school,
                        address: { ...school.address, district: e.target.value },
                      })
                    }
                    placeholder="Dhaka / Mirpur"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="logoUpload">School Logo (Cloudinary)</Label>
                  <div className="flex flex-wrap items-center gap-3">
                    <Input
                      id="logoUrl"
                      value={school.logoUrl ?? ""}
                      onChange={(e) => setSchool({ ...school, logoUrl: e.target.value })}
                      placeholder="https://res.cloudinary.com/..."
                      className="flex-1"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-secondary">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Upload Logo
                      <input
                        id="logoUpload"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" isLoading={isSaving}>
                    Save School Profile
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "sessions" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Create Academic Session</CardTitle>
              <CardDescription>e.g. 2026 Academic Year</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreate(
                    "/api/v1/academics/sessions",
                    sessionForm,
                    "Academic session created",
                    () => setSessionForm({ name: "", startDate: "", endDate: "", isCurrent: false })
                  );
                }}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="sessName" required>
                    Session Name
                  </Label>
                  <Input
                    id="sessName"
                    value={sessionForm.name}
                    onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })}
                    placeholder="2026"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sessStart" required>
                    Start Date
                  </Label>
                  <Input
                    id="sessStart"
                    type="date"
                    value={sessionForm.startDate}
                    onChange={(e) => setSessionForm({ ...sessionForm, startDate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sessEnd" required>
                    End Date
                  </Label>
                  <Input
                    id="sessEnd"
                    type="date"
                    value={sessionForm.endDate}
                    onChange={(e) => setSessionForm({ ...sessionForm, endDate: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" isLoading={isSaving}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Session
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Academic Sessions ({sessions.length})</CardTitle>
              <CardDescription>
                Only one session can be active per school at a time (enforced via transaction).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {sessions.length === 0 ? (
                <EmptyState
                  title="No sessions yet"
                  description="Create your first academic session (e.g., 2026)."
                />
              ) : (
                sessions.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.name}</span>
                        {item.isCurrent && <Badge variant="success">Active Session</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDateBD(item.startDate)} — {formatDateBD(item.endDate)}
                      </p>
                    </div>
                    {!item.isCurrent && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isSaving}
                        onClick={() =>
                          void handleCreate(
                            `/api/v1/academics/sessions/${item._id}/activate`,
                            {},
                            `Session ${item.name} activated`,
                            () => {}
                          )
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Set Active
                      </Button>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "classes" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Shifts ({shifts.length})</CardTitle>
              <CardDescription>Configure Morning / Day shifts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreate(
                    "/api/v1/academics/shifts",
                    shiftForm,
                    "Shift created",
                    () => setShiftForm({ name: "", nameBn: "", startTime: "08:00", endTime: "12:30" })
                  );
                }}
                className="grid gap-2 sm:grid-cols-3"
              >
                <Input
                  placeholder="Shift (Morning)"
                  value={shiftForm.name}
                  onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
                  required
                />
                <Input
                  type="time"
                  value={shiftForm.startTime}
                  onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                  required
                />
                <Button type="submit" size="sm" isLoading={isSaving}>
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </form>
              {shifts.map((s) => (
                <div key={s._id} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span>
                    <strong>{s.name}</strong> ({s.startTime} – {s.endTime})
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete shift ${s.name}`}
                    onClick={() =>
                      setDeleteTarget({
                        label: `Shift "${s.name}"`,
                        endpoint: `/api/v1/academics/shifts/${s._id}`,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Classes ({classes.length})</CardTitle>
              <CardDescription>Configurable classes (e.g. Class 1 – Class 10)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreate(
                    "/api/v1/academics/classes",
                    classForm,
                    "Class created",
                    () => setClassForm({ name: "", nameBn: "", numericOrder: "1" })
                  );
                }}
                className="grid gap-2 sm:grid-cols-3"
              >
                <Input
                  placeholder="Class 6"
                  value={classForm.name}
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                  required
                />
                <Input
                  type="number"
                  min={0}
                  max={20}
                  placeholder="Order"
                  value={classForm.numericOrder}
                  onChange={(e) => setClassForm({ ...classForm, numericOrder: e.target.value })}
                  required
                />
                <Button type="submit" size="sm" isLoading={isSaving}>
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </form>
              {classes.map((c) => (
                <div key={c._id} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span>
                    <strong>{c.name}</strong> (Order {c.numericOrder})
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete class ${c.name}`}
                    onClick={() =>
                      setDeleteTarget({
                        label: `Class "${c.name}"`,
                        endpoint: `/api/v1/academics/classes/${c._id}`,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "sections" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Sections ({sections.length})</CardTitle>
              <CardDescription>Unique per school, session, class &amp; name</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreate(
                    "/api/v1/academics/sections",
                    sectionForm,
                    "Section created",
                    () => setSectionForm({ ...sectionForm, name: "", capacity: "40" })
                  );
                }}
                className="grid gap-2 sm:grid-cols-2"
              >
                <Select
                  value={sectionForm.sessionId}
                  onChange={(e) => setSectionForm({ ...sectionForm, sessionId: e.target.value })}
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
                  value={sectionForm.classId}
                  onChange={(e) => setSectionForm({ ...sectionForm, classId: e.target.value })}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Input
                  placeholder="Section (e.g. A)"
                  value={sectionForm.name}
                  onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                  required
                />
                <Button type="submit" size="sm" isLoading={isSaving}>
                  <Plus className="h-4 w-4" /> Add Section
                </Button>
              </form>
              {sections.map((sec) => (
                <div key={sec._id} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span>
                    Section <strong>{sec.name}</strong> (Cap: {sec.capacity})
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete section ${sec.name}`}
                    onClick={() =>
                      setDeleteTarget({
                        label: `Section "${sec.name}"`,
                        endpoint: `/api/v1/academics/sections/${sec._id}`,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subjects ({subjects.length})</CardTitle>
              <CardDescription>Unique subject code per school &amp; class</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleCreate(
                    "/api/v1/academics/subjects",
                    subjectForm,
                    "Subject created",
                    () => setSubjectForm({ ...subjectForm, name: "", nameBn: "", code: "" })
                  );
                }}
                className="grid gap-2 sm:grid-cols-2"
              >
                <Select
                  value={subjectForm.classId}
                  onChange={(e) => setSubjectForm({ ...subjectForm, classId: e.target.value })}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Input
                  placeholder="Code (BAN101)"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  required
                />
                <Input
                  placeholder="Subject Name"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  required
                />
                <Button type="submit" size="sm" isLoading={isSaving}>
                  <Plus className="h-4 w-4" /> Add Subject
                </Button>
              </form>
              {subjects.map((sub) => (
                <div key={sub._id} className="flex items-center justify-between rounded-md border p-2.5 text-sm">
                  <span>
                    <strong>{sub.code}</strong> — {sub.name}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete subject ${sub.name}`}
                    onClick={() =>
                      setDeleteTarget({
                        label: `Subject "${sub.name}"`,
                        endpoint: `/api/v1/academics/subjects/${sub._id}`,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "holidays" && (
        <Card>
          <CardHeader>
            <CardTitle>Academic Holidays ({holidays.length})</CardTitle>
            <CardDescription>Government and school-specific holidays</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleCreate(
                  "/api/v1/academics/holidays",
                  holidayForm,
                  "Holiday added",
                  () =>
                    setHolidayForm({
                      ...holidayForm,
                      title: "",
                      titleBn: "",
                      startDate: "",
                      endDate: "",
                    })
                );
              }}
              className="grid gap-2 sm:grid-cols-5"
            >
              <Select
                value={holidayForm.sessionId}
                onChange={(e) => setHolidayForm({ ...holidayForm, sessionId: e.target.value })}
                required
              >
                <option value="">Session</option>
                {sessions.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <Input
                placeholder="Holiday title"
                value={holidayForm.title}
                onChange={(e) => setHolidayForm({ ...holidayForm, title: e.target.value })}
                required
              />
              <Input
                type="date"
                value={holidayForm.startDate}
                onChange={(e) => setHolidayForm({ ...holidayForm, startDate: e.target.value })}
                required
              />
              <Input
                type="date"
                value={holidayForm.endDate}
                onChange={(e) => setHolidayForm({ ...holidayForm, endDate: e.target.value })}
                required
              />
              <Button type="submit" size="sm" isLoading={isSaving}>
                <Plus className="h-4 w-4" /> Add Holiday
              </Button>
            </form>
            {holidays.map((h) => (
              <div key={h._id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <span className="font-medium">{h.title}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    ({formatDateBD(h.startDate)} – {formatDateBD(h.endDate)})
                  </span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete holiday ${h.title}`}
                  onClick={() =>
                    setDeleteTarget({
                      label: `Holiday "${h.title}"`,
                      endpoint: `/api/v1/academics/holidays/${h._id}`,
                    })
                  }
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Confirm Deletion"
        description={`Are you sure you want to delete ${deleteTarget?.label ?? "this record"}? This action cannot be undone.`}
        confirmLabel="Delete"
        isLoading={isSaving}
      />
    </div>
  );
}
