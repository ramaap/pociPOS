"use client";

import React from "react";
import AdminSubNav from "./AdminSubNav";
import type { AdminView } from "./nav-config";

interface Props { views: AdminView[]; activeKey: string; onSelect: (view: AdminView) => void; children: React.ReactNode; }

export default function AdminSectionLayout({ views, activeKey, onSelect, children }: Props) {
  return (
    <div className="flex flex-col xl:flex-row gap-4 items-stretch">
      <AdminSubNav views={views} activeKey={activeKey} onSelect={onSelect} />
      <div className="flex-1 min-w-0 space-y-6">{children}</div>
    </div>
  );
}
