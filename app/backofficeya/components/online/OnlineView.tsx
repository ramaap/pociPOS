"use client";

import React from "react";
import PlatformManager from "./PlatformManager";
import OnlinePriceEditor from "./OnlinePriceEditor";
import OnlinePromoManager from "./OnlinePromoManager";
import OnlinePackagingManager from "./OnlinePackagingManager";
import OnlineOrdersCancel from "./OnlineOrdersCancel";
import type { OnlineKey } from "../nav/nav-config";


export default function OnlineView({ view }: { view: OnlineKey }) {
  if (view === "price") return <OnlinePriceEditor />;
  if (view === "promo") return <OnlinePromoManager />;
  if (view === "packaging") return <OnlinePackagingManager />;
  if (view === "orders") return <OnlineOrdersCancel />;
  return <PlatformManager />;
}
