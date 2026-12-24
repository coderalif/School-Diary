"use client";

import * as React from "react";
import { Bell, Plus, Trash2 } from "lucide-react";
import { formatDateBD } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface NoticeItem {
  _id: string;
  title: string;
  content: string;
  audience: string;
  channel: string;
  deliveryStatus: "QUEUED" | "SENT" | "FAILED";
  deliveryError?: string;
  publishedAt: string;
}

interface ClassOption {
  _id: string;
  name: string;
}

const DELIVERY_BADGE: Record<NoticeItem["deliveryStatus"], "success" | "warning" | "destructive"> = {
  SENT: "success",
  QUEUED: "warning",
  FAILED: "destructive",
};

export function NoticesWorkspace({ canCreate = false }: { canCreate?: boolean }) {
  const { toast } = useToast();
  const [notices, setNotices] = React.useState<NoticeItem[]>([]);
  const [classes, setClasses] = React.useState<ClassOption[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [form, setForm] = React.useState({
    title: "",
    content: "",
    audience: "ALL",
    targetClassId: "",
    channel: "IN_APP",
  });

  const fetchAll = React.useCallback(async () => {
    const [nRes, cRes] = await Promise.all([
      fetch("/api/v1/notices"),
      fetch("/api/v1/academics/classes"),
    ]);
    const [nJson, cJson] = await Promise.all([nRes.json(), cRes.json()]);
    if (!nRes.ok || !nJson.success) {
      throw new Error(nJson.error?.message ?? "Failed to load notices.");
    }
    return {
      notices: (nJson.data ?? []) as NoticeItem[],
      classes: (cJson.data ?? []) as ClassOption[],
    };
  }, []);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setNotices(d.notices);
      setClasses(d.classes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notices.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setNotices(d.notices);
        setClasses(d.classes);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load notices.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          targetClassId: form.audience === "CLASS" ? form.targetClassId : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Failed to publish notice.");
      }
      toast({ type: "success", title: "Notice published" });
      setOpen(false);
      setForm({ title: "", content: "", audience: "ALL", targetClassId: "", channel: "IN_APP" });
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Publish failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/notices/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        toast({ type: "success", title: "Notice deleted" });
        setDeleteId(null);
        await reload();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices & Announcements"
        description="Targeted school announcements with delivery status tracking."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Publish Notice
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <LoadingState message="Loading notices..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : notices.length === 0 ? (
        <EmptyState
          title="No notices available"
          description="Published school and class announcements will appear here."
          icon={<Bell className="h-6 w-6" />}
        />
      ) : (
        <div className="space-y-3">
          {notices.map((n) => (
            <Card key={n._id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{n.audience}</Badge>
                      <Badge variant={DELIVERY_BADGE[n.deliveryStatus]}>
                        {n.channel}: {n.deliveryStatus}
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{n.title}</CardTitle>
                    <CardDescription>Published: {formatDateBD(n.publishedAt)}</CardDescription>
                  </div>
                  {canCreate && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Delete notice"
                      onClick={() => setDeleteId(n._id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm text-foreground">{n.content}</p>
                {n.deliveryError && (
                  <p className="mt-2 text-xs text-destructive">{n.deliveryError}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title="Publish Notice">
        <form onSubmit={handlePublish} className="space-y-3">
          <div className="space-y-1">
            <Label required>Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Select
              value={form.audience}
              onChange={(e) => setForm({ ...form, audience: e.target.value })}
            >
              <option value="ALL">All School</option>
              <option value="TEACHER">Teachers Only</option>
              <option value="STUDENT">Students Only</option>
              <option value="PARENT">Parents Only</option>
              <option value="ACCOUNTANT">Accountants</option>
              <option value="CLASS">Specific Class</option>
            </Select>
            <Select
              value={form.channel}
              onChange={(e) => setForm({ ...form, channel: e.target.value })}
            >
              <option value="IN_APP">In-App (Immediate)</option>
              <option value="EMAIL">Email</option>
              <option value="SMS">SMS (Adapter)</option>
            </Select>
          </div>
          {form.audience === "CLASS" && (
            <Select
              value={form.targetClassId}
              onChange={(e) => setForm({ ...form, targetClassId: e.target.value })}
              required
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
          <div className="space-y-1">
            <Label required>Message</Label>
            <Textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Publish
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Notice"
        description="Remove this notice permanently?"
        confirmLabel="Delete"
        isLoading={isSaving}
      />
    </div>
  );
}
