import React from "react";
import { useLibrary } from "../context/LibraryContext";

export default function Toast() {
  const { toast } = useLibrary();
  if (!toast) return null;
  return <div className="toast">{toast}</div>;
}
