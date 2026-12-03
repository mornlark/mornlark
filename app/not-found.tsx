import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page unavailable" };

export default function NotFound() {
  return (
    <main className="wrap collection">
      <p className="eyebrow">Mornlark Robotics</p>
      <div className="collection-head">
        <h1>Page unavailable</h1>
      </div>
      <p>
        This link may have changed. Explore the collection to find a current
        model.
      </p>
      <p className="detail-block">
        <a className="primary" href="/#collection">
          Shop robots
        </a>
      </p>
    </main>
  );
}
