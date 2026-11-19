"use client";

import { Printer } from "@phosphor-icons/react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="a-btn hidden sm:inline-flex">
      <Printer size={14} /> Cetak Panduan
    </button>
  );
}
