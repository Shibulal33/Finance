"use client";

import { useState } from "react";
import type { ApiFailure } from "@/lib/client-api";

export function useFormError() {
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  function fail(caught: unknown) {
    const problem = caught as ApiFailure;
    setError(problem.message || "Something went wrong");
    setFields(problem.fields ?? {});
  }

  return { error, fields, pending, setPending, setError, setFields, fail };
}
