import React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

export default function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div className="toast-wrap" role="status" aria-live="polite">
      {isError ? (
        <AlertCircle size={17} style={{ color: "#f87171" }} />
      ) : (
        <CheckCircle2 size={17} style={{ color: "#34d399" }} />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
