"use client";

import { useState } from "react";
import ProjectShot from "./ProjectShot";

const PLOTS = [
  {
    tab: "Bullseye Pro",
    title: "Bullseye Pro Solutions",
    text: "Property listings with developer showcase, blog and lead capture, plus a self-managed CMS so the client never needs a developer for content.",
    stats: ["70+ listings", "30+ inquiries a month"],
    domain: "bullseyeprosol.com",
    image: "/Images/projects/bullseyeprosol.webp",
  },
  {
    tab: "NA Plots Pune",
    title: "NA Plots Pune",
    text: "Listing site with multi-filter search across 13+ listings and a custom API.",
    stats: ["Multi-filter search", "Custom CMS"],
    domain: "naplotsinpune.com",
    image: "/Images/projects/naplotsinpune.webp",
  },
];

/** Both panes are rendered (one hidden) so crawlers see both projects. */
export default function PlotTabs() {
  const [active, setActive] = useState(0);

  return (
    <>
      <div className="tabs" role="tablist">
        {PLOTS.map((plot, i) => (
          <button
            key={plot.tab}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
          >
            {plot.tab}
          </button>
        ))}
      </div>
      {PLOTS.map((plot, i) => (
        <div key={plot.tab} role="tabpanel" hidden={i !== active}>
          <ProjectShot src={plot.image} alt={`The ${plot.title} home page`} href={`https://${plot.domain}/`} />
          <h2>{plot.title}</h2>
          <p>{plot.text}</p>
          <ul className="stats">
            {plot.stats.map((stat) => (
              <li key={stat}>{stat}</li>
            ))}
          </ul>
          <a
            className="btn"
            href={`https://${plot.domain}/`}
            target="_blank"
            rel="noopener noreferrer"
            data-track={plot.title}
          >
            {plot.domain}
          </a>
        </div>
      ))}
    </>
  );
}
