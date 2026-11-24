/** Hasil use case tanpa ketergantungan HTTP, dipetakan ke respons di route handler. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string; status: number };
