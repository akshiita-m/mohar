"use client";

import { CheckCircle2, Download, Pencil, RotateCcw, Save, X } from "lucide-react";
import type { ReactNode } from "react";
import { DELIVERABLE_META, STATUS_LABEL } from "@/lib/services/deliverables";
import type { Deliverable, DeliverableKey } from "@/lib/types";
import { dateLabel } from "@/lib/utils";
import { Button, Card, StatusPill } from "../ui";

export function DocFrame<T>({
  docKey,
  d,
  editing,
  onEdit,
  onCancel,
  onSave,
  onApprove,
  onReopen,
  onDownload,
  downloadLabel = "Download",
  approveLabel,
  extraActions,
  children,
}: {
  docKey: DeliverableKey;
  d: Deliverable<T>;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onApprove: () => void;
  onReopen: () => void;
  onDownload: () => void;
  downloadLabel?: string;
  approveLabel?: string;
  extraActions?: ReactNode;
  children: ReactNode;
}) {
  const meta = DELIVERABLE_META[docKey];
  const approved = d.status === "approved";
  return (
    <Card className="p-0 sm:p-0">
      <div className="flex flex-col gap-3 border-b border-beige p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-semibold">{meta.title}</h2>
            <StatusPill status={d.status} label={docKey === "fssai" && approved ? "Reviewed" : docKey === "fssai" && d.status === "needs_approval" ? "Pending review" : STATUS_LABEL[d.status]} />
            {d.generatedBy === "llm" && <span className="text-xs font-semibold text-[#8a5a0b]">✨ LLM-polished</span>}
          </div>
          <div className="mt-1 text-xs text-brown-soft">
            AI-prepared draft · version {d.version}
            {d.updatedAt ? ` · updated ${dateLabel(d.updatedAt)}` : ""}
            {approved && d.approvedAt ? ` · approved ${dateLabel(d.approvedAt)}` : ""}
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button size="sm" variant="secondary" onClick={onCancel}><X size={16} /> Cancel</Button>
              <Button size="sm" onClick={onSave}><Save size={16} /> Save changes</Button>
            </>
          ) : approved ? (
            <>
              <Button size="sm" variant="secondary" onClick={onReopen}><RotateCcw size={16} /> Reopen &amp; modify</Button>
              <Button size="sm" variant="secondary" onClick={onDownload}><Download size={16} /> {downloadLabel}</Button>
              {extraActions}
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" onClick={onEdit}><Pencil size={16} /> Edit</Button>
              <Button size="sm" variant="secondary" onClick={onDownload}><Download size={16} /> {downloadLabel}</Button>
              {extraActions}
              <Button size="sm" variant="green" onClick={onApprove}><CheckCircle2 size={16} /> {approveLabel ?? `Approve ${meta.short.toLowerCase()}`}</Button>
            </>
          )}
        </div>
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </Card>
  );
}
