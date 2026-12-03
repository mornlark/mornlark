import type { Metadata } from "next";
import { containerId } from "./analytics";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Mornlark Robotics | Robot Shop",
    template: "%s | Mornlark Robotics",
  },
  description:
    "Explore robots for work, home and companionship at Mornlark Robotics.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
          (function () {
            var tag = document.createElement('script');
            tag.async = true;
            tag.src = 'https://www.googletagmanager.com/gtm.js?id=${containerId}';
            document.head.appendChild(tag);
          })();
        `,
          }}
        />
      </head>
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${containerId}`}
            title="Google Tag Manager"
            height="0"
            width="0"
            hidden
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}
