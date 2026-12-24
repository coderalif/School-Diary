"use client";

import * as React from "react";
import { CheckCircle2, CreditCard, Plus, Printer } from "lucide-react";
import { bdtToPaisa, formatBDTFromPaisa, formatDateBD } from "@/lib/utils";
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

interface InvoiceItem {
  _id: string;
  invoiceNumber: string;
  totalPaisa: number;
  paidPaisa: number;
  dueDate: string;
  status: "UNPAID" | "PARTIAL" | "PAID" | "CANCELLED";
}

interface TransactionItem {
  _id: string;
  receiptNumber: string;
  amountPaisa: number;
  method: string;
  slipReference?: string;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  paidAt: string;
}

interface RefOption {
  _id: string;
  name: string;
  studentId?: string;
}

export function BillingWorkspace({ canManage = false }: { canManage?: boolean }) {
  const { toast } = useToast();
  const [invoices, setInvoices] = React.useState<InvoiceItem[]>([]);
  const [payments, setPayments] = React.useState<TransactionItem[]>([]);
  const [sessions, setSessions] = React.useState<RefOption[]>([]);
  const [students, setStudents] = React.useState<RefOption[]>([]);

  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [invoiceOpen, setInvoiceOpen] = React.useState(false);
  const [payTarget, setPayTarget] = React.useState<InvoiceItem | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const [invForm, setInvForm] = React.useState({
    sessionId: "",
    studentId: "",
    invoiceNumber: "",
    title: "Monthly Tuition Fee",
    amountBdt: "2500",
    waiverBdt: "0",
    fineBdt: "0",
    dueDate: "",
  });

  const [payForm, setPayForm] = React.useState({
    amountBdt: "",
    method: "CASH" as "CASH" | "BANK_SLIP",
    slipReference: "",
  });

  const fetchAll = React.useCallback(async () => {
    const [invRes, payRes, sessRes, stuRes] = await Promise.all([
      fetch("/api/v1/billing/invoices"),
      fetch("/api/v1/billing/payments"),
      fetch("/api/v1/academics/sessions"),
      canManage ? fetch("/api/v1/people/students?limit=50") : Promise.resolve(null),
    ]);

    const invJson = await invRes.json();
    const payJson = await payRes.json();
    const sessJson = await sessRes.json();
    const stuJson = stuRes ? await stuRes.json() : { data: { items: [] } };

    if (!invRes.ok || !invJson.success) {
      throw new Error(invJson.error?.message ?? "Failed to load invoices.");
    }

    return {
      invoices: (invJson.data ?? []) as InvoiceItem[],
      payments: (payJson.data ?? []) as TransactionItem[],
      sessions: (sessJson.data ?? []) as RefOption[],
      students: (stuJson.data?.items ?? []) as RefOption[],
    };
  }, [canManage]);

  const reload = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const d = await fetchAll();
      setInvoices(d.invoices);
      setPayments(d.payments);
      setSessions(d.sessions);
      setStudents(d.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing.");
    } finally {
      setIsLoading(false);
    }
  }, [fetchAll]);

  React.useEffect(() => {
    let active = true;
    fetchAll()
      .then((d) => {
        if (!active) return;
        setInvoices(d.invoices);
        setPayments(d.payments);
        setSessions(d.sessions);
        setStudents(d.students);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load billing.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/billing/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: invForm.sessionId,
          studentId: invForm.studentId,
          invoiceNumber: invForm.invoiceNumber,
          items: [{ title: invForm.title, amountPaisa: bdtToPaisa(Number(invForm.amountBdt)) }],
          waiverPaisa: bdtToPaisa(Number(invForm.waiverBdt || "0")),
          finePaisa: bdtToPaisa(Number(invForm.fineBdt || "0")),
          dueDate: invForm.dueDate,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Could not create invoice.");
      }
      toast({ type: "success", title: "Invoice generated (integer paisa ledger)" });
      setInvoiceOpen(false);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Invoice failed",
        description: err instanceof Error ? err.message : "Validation error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/v1/billing/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: payTarget._id,
          amountPaisa: bdtToPaisa(Number(payForm.amountBdt)),
          method: payForm.method,
          slipReference: payForm.slipReference || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Payment submission failed.");
      }
      toast({
        type: "success",
        title: "Payment submitted for Accountant verification",
      });
      setPayTarget(null);
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleApprove = async (txnId: string) => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/billing/payments/${txnId}/approve`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Approval failed.");
      }
      toast({ type: "success", title: "Payment approved & invoice ledger updated" });
      await reload();
    } catch (err) {
      toast({
        type: "error",
        title: "Approval failed",
        description: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fees & Billing (BDT)"
        description="Integer-paisa invoices, waivers/fines, manual Cash/Bank-slip approval, and immutable ledger receipts."
        actions={
          canManage ? (
            <Button size="sm" onClick={() => setInvoiceOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Invoice
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <LoadingState message="Loading invoices & ledger..." />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Invoices ({invoices.length})</CardTitle>
              <CardDescription>All amounts computed in integer paisa</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {invoices.length === 0 ? (
                <EmptyState title="No invoices" description="Generated fee invoices appear here." />
              ) : (
                invoices.map((inv) => (
                  <div
                    key={inv._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{inv.invoiceNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        Total: {formatBDTFromPaisa(inv.totalPaisa)} • Paid:{" "}
                        {formatBDTFromPaisa(inv.paidPaisa)} • Due: {formatDateBD(inv.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          inv.status === "PAID"
                            ? "success"
                            : inv.status === "PARTIAL"
                              ? "warning"
                              : "destructive"
                        }
                      >
                        {inv.status}
                      </Badge>
                      {inv.status !== "PAID" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPayTarget(inv);
                            setPayForm({
                              amountBdt: String((inv.totalPaisa - inv.paidPaisa) / 100),
                              method: "CASH",
                              slipReference: "",
                            });
                          }}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Pay
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ledger Transactions ({payments.length})</CardTitle>
              <CardDescription>Immutable once approved by Accountant</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {payments.length === 0 ? (
                <EmptyState title="No payments yet" description="Payment receipts will appear here." />
              ) : (
                payments.map((txn) => (
                  <div
                    key={txn._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{txn.receiptNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBDTFromPaisa(txn.amountPaisa)} via {txn.method}
                        {txn.slipReference ? ` (Ref: ${txn.slipReference})` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          txn.approvalStatus === "APPROVED"
                            ? "success"
                            : txn.approvalStatus === "PENDING"
                              ? "warning"
                              : "destructive"
                        }
                      >
                        {txn.approvalStatus}
                      </Badge>
                      {txn.approvalStatus === "APPROVED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="print:hidden"
                          onClick={() => window.print()}
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Receipt
                        </Button>
                      )}
                      {canManage && txn.approvalStatus === "PENDING" && (
                        <Button
                          size="sm"
                          disabled={isSaving}
                          onClick={() => void handleApprove(txn._id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={invoiceOpen} onClose={() => setInvoiceOpen(false)} title="Create Fee Invoice">
        <form onSubmit={handleCreateInvoice} className="space-y-3">
          <Select
            value={invForm.sessionId}
            onChange={(e) => setInvForm({ ...invForm, sessionId: e.target.value })}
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
            value={invForm.studentId}
            onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })}
            required
          >
            <option value="">Select Student</option>
            {students.map((st) => (
              <option key={st._id} value={st._id}>
                {st.studentId} — {st.name}
              </option>
            ))}
          </Select>
          <Input
            placeholder="Invoice Number (INV-2026-001)"
            value={invForm.invoiceNumber}
            onChange={(e) => setInvForm({ ...invForm, invoiceNumber: e.target.value })}
            required
          />
          <Input
            placeholder="Fee Item Title"
            value={invForm.title}
            onChange={(e) => setInvForm({ ...invForm, title: e.target.value })}
            required
          />
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Fee (BDT)</Label>
              <Input
                type="number"
                value={invForm.amountBdt}
                onChange={(e) => setInvForm({ ...invForm, amountBdt: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Waiver (BDT)</Label>
              <Input
                type="number"
                value={invForm.waiverBdt}
                onChange={(e) => setInvForm({ ...invForm, waiverBdt: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Fine (BDT)</Label>
              <Input
                type="number"
                value={invForm.fineBdt}
                onChange={(e) => setInvForm({ ...invForm, fineBdt: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label required>Due Date</Label>
            <Input
              type="date"
              value={invForm.dueDate}
              onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setInvoiceOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Generate Invoice
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Submit Payment — ${payTarget?.invoiceNumber ?? ""}`}
      >
        <form onSubmit={handleSubmitPayment} className="space-y-3">
          <div className="space-y-1">
            <Label required>Amount (BDT)</Label>
            <Input
              type="number"
              step="0.01"
              value={payForm.amountBdt}
              onChange={(e) => setPayForm({ ...payForm, amountBdt: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1">
            <Label required>Method</Label>
            <Select
              value={payForm.method}
              onChange={(e) =>
                setPayForm({ ...payForm, method: e.target.value as "CASH" | "BANK_SLIP" })
              }
            >
              <option value="CASH">Cash (Counter)</option>
              <option value="BANK_SLIP">Bank Deposit Slip</option>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Slip / Reference No</Label>
            <Input
              value={payForm.slipReference}
              onChange={(e) => setPayForm({ ...payForm, slipReference: e.target.value })}
              placeholder="Optional for Cash; required for Bank Slip"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Submit Payment
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
