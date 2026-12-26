"use client";

import * as React from "react";
import { BookOpen, CalendarCheck, FileText, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";

type TabId = "diary" | "attendance" | "results" | "billing";

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "diary", label: "Daily Diary", icon: BookOpen },
  { id: "attendance", label: "Attendance", icon: CalendarCheck },
  { id: "results", label: "Report Card", icon: FileText },
  { id: "billing", label: "Fee Ledger", icon: Receipt },
];

export function ProductShowcase() {
  const [active, setActive] = React.useState<TabId>("diary");

  return (
    <div className="mx-auto mt-14 max-w-5xl">
      {/* Tab Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Product preview">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isSelected = active === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all cursor-pointer",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* App Frame */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/50 px-5 py-3.5 text-sm">
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-foreground">Dhaka Ideal Model School</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">Class 8, Section A (Morning Shift)</span>
          </div>
          <span className="rounded-lg border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums">
            Session 2026 · Asia/Dhaka
          </span>
        </div>

        {/* Panel Content */}
        <div className="p-6 sm:p-8">
          {active === "diary" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Today’s Class Diary &amp; Homework</h3>
                  <p className="text-sm text-muted-foreground">Published by subject teachers · Visible to Section A parents and students</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  3 Subjects Updated
                </span>
              </div>

              <div className="grid gap-3">
                {[
                  {
                    subject: "Mathematics",
                    teacher: "Rafiqul Islam",
                    task: "Algebraic Formulae — Complete Exercise 4.2 (Questions 1 to 6) in the classwork notebook.",
                    due: "Due Tomorrow",
                  },
                  {
                    subject: "বাংলা প্রথম পত্র",
                    teacher: "নাজমুল হাসান",
                    task: "অধ্যায় ৩: ভাবসম্প্রসারণ ও অনুশীলনীর সংক্ষিপ্ত প্রশ্ন লিখে আনতে হবে।",
                    due: "Due Tomorrow",
                  },
                  {
                    subject: "General Science",
                    teacher: "Farhana Yasmin",
                    task: "Draw and label the diagram of a plant cell on A4 practical sheet.",
                    due: "Due Tuesday",
                  },
                ].map((entry) => (
                  <div
                    key={entry.subject}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{entry.subject}</span>
                        <span className="text-xs text-muted-foreground">· {entry.teacher}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{entry.task}</p>
                    </div>
                    <span className="shrink-0 self-start rounded-lg border border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground sm:self-center">
                      {entry.due}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "attendance" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Morning Shift Attendance Register</h3>
                  <p className="text-sm text-muted-foreground">Locked to Asia/Dhaka calendar date · Zero duplicate entries per day</p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary tabular-nums">
                  95% Present Today
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="text-sm text-muted-foreground">Present</p>
                  <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">38 Students</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="text-sm text-muted-foreground">Approved Leave</p>
                  <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">2 Students</p>
                </div>
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="text-sm text-muted-foreground">Unexcused Absent</p>
                  <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">0 Students</p>
                </div>
              </div>
            </div>
          )}

          {active === "results" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Half-Yearly Examination Transcript</h3>
                  <p className="text-sm text-muted-foreground">Configurable BD GPA 5.00 grading scale · Published by School Admin</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Overall GPA: 4.88 (A)
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-border">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="border-b border-border bg-secondary/60">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-foreground">Subject</th>
                      <th className="px-4 py-3 font-semibold text-foreground tabular-nums">Marks</th>
                      <th className="px-4 py-3 font-semibold text-foreground">Grade</th>
                      <th className="px-4 py-3 font-semibold text-foreground tabular-nums">Grade Point</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-background">
                    {[
                      { subject: "Mathematics", marks: "92 / 100", grade: "A+", gp: "5.00" },
                      { subject: "English First Paper", marks: "84 / 100", grade: "A+", gp: "5.00" },
                      { subject: "বাংলা প্রথম পত্র", marks: "78 / 100", grade: "A", gp: "4.00" },
                      { subject: "General Science", marks: "86 / 100", grade: "A+", gp: "5.00" },
                    ].map((row) => (
                      <tr key={row.subject}>
                        <td className="px-4 py-3 font-medium text-foreground">{row.subject}</td>
                        <td className="px-4 py-3 text-muted-foreground tabular-nums">{row.marks}</td>
                        <td className="px-4 py-3 font-semibold text-primary">{row.grade}</td>
                        <td className="px-4 py-3 text-foreground tabular-nums">{row.gp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {active === "billing" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">BDT (৳) Tuition &amp; Fee Ledger</h3>
                  <p className="text-sm text-muted-foreground">Accountant-verified receipts · Separate from teacher &amp; academic roles</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  All Invoices Reconciled
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    invoice: "INV-2026-0142",
                    title: "Monthly Tuition Fee — December",
                    amount: "৳ 2,400",
                    status: "Paid · Receipt #RCP-8841",
                  },
                  {
                    invoice: "INV-2026-0118",
                    title: "Half-Yearly Examination Fee",
                    amount: "৳ 1,200",
                    status: "Paid · Receipt #RCP-8710",
                  },
                ].map((inv) => (
                  <div key={inv.invoice} className="rounded-xl border border-border bg-background p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-muted-foreground">{inv.invoice}</span>
                      <span className="text-base font-bold text-foreground tabular-nums">{inv.amount}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-foreground">{inv.title}</p>
                    <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">{inv.status}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
