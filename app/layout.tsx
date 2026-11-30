import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cloud SQL connection test",
  description: "Test the Next.js server’s connection to Cloud SQL for PostgreSQL.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
