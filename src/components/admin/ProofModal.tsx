"use client";

import { useState } from "react";
import { MagnifyingGlassPlus, X } from "@phosphor-icons/react";

export function ProofModal({ src, label }: { src: string; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="a-btn a-btn-ghost">
        <MagnifyingGlassPlus size={14} /> {label}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            className="a-card max-h-[90dvh] w-full max-w-3xl overflow-auto p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="a-label">Bukti Transfer · {label}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup pratinjau"
                className="cursor-pointer text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X size={18} />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="Bukti pembayaran" className="w-full rounded object-contain" />
          </div>
        </div>
      )}
    </>
  );
}
