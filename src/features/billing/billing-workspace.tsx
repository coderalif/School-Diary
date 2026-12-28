"use client";

import * as React from "react";
import { CheckCircle2, CreditCard, Plus, Printer, Wallet } from "lucide-react";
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
interface RefOption { _id: string; name: string; studentId?: string; }

const INV_STATUS_VARIANT: Record<InvoiceItem["status"], "success" | "warning" | "destructive" | "secondary"> = {
  PAID: "success", PARTIAL: "warning", UNPAID: "destructive", CANCELLED: "secondary",
};
const TXN_STATUS_VARIANT: Record<TransactionItem["approvalStatus"], "success" | "warning" | "destructive"> = {
  APPROVED: "success", PENDING: "warning", REJECTED: "destructive",
};

export function BillingWorkspace({ canManage = false }: { canManage?: boolean }) {
  const { toast } = useToast();
  const [invoices,  setInvoices]  = React.useState<InvoiceItem[]>([]);
  const [payments,  setPayments]  = React.useState<TransactionItem[]>([]);
  const [sessions,  setSessions]  = React.useState<RefOption[]>([]);
  const [students,  setStudents]  = React.useState<RefOption[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error,     setError]     = React.useState<string | null>(null);
  const [invoiceOpen,setInvoiceOpen]= React.useState(false);
  const [payTarget, setPayTarget] = React.useState<InvoiceItem | null>(null);
  const [receiptTarget, setReceiptTarget] = React.useState<TransactionItem | null>(null);
  const [isSaving,  setIsSaving]  = React.useState(false);

  const [invForm, setInvForm] = React.useState({ sessionId: "", studentId: "", invoiceNumber: "", title: "Monthly Tuition Fee", amountBdt: "2500", waiverBdt: "0", fineBdt: "0", dueDate: "" });
  const [payForm, setPayForm] = React.useState({ amountBdt: "", method: "CASH" as "CASH" | "BANK_SLIP", slipReference: "" });

  const fetchAll = React.useCallback(async () => {
    const [invRes, payRes, sessRes, stuRes] = await Promise.all([
      fetch("/api/v1/billing/invoices"), fetch("/api/v1/billing/payments"),
      fetch("/api/v1/academics/sessions"),
      canManage ? fetch("/api/v1/people/students?limit=50") : Promise.resolve(null),
    ]);
    const invJson  = await invRes.json();
    const payJson  = await payRes.json();
    const sessJson = await sessRes.json();
    const stuJson  = stuRes ? await stuRes.json() : { data: { items: [] } };
    if (!invRes.ok || !invJson.success) throw new Error(invJson.error?.message ?? "Failed to load invoices.");
    return {
      invoices: (invJson.data ?? []) as InvoiceItem[], payments: (payJson.data ?? []) as TransactionItem[],
      sessions: (sessJson.data ?? []) as RefOption[], students: (stuJson.data?.items ?? []) as RefOption[],
    };
  }, [canManage]);

  const reload = React.useCallback(async () => {
    setIsLoading(true); setError(null);
    try { const d = await fetchAll(); setInvoices(d.invoices); setPayments(d.payments); setSessions(d.sessions); setStudents(d.students); }
    catch (err) { setError(err instanceof Error ? err.message : "Failed to load billing."); }
    finally { setIsLoading(false); }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll().then((d) => { if (!active) return; setInvoices(d.invoices); setPayments(d.payments); setSessions(d.sessions); setStudents(d.students); })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : "Failed to load billing."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [fetchAll]);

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
        description="Tuition invoices, waivers, late fines, Cash & Bank-slip approvals, and verifiable receipts."
        actions={canManage ? (
          <Button size="sm" onClick={() => setInvoiceOpen(true)}><Plus className="h-4 w-4" /> Create Invoice</Button>
        ) : undefined}
      />

      {isLoading ? <TableSkeleton /> : error ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Invoices */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="tabular-nums">Invoices ({invoices.length})</CardTitle>
                  <CardDescription>School tuition &amp; fee statements in BDT</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {invoices.length === 0 ? (
                <EmptyState title="No invoices" description="Generated fee invoices appear here." />
              ) : invoices.map((inv) => (
                <div key={inv._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/30 p-4 text-sm transition-colors hover:border-primary/25">
                  <div>
                    <p className="font-semibold text-foreground tabular-nums">{inv.invoiceNumber}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      Total: <span className="font-medium text-foreground">{formatBDTFromPaisa(inv.totalPaisa)}</span>
                      {" · "}Paid: <span className="font-medium text-emerald-600">{formatBDTFromPaisa(inv.paidPaisa)}</span>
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
              ))}
            </CardContent>
          </Card>

          {/* Transactions */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>Ledger Transactions ({payments.length})</CardTitle>
                  <CardDescription>Immutable once approved by Accountant</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.length === 0 ? (
                <EmptyState title="No payments yet" description="Payment receipts will appear here." />
              ) : payments.map((txn) => (
                <div key={txn._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/30 p-4 text-sm transition-colors hover:border-primary/25">
                  <div>
                    <p className="font-semibold text-foreground">{txn.receiptNumber}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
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
      )}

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
