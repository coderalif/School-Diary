"use client";

import * as React from "react";
import { CheckCircle2, CreditCard, Download, Layers, Plus, Printer, Wallet } from "lucide-react";
import { bdtToPaisa, formatBDTFromPaisa, formatDateBD } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface InvoiceItem {
  _id: string; invoiceNumber: string; totalPaisa: number; paidPaisa: number;
  dueDate: string; status: "UNPAID" | "PARTIAL" | "PAID" | "CANCELLED";
}
interface TransactionItem {
  _id: string; receiptNumber: string; amountPaisa: number; method: string;
  slipReference?: string; approvalStatus: "PENDING" | "APPROVED" | "REJECTED"; paidAt: string;
}
interface FeeStructureItem {
  _id: string; sessionId: string; classId: string; name: string;
  category: "admission" | "tuition" | "exam" | "transport" | "other";
  amountPaisa: number; frequency: "one_time" | "monthly" | "term";
}
interface RefOption { _id: string; name: string; studentId?: string; isActive?: boolean; isCurrent?: boolean; }

const INV_STATUS_VARIANT: Record<InvoiceItem["status"], "success" | "warning" | "destructive" | "secondary"> = {
  PAID: "success", PARTIAL: "warning", UNPAID: "destructive", CANCELLED: "secondary",
};
const TXN_STATUS_VARIANT: Record<TransactionItem["approvalStatus"], "success" | "warning" | "destructive"> = {
  APPROVED: "success", PENDING: "warning", REJECTED: "destructive",
};

export function BillingWorkspace({
  canManage = false,
  defaultTab = "ledger",
}: {
  canManage?: boolean;
  defaultTab?: "ledger" | "structures";
}) {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"ledger" | "structures">(defaultTab);
  const [invoices,  setInvoices]  = React.useState<InvoiceItem[]>([]);
  const [payments,  setPayments]  = React.useState<TransactionItem[]>([]);
  const [structures, setStructures] = React.useState<FeeStructureItem[]>([]);
  const [sessions,  setSessions]  = React.useState<RefOption[]>([]);
  const [classes,   setClasses]   = React.useState<RefOption[]>([]);
  const [students,  setStudents]  = React.useState<RefOption[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error,     setError]     = React.useState<string | null>(null);
  const [invoiceOpen, setInvoiceOpen] = React.useState(false);
  const [structureOpen, setStructureOpen] = React.useState(false);
  const [payTarget, setPayTarget] = React.useState<InvoiceItem | null>(null);
  const [receiptTarget, setReceiptTarget] = React.useState<TransactionItem | null>(null);
  const [isSaving,  setIsSaving]  = React.useState(false);
  const [invoiceStatusFilter, setInvoiceStatusFilter] = React.useState<"ALL" | InvoiceItem["status"]>("ALL");
  const [pendingTxnsOnly, setPendingTxnsOnly] = React.useState(false);

  const [invForm, setInvForm] = React.useState({ sessionId: "", studentId: "", invoiceNumber: "", title: "Monthly Tuition Fee", amountBdt: "2500", waiverBdt: "0", fineBdt: "0", dueDate: "" });
  const [payForm, setPayForm] = React.useState({ amountBdt: "", method: "CASH" as "CASH" | "BANK_SLIP", slipReference: "" });
  const [fsForm,  setFsForm]  = React.useState({
    sessionId: "",
    classId: "",
    name: "Monthly Tuition Fee",
    category: "tuition" as FeeStructureItem["category"],
    amountBdt: "2500",
    frequency: "monthly" as FeeStructureItem["frequency"],
  });

  const fetchAll = React.useCallback(async () => {
    const [invRes, payRes, fsRes, sessRes, clsRes, stuRes] = await Promise.all([
      fetch("/api/v1/billing/invoices"),
      fetch("/api/v1/billing/payments"),
      fetch("/api/v1/billing/fee-structures"),
      fetch("/api/v1/academics/sessions"),
      fetch("/api/v1/academics/classes"),
      canManage ? fetch("/api/v1/people/students?limit=50") : Promise.resolve(null),
    ]);
    const invJson  = await invRes.json();
    const payJson  = await payRes.json();
    const fsJson   = await fsRes.json();
    const sessJson = await sessRes.json();
    const clsJson  = await clsRes.json();
    const stuJson  = stuRes ? await stuRes.json() : { data: { items: [] } };
    if (!invRes.ok || !invJson.success) throw new Error(invJson.error?.message ?? "Failed to load invoices.");
    return {
      invoices:   (invJson.data  ?? []) as InvoiceItem[],
      payments:   (payJson.data  ?? []) as TransactionItem[],
      structures: (fsJson.data   ?? []) as FeeStructureItem[],
      sessions:   (sessJson.data ?? []) as RefOption[],
      classes:    (clsJson.data  ?? []) as RefOption[],
      students:   (stuJson.data?.items ?? []) as RefOption[],
    };
  }, [canManage]);

  const reload = React.useCallback(async () => {
    setIsLoading(true); setError(null);
    try {
      const d = await fetchAll();
      setInvoices(d.invoices); setPayments(d.payments); setStructures(d.structures);
      setSessions(d.sessions); setClasses(d.classes); setStudents(d.students);
      const defaultSessionId = d.sessions.find((s) => s.isCurrent || s.isActive)?._id ?? d.sessions[0]?._id ?? "";
      if (defaultSessionId) {
        setInvForm((prev) => ({ ...prev, sessionId: prev.sessionId || defaultSessionId }));
        setFsForm((prev) => ({ ...prev, sessionId: prev.sessionId || defaultSessionId }));
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load billing."); }
    finally { setIsLoading(false); }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll().then((d) => {
      if (!active) return;
      setInvoices(d.invoices); setPayments(d.payments); setStructures(d.structures);
      setSessions(d.sessions); setClasses(d.classes); setStudents(d.students);
      const defaultSessionId = d.sessions.find((s) => s.isCurrent || s.isActive)?._id ?? d.sessions[0]?._id ?? "";
      if (defaultSessionId) {
        setInvForm((prev) => ({ ...prev, sessionId: prev.sessionId || defaultSessionId }));
        setFsForm((prev) => ({ ...prev, sessionId: prev.sessionId || defaultSessionId }));
      }
    })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : "Failed to load billing."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [fetchAll]);

  const sessionMap = React.useMemo(() => new Map(sessions.map((s) => [s._id, s.name])), [sessions]);
  const classMap   = React.useMemo(() => new Map(classes.map((c) => [c._id, c.name])), [classes]);

  const billingSummary = React.useMemo(() => {
    const activeInvs = invoices.filter((i) => i.status !== "CANCELLED");
    const totalBilled = activeInvs.reduce((s, i) => s + i.totalPaisa, 0);
    const totalPaid = activeInvs.reduce((s, i) => s + i.paidPaisa, 0);
    const totalDue = Math.max(0, totalBilled - totalPaid);
    const pendingCount = payments.filter((p) => p.approvalStatus === "PENDING").length;
    return { totalBilled, totalPaid, totalDue, pendingCount };
  }, [invoices, payments]);

  const filteredInvoices = React.useMemo(
    () => invoiceStatusFilter === "ALL" ? invoices : invoices.filter((i) => i.status === invoiceStatusFilter),
    [invoiceStatusFilter, invoices]
  );

  const filteredPayments = React.useMemo(
    () => pendingTxnsOnly ? payments.filter((p) => p.approvalStatus === "PENDING") : payments,
    [payments, pendingTxnsOnly]
  );

  const exportDueCsv = () => {
    const dueRows = invoices.filter((i) => i.status === "UNPAID" || i.status === "PARTIAL");
    if (dueRows.length === 0) {
      toast({ type: "success", title: "No unpaid or partial invoices to export" });
      return;
    }
    const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
    const lines = [
      ["Invoice No", "Total BDT", "Paid BDT", "Balance Due BDT", "Due Date", "Status"].map(esc).join(","),
      ...dueRows.map((inv) =>
        [
          inv.invoiceNumber,
          (inv.totalPaisa / 100).toFixed(2),
          (inv.paidPaisa / 100).toFixed(2),
          (Math.max(0, inv.totalPaisa - inv.paidPaisa) / 100).toFixed(2),
          formatDateBD(inv.dueDate),
          inv.status,
        ]
          .map(esc)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "school-diary-due-list.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast({ type: "success", title: `Exported ${dueRows.length} due invoice(s)` });
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      const res  = await fetch("/api/v1/billing/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: invForm.sessionId, studentId: invForm.studentId, invoiceNumber: invForm.invoiceNumber, items: [{ title: invForm.title, amountPaisa: bdtToPaisa(Number(invForm.amountBdt)) }], waiverPaisa: bdtToPaisa(Number(invForm.waiverBdt || "0")), finePaisa: bdtToPaisa(Number(invForm.fineBdt || "0")), dueDate: invForm.dueDate }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Could not create invoice.");
      toast({ type: "success", title: "Invoice generated" }); setInvoiceOpen(false); await reload();
    } catch (err) { toast({ type: "error", title: "Invoice failed", description: err instanceof Error ? err.message : "Validation error" }); }
    finally { setIsSaving(false); }
  };

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSaving(true);
    try {
      const res = await fetch("/api/v1/billing/fee-structures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: fsForm.sessionId,
          classId: fsForm.classId,
          name: fsForm.name,
          category: fsForm.category,
          amountPaisa: bdtToPaisa(Number(fsForm.amountBdt)),
          frequency: fsForm.frequency,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Could not save fee structure.");
      toast({ type: "success", title: "Fee structure created" });
      setStructureOpen(false);
      await reload();
    } catch (err) {
      toast({ type: "error", title: "Save failed", description: err instanceof Error ? err.message : "Validation error" });
    } finally { setIsSaving(false); }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault(); if (!payTarget) return; setIsSaving(true);
    try {
      const res  = await fetch("/api/v1/billing/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ invoiceId: payTarget._id, amountPaisa: bdtToPaisa(Number(payForm.amountBdt)), method: payForm.method, slipReference: payForm.slipReference || undefined }) });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Payment submission failed.");
      toast({ type: "success", title: "Payment submitted for verification" }); setPayTarget(null); await reload();
    } catch (err) { toast({ type: "error", title: "Submission failed", description: err instanceof Error ? err.message : "Error" }); }
    finally { setIsSaving(false); }
  };

  const handleApprove = async (txnId: string) => {
    setIsSaving(true);
    try {
      const res  = await fetch(`/api/v1/billing/payments/${txnId}/approve`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Approval failed.");
      toast({ type: "success", title: "Payment approved & invoice ledger updated" }); await reload();
    } catch (err) { toast({ type: "error", title: "Approval failed", description: err instanceof Error ? err.message : "Error" }); }
    finally { setIsSaving(false); }
  };

  return (
    <>
      <div className={receiptTarget ? "space-y-6 print:hidden" : "space-y-6"}>
      <PageHeader
        title="Fees & Billing (BDT ৳)"
        description="Tuition invoices, class fee structures, waivers, late fines, Cash & Bank-slip approvals, and verifiable receipts."
        actions={canManage ? (
          <>
            <Button size="sm" variant="outline" onClick={() => setStructureOpen(true)}>
              <Plus className="h-4 w-4" /> Add Fee Structure
            </Button>
            <Button size="sm" onClick={() => setInvoiceOpen(true)}>
              <Plus className="h-4 w-4" /> Create Invoice
            </Button>
          </>
        ) : undefined}
      />

      {canManage && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={tab === "ledger" ? "default" : "outline"}
            onClick={() => setTab("ledger")}
          >
            <Wallet className="h-4 w-4" /> Invoices &amp; Payments ({invoices.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "structures" ? "default" : "outline"}
            onClick={() => setTab("structures")}
          >
            <Layers className="h-4 w-4" /> Fee Structures ({structures.length})
          </Button>
        </div>
      )}

      {isLoading ? <TableSkeleton /> : error ? <ErrorState message={error} onRetry={reload} /> : tab === "structures" && canManage ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="tabular-nums">Class Fee Structures ({structures.length})</CardTitle>
                <CardDescription>Reusable fee templates per class &amp; academic session</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {structures.length === 0 ? (
              <EmptyState
                title="No fee structures configured"
                description="Create class-wise tuition, admission, or exam fee templates to speed up invoicing."
                actionLabel="Add Fee Structure"
                onAction={() => setStructureOpen(true)}
              />
            ) : (
              structures.map((fs) => (
                <div key={fs._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/30 p-4 text-sm">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground">{fs.name}</p>
                      <Badge variant="outline">{fs.category}</Badge>
                      <Badge variant="secondary">{fs.frequency}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Class: <span className="font-medium text-foreground">{classMap.get(fs.classId) ?? "Class"}</span>
                      {" · "}Session: <span className="font-medium text-foreground">{sessionMap.get(fs.sessionId) ?? "Session"}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-bold text-foreground tabular-nums">
                      {formatBDTFromPaisa(fs.amountPaisa)}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setInvForm((prev) => ({
                          ...prev,
                          sessionId: fs.sessionId,
                          title: fs.name,
                          amountBdt: String(fs.amountPaisa / 100),
                        }));
                        setInvoiceOpen(true);
                      }}
                    >
                      Use in Invoice
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* BDT Balance Summary Strip */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Total Billed</p>
              <p className="mt-1 text-xl font-bold text-foreground tabular-nums">{formatBDTFromPaisa(billingSummary.totalBilled)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Total Collected</p>
              <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{formatBDTFromPaisa(billingSummary.totalPaid)}</p>
            </div>
            <div className="rounded-xl border border-border bg-card px-4 py-3">
              <p className="text-xs text-muted-foreground">Balance Due</p>
              <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">{formatBDTFromPaisa(billingSummary.totalDue)}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
          {/* Invoices */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="tabular-nums">Invoices ({filteredInvoices.length})</CardTitle>
                    <CardDescription>School tuition &amp; fee statements in BDT</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {canManage && (
                    <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={exportDueCsv}>
                      <Download className="h-3.5 w-3.5" /> Due CSV
                    </Button>
                  )}
                  <Select
                    aria-label="Filter invoices by status"
                    value={invoiceStatusFilter}
                    onChange={(e) => setInvoiceStatusFilter(e.target.value as "ALL" | InvoiceItem["status"])}
                    className="h-8 w-32 text-xs"
                  >
                    <option value="ALL">All Status</option>
                    <option value="UNPAID">Unpaid</option>
                    <option value="PARTIAL">Partial</option>
                    <option value="PAID">Paid</option>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredInvoices.length === 0 ? (
                <EmptyState title="No matching invoices" description="Generated fee invoices appear here." />
              ) : filteredInvoices.map((inv) => {
                const duePaisa = Math.max(0, inv.totalPaisa - inv.paidPaisa);
                return (
                <div key={inv._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/30 p-4 text-sm transition-colors hover:border-primary/25">
                  <div>
                    <p className="font-semibold text-foreground tabular-nums">{inv.invoiceNumber}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      Total: <span className="font-medium text-foreground">{formatBDTFromPaisa(inv.totalPaisa)}</span>
                      {" · "}Paid: <span className="font-medium text-emerald-600">{formatBDTFromPaisa(inv.paidPaisa)}</span>
                      {duePaisa > 0 && (
                        <>{" · "}Bal: <span className="font-semibold text-amber-600 dark:text-amber-400">{formatBDTFromPaisa(duePaisa)}</span></>
                      )}
                      {" · "}Due: {formatDateBD(inv.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={INV_STATUS_VARIANT[inv.status]}>{inv.status}</Badge>
                    {inv.status !== "PAID" && (
                      <Button size="sm" variant="outline" onClick={() => { setPayTarget(inv); setPayForm({ amountBdt: String((inv.totalPaisa - inv.paidPaisa) / 100), method: "CASH", slipReference: "" }); }}>
                        <CreditCard className="h-3.5 w-3.5" /> Pay
                      </Button>
                    )}
                  </div>
                </div>
              );})}
            </CardContent>
          </Card>

          {/* Transactions */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="tabular-nums">Ledger Transactions ({filteredPayments.length})</CardTitle>
                    <CardDescription>Immutable once approved by Accountant</CardDescription>
                  </div>
                </div>
                {billingSummary.pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setPendingTxnsOnly((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      pendingTxnsOnly
                        ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Pending ({billingSummary.pendingCount})
                  </button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {filteredPayments.length === 0 ? (
                <EmptyState title="No matching payments" description="Payment receipts will appear here." />
              ) : filteredPayments.map((txn) => (
                <div key={txn._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/30 p-4 text-sm transition-colors hover:border-primary/25">
                  <div>
                    <p className="font-semibold text-foreground">{txn.receiptNumber}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {formatBDTFromPaisa(txn.amountPaisa)} via {txn.method}
                      {txn.slipReference ? ` · Ref: ${txn.slipReference}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={TXN_STATUS_VARIANT[txn.approvalStatus]}>{txn.approvalStatus}</Badge>
                    {txn.approvalStatus === "APPROVED" && (
                      <Button size="sm" variant="outline" className="print:hidden" onClick={() => setReceiptTarget(txn)}>
                        <Printer className="h-3.5 w-3.5" /> Receipt
                      </Button>
                    )}
                    {canManage && txn.approvalStatus === "PENDING" && (
                      <Button size="sm" disabled={isSaving} onClick={() => void handleApprove(txn._id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          </div>
        </div>
      )}

      <Dialog open={structureOpen} onClose={() => setStructureOpen(false)} title="Create Class Fee Structure">
        <form onSubmit={handleCreateStructure} className="space-y-3">
          <Select value={fsForm.sessionId} onChange={(e) => setFsForm({ ...fsForm, sessionId: e.target.value })} required>
            <option value="">Select Session</option>
            {sessions.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
          <Select value={fsForm.classId} onChange={(e) => setFsForm({ ...fsForm, classId: e.target.value })} required>
            <option value="">Select Class</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Select>
          <Input placeholder="Structure Title (Monthly Tuition Fee)" value={fsForm.name} onChange={(e) => setFsForm({ ...fsForm, name: e.target.value })} required />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={fsForm.category} onChange={(e) => setFsForm({ ...fsForm, category: e.target.value as FeeStructureItem["category"] })}>
                <option value="tuition">Tuition</option>
                <option value="admission">Admission</option>
                <option value="exam">Exam</option>
                <option value="transport">Transport</option>
                <option value="other">Other</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Frequency</Label>
              <Select value={fsForm.frequency} onChange={(e) => setFsForm({ ...fsForm, frequency: e.target.value as FeeStructureItem["frequency"] })}>
                <option value="monthly">Monthly</option>
                <option value="term">Term</option>
                <option value="one_time">One Time</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label required>Amount (BDT)</Label>
              <Input type="number" value={fsForm.amountBdt} onChange={(e) => setFsForm({ ...fsForm, amountBdt: e.target.value })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStructureOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>Save Structure</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={invoiceOpen} onClose={() => setInvoiceOpen(false)} title="Create Fee Invoice">
        <form onSubmit={handleCreateInvoice} className="space-y-3">
          <Select value={invForm.sessionId} onChange={(e) => setInvForm({ ...invForm, sessionId: e.target.value })} required>
            <option value="">Select Session</option>
            {sessions.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </Select>
          <Select value={invForm.studentId} onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })} required>
            <option value="">Select Student</option>
            {students.map((st) => <option key={st._id} value={st._id}>{st.studentId} — {st.name}</option>)}
          </Select>
          <Input placeholder="Invoice Number (INV-2026-001)" value={invForm.invoiceNumber} onChange={(e) => setInvForm({ ...invForm, invoiceNumber: e.target.value })} required />
          <Input placeholder="Fee Item Title" value={invForm.title} onChange={(e) => setInvForm({ ...invForm, title: e.target.value })} required />
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label>Fee (BDT)</Label><Input type="number" value={invForm.amountBdt} onChange={(e) => setInvForm({ ...invForm, amountBdt: e.target.value })} required /></div>
            <div className="space-y-1.5"><Label>Waiver (BDT)</Label><Input type="number" value={invForm.waiverBdt} onChange={(e) => setInvForm({ ...invForm, waiverBdt: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Fine (BDT)</Label><Input type="number" value={invForm.fineBdt} onChange={(e) => setInvForm({ ...invForm, fineBdt: e.target.value })} /></div>
          </div>
          <div className="space-y-1.5"><Label required>Due Date</Label><Input type="date" value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} required /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setInvoiceOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>Generate Invoice</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={Boolean(payTarget)} onClose={() => setPayTarget(null)} title={`Submit Payment — ${payTarget?.invoiceNumber ?? ""}`}>
        <form onSubmit={handleSubmitPayment} className="space-y-3">
          <div className="space-y-1.5"><Label required>Amount (BDT)</Label><Input type="number" step="0.01" value={payForm.amountBdt} onChange={(e) => setPayForm({ ...payForm, amountBdt: e.target.value })} required /></div>
          <div className="space-y-1.5">
            <Label required>Method</Label>
            <Select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as "CASH" | "BANK_SLIP" })}>
              <option value="CASH">Cash (Counter)</option>
              <option value="BANK_SLIP">Bank Deposit Slip</option>
            </Select>
          </div>
          <div className="space-y-1.5"><Label>Slip / Reference No</Label><Input value={payForm.slipReference} onChange={(e) => setPayForm({ ...payForm, slipReference: e.target.value })} placeholder="Optional for Cash; required for Bank Slip" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button type="submit" isLoading={isSaving}>Submit Payment</Button>
          </div>
        </form>
      </Dialog>
      </div>

      <Dialog open={Boolean(receiptTarget)} onClose={() => setReceiptTarget(null)} title="Official Payment Receipt">
        {receiptTarget && (
          <div className="space-y-4">
            <div className="hidden border-b border-border pb-3 text-center print:block">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">School Diary · Bangladesh Edition</p>
              <h2 className="mt-0.5 text-lg font-bold text-foreground">Official Fee Payment Receipt</h2>
            </div>
            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Receipt No</span>
                <span className="font-mono font-bold text-foreground">{receiptTarget.receiptNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Amount Paid</span>
                <span className="text-base font-bold text-foreground tabular-nums">{formatBDTFromPaisa(receiptTarget.amountPaisa)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Payment Method</span>
                <span className="font-medium text-foreground">{receiptTarget.method}</span>
              </div>
              {receiptTarget.slipReference && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Slip Reference</span>
                  <span className="font-mono text-foreground">{receiptTarget.slipReference}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Date</span>
                <span className="tabular-nums text-foreground">{formatDateBD(receiptTarget.paidAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Verification</span>
                <Badge variant="success">{receiptTarget.approvalStatus}</Badge>
              </div>
            </div>
            <div className="hidden grid-cols-2 gap-8 pt-8 text-center text-xs text-muted-foreground print:grid">
              <div className="border-t border-border pt-2">Guardian Signature</div>
              <div className="border-t border-border pt-2">Authorized Accountant</div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <Button type="button" variant="outline" onClick={() => setReceiptTarget(null)}>Close</Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
