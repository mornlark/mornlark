"use client";

import { useState } from "react";

type Check = {
  status: "idle" | "checking" | "success" | "error";
  message: string;
};

export default function Home() {
  const [check, setCheck] = useState<Check>({
    status: "idle",
    message: "Ready to test.",
  });

  async function testConnection() {
    setCheck({ status: "checking", message: "Waiting for the database…" });
    try {
      const response = await fetch("/api/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      const result = await response.json();

      if (response.ok && result.ok === true && typeof result.checkedAt === "string") {
        setCheck({
          status: "success",
          message: `Connected. PostgreSQL returned ${result.checkedAt}.`,
        });
      } else {
        setCheck({
          status: "error",
          message: typeof result.message === "string" ? result.message : "The connection test failed.",
        });
      }
    } catch {
      setCheck({
        status: "error",
        message: "The server did not return a test result. Try again.",
      });
    }
  }

  return (
    <main>
      <h1>Cloud SQL connection test</h1>
      <p>Ask your PostgreSQL instance for the current time through the Next.js server.</p>
      <button onClick={testConnection} disabled={check.status === "checking"}>
        {check.status === "checking" ? "Testing…" : "Test connection"}
      </button>
      <p role="status" data-status={check.status}>
        {check.message}
      </p>
    </main>
  );
}
