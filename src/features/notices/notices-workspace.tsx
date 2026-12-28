"use client";

import * as React from "react";
import { Bell, Plus, Search, Trash2 } from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface NoticeItem {
  _id: string; title: string; content: string; audience: string;
  channel: string; deliveryStatus: "QUEUED" | "SENT" | "FAILED";
  deliveryError?: string; publishedAt: string;
}
interface ClassOption { _id: string; name: string; }

const DELIVERY_BADGE: Record<NoticeItem["deliveryStatus"], "success" | "warning" | "destructive"> = {
  SENT: "success", QUEUED: "warning", FAILED: "destructive",
};

export function NoticesWorkspace({ canCreate = false }: { canCreate?: boolean }) {
  const { toast } = useToast();
  const [notices,  setNotices]  = React.useState<NoticeItem[]>([]);
  const [classes,  setClasses]  = React.useState<ClassOption[]>([]);
  const [isLoading,setIsLoading]= React.useState(true);
  const [error,    setError]    = React.useState<string | null>(null);
  const [open,     setOpen]     = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [audienceFilter, setAudienceFilter] = React.useState("ALL_FILTER");

  const filteredNotices = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices.filter((n) => {
      if (audienceFilter !== "ALL_FILTER" && n.audience !== audienceFilter) return false;
      if (q && !`${n.title} ${n.content}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [audienceFilter, notices, searchQuery]);

  const [form, setForm] = React.useState({ title: "", content: "", audience: "ALL", targetClassId: "", channel: "IN_APP" });

  const fetchAll = React.useCallback(async () => {
    const [nRes, cRes] = await Promise.all([fetch("/api/v1/notices"), fetch("/api/v1/academics/classes")]);
    const [nJson, cJson] = await Promise.all([nRes.json(), cRes.json()]);
    if (!nRes.ok || !nJson.success) throw new Error(nJson.error?.message ?? "Failed to load notices.");
    return { notices: (nJson.data ?? []) as NoticeItem[], classes: (cJson.data ?? []) as ClassOption[] };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true); setError(null);
    try { const d = await fetchAll(); setNotices(d.notices); setClasses(d.classes); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to load notices."); }
    finally { setIsLoading(false); }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll().then((d) => {
      if (!active) return;
      setNotices(d.notices); setClasses(d.classes);
      if (canCreate && typeof window !== "undefined") {
        const sp = new URLSearchParams(window.location.search);
        const draftTitle = sp.get("draftTitle");
        const draftBody = sp.get("draftBody");
        if (draftTitle || draftBody) {
          setForm((prev) => ({
            ...prev,
            title: draftTitle ?? prev.title,
            content: draftBody ?? prev.content,
          }));
          setOpen(true);
        }
      }
    })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : "Failed to load notices."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [canCreate, fetchAll]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      const res  = await fetch("/api/v1/notices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, targetClassId: form.audience === "CLASS" ? form.targetClassId : undefined }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to publish notice.");
      toast({ type: "success", title: "Notice published" });
      setOpen(false);
      setForm({ title: "", content: "", audience: "ALL", targetClassId: "", channel: "IN_APP" });
      await reload();
    } catch (err) { toast({ type: "error", title: "Publish failed", description: err instanceof Error ? err.message : "Validation error" }); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteId) return; setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/notices/${deleteId}`, { method: "DELETE" });
      if (res.ok) { toast({ type: "success", title: "Notice deleted" }); setDeleteId(null); await reload(); }
    } finally { setIsSaving(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices & Announcements"
        description="Targeted school announcements with delivery status tracking."
        actions={canCreate ? (
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Publish Notice
          </Button>
        ) : undefined}
      />

      {isLoading ? <LoadingState message="Loading notices..." /> : error ? <ErrorState message={error} onRetry={reload} /> : notices.length === 0 ? (
        <EmptyState title="No notices available" description="Published school and class announcements will appear here." icon={<Bell className="h-6 w-6" />} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notices by title or keyword..."
                aria-label="Search notices"
                className="pl-9"
              />
            </div>
            <Select
              aria-label="Filter notices by audience"
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value)}
              className="sm:w-44"
            >
              <option value="ALL_FILTER">All Audiences</option>
              <option value="ALL">Whole School</option>
              <option value="CLASS">Specific Class</option>
              <option value="PARENT">Parents</option>
              <option value="STUDENT">Students</option>
              <option value="TEACHER">Teachers</option>
              <option value="ACCOUNTANT">Accountants</option>
            </Select>
          </div>

          {filteredNotices.length === 0 ? (
            <EmptyState
              title="No matching notices"
              description="Try adjusting your search or audience filter."
              icon={<Bell className="h-6 w-6" />}
            />
          ) : (
            <div className="space-y-3">
              {filteredNotices.map((n, i) => (
                <Card key={n._id} className={`animate-fade-up card-interactive hover:border-primary/30 stagger-${Math.min(i + 1, 4)}`}>
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{n.audience}</Badge>
                          <Badge variant={DELIVERY_BADGE[n.deliveryStatus]}>{n.channel}: {n.deliveryStatus}</Badge>
                        </div>
                        <CardTitle className="text-base leading-snug">{n.title}</CardTitle>
                        <CardDescription>Published: {formatDateBD(n.publishedAt)}</CardDescription>
                      </div>
                      {canCreate && (
                        <Button size="icon" variant="ghost" aria-label="Delete notice" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteId(n._id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{n.content}</p>
                    {n.deliveryError && (
                      <p className="mt-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{n.deliveryError}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title="Publish Notice">
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="space-y-1.5">
            <Label required>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. School closed for Eid holidays" required />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                <option value="ALL">All School</option>
                <option value="TEACHER">Teachers Only</option>
                <option value="STUDENT">Students Only</option>
                <option value="PARENT">Parents Only</option>
                <option value="ACCOUNTANT">Accountants</option>
                <option value="CLASS">Specific Class</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Channel</Label>
              <Select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
                <option value="IN_APP">In-App (Immediate)</option>
                <option value="EMAIL">Email</option>
                <option value="SMS">SMS (Adapter)</option>
              </Select>
            </div>
          </div>
          {form.audience === "CLASS" && (
            <div className="space-y-1.5">
              <Label>Target Class</Label>
              <Select value={form.targetClassId} onChange={(e) => setForm({ ...form, targetClassId: e.target.value })} required>
                <option value="">Select Class</option>
                {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label required>Message</Label>
            <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Enter the full announcement text…" required />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>Publish</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Notice" description="Remove this notice permanently?" confirmLabel="Delete" isLoading={isSaving} />
    </div>
  );
}
