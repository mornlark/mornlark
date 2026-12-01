import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mornlark Robotics | Robot Shop",
  description:
    "Explore robots for work, home and companionship at Mornlark Robotics.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
