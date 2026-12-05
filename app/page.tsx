// Server Component — all stop content is in the static HTML for crawlers.
import PlotTabs from "@/components/PlotTabs";
import RoadContactForm from "@/components/RoadContactForm";
import ProjectShot from "@/components/ProjectShot";
import RoadScene from "@/components/RoadScene";
import SocialLinks from "@/components/SocialLinks";

const EMAIL = "anupashtankar@outlook.com";
const RESUME = "/Anup_Ashtankar_MERN_Resume_updated.pdf";

const SKILLS = [
  ["Frontend", "React, Next.js App Router, TypeScript, Tailwind, Redux, Vite"],
  ["Backend", "Node.js, Express, REST API design, JWT auth, RBAC"],
  ["Database", "MongoDB, PostgreSQL, MySQL, Prisma, Firebase"],
  ["Tools", "Docker, Git, Vercel, Netlify, Postman, Figma, Cursor, Copilot"],
];

const EXPERIENCE = [
  {
    company: "Digitalize the Globe",
    role: "Full-stack web developer",
    period: "Nov 2025 to present, Pune",
    highlights: [
      "Shipped full-stack web applications end-to-end across real estate, solar, EdTech, and B2B SaaS clients, owning 5 concurrent projects.",
      "Architected CRM and CMS platforms (SambhavPro & Bullseye Pro Solutions) with RBAC, lead management, and billing dashboards for 20+ active users.",
      "Achieved a 97 Core Web Vitals score and a 60% increase in organic traffic using Next.js App Router.",
      "Accelerated feature delivery by 50% using AI-assisted workflows (Cursor, GitHub Copilot).",
    ],
  },
  {
    company: "ILA for Placements",
    role: "Junior software developer",
    period: "Feb 2025 to Nov 2025, remote",
    highlights: [
      "Developed responsive React.js front-ends and Node.js backend features for 2 client web applications.",
      "Integrated REST APIs and JWT authentication, converting Figma designs into pixel-perfect UI and cutting turnaround time by 20%.",
      "Collaborated in an agile team of 5 developers across 3-week sprints.",
    ],
  },
  {
    company: "Self-employed",
    role: "Full-stack developer, freelance",
    period: "Jan 2022 to Feb 2025, remote",
    highlights: [
      "Built and deployed 4+ full-stack web applications for clients in property, renewable-energy, and education sectors using React & Node.js.",
      "Shipped an interactive portfolio website for independent artists, increasing inquiry and visibility rates by 50%.",
      "Owned the complete product lifecycle from initial scoping to cloud server deployment and client handoff.",
    ],
  },
  {
    company: "Education",
    role: "BCA and a full-stack course",
    period: "2018 to 2024, Amravati and Wardha",
    highlights: [
      "Bachelor of Computer Applications (BCA), Sant Gadge Baba Amravati University, Aug 2018 to May 2021.",
      "Full Stack Web Development course, Cosmos Digital Services, Wardha, Dec 2022 to Jan 2024.",
    ],
  },
];

// a short line only where the client's business is public knowledge; the rest stay as names
const MORE_WORK: [string, string?][] = [
  ["Shapoorji Pallonji Sensorium", "Homes, Hinjewadi, Pune"],
  ["WYCE Corp", "Real estate developer, Pune"],
  ["Jain Solar Power", "Rooftop solar, Pune"],
  ["Beyond Bliss Lonavala"],
  ["Kunal Sky Oasis Balewadi", "Homes, Balewadi, Pune"],
  ["CIIIT"],
  ["TDS"],
  ["Apply4malaysia"],
];

const SPEED = [
  ["Core Web Vitals score", "97"],
  ["Organic traffic growth", "+60%"],
  ["Production apps built", "16+"],
  ["Faster feature delivery", "+50%"],
];

// The scene toggles the "on" class on whichever stop is in view.
function Stop({ id, index, children }: { id: string; index: number; children: React.ReactNode }) {
  return (
    <section id={id} data-stop={index}>
      <div className="stick">
        <div className="card">{children}</div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <RoadScene />

      <noscript>
        <style>
          {"#loader{display:none}body{overflow:auto!important}.card{opacity:1!important;transform:none!important;pointer-events:auto!important}"}
        </style>
      </noscript>

      <header>
        <span className="logo">Anup Ashtankar</span>
        <div className="hdr-right">
          <SocialLinks variant="header" />
          <span className="tag">
            <span className="dot" />
            Available for roles
          </span>
        </div>
      </header>

      <main>
        <Stop id="hero" index={0}>
          <span className="label">Starting from Pune</span>
          <h1>Hi, I&apos;m Anup. I build web apps that run fast.</h1>
          <p>
            Full-stack developer, 4+ years turning complex ideas into fast, reliable web applications. Scroll to
            ride along: every stop on this road is part of my work.
          </p>
          <div className="btns">
            <a className="btn dark" href="#skills">Ride to my work</a>
            <a className="btn" href="#contact">Get in touch</a>
            <a className="btn" href={RESUME} target="_blank" rel="noopener noreferrer" data-track="Resume">
              Resume
            </a>
          </div>
        </Stop>

        <Stop id="skills" index={1}>
          <span className="label">Stop 1: the roadside signs</span>
          <h2>The tools I build with</h2>
          <div className="groups">
            {SKILLS.map(([title, list], i) => (
              <div key={title} data-crate={i}>
                <b>{title}</b>
                {list}
              </div>
            ))}
          </div>
        </Stop>

        <Stop id="sambhavpro" index={2}>
          <span className="label">Stop 2: the solar farm</span>
          <ProjectShot src="/Images/projects/sambhavpro.webp" alt="The SambhavPro home page" href="https://sambhavpro.com/" />
          <h2>SambhavPro</h2>
          <p>
            Solar lead platform: public marketing site, CRM and custom CMS with pipeline tracking, billing and
            role-based multi-seat access.
          </p>
          <ul className="stats">
            <li>Under 3s load</li>
            <li>100+ leads a month</li>
            <li>Multi-seat RBAC</li>
          </ul>
          <p className="stack">Next.js, React, Vite, Node.js, Express, MongoDB</p>
          <a className="btn" href="https://sambhavpro.com/" target="_blank" rel="noopener noreferrer" data-track="SambhavPro">
            sambhavpro.com
          </a>
        </Stop>

        <Stop id="connect360" index={3}>
          <span className="label">Stop 3: the office block</span>
          <ProjectShot src="/Images/projects/connect360.webp" alt="The Connect360 home page" href="https://connect360.in/" />
          <h2>Connect360</h2>
          <p>
            B2B platform with CRM and CMS modules, sales-pipeline tracking, automated workflows and real-time
            client record sync.
          </p>
          <ul className="stats">
            <li>5 active businesses</li>
            <li>CRM + CMS modules</li>
            <li>130+ monthly visitors</li>
          </ul>
          <p className="stack">Next.js, Vite, Node.js, Express, REST APIs</p>
          <a className="btn" href="https://connect360.in/" target="_blank" rel="noopener noreferrer" data-track="Connect360">
            connect360.in
          </a>
        </Stop>

        <Stop id="plots" index={4}>
          <span className="label">Stop 4: the land plots</span>
          <PlotTabs />
        </Stop>

        <Stop id="more-work" index={5}>
          <span className="label">Stop 5: the building site</span>
          <h2>More work</h2>
          <p>
            Eight more client sites, each built with Next.js, Node.js and Express. The full list is available on
            request.
          </p>
          <ul className="chips">
            {MORE_WORK.map(([name, kind]) => (
              <li key={name}>
                {name}
                {kind && <span>{kind}</span>}
              </li>
            ))}
          </ul>
        </Stop>

        <Stop id="experience" index={6}>
          <span className="label">Stop 6: the milestones</span>
          <h2>Experience and education</h2>
          <p className="note">Select an entry to see more.</p>
          <div className="timeline">
            {EXPERIENCE.map(({ company, role, period, highlights }, i) => (
              // a shared name makes opening one role close the others
              <details key={company} name="job" open={i === 0}>
                <summary>
                  <b>{company}</b>
                  {role}
                  <br />
                  <span>{period}</span>
                </summary>
                <ul>
                  {highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </Stop>

        <Stop id="speed" index={7}>
          <span className="label">Stop 7: the speed tower</span>
          <h2>Built for speed</h2>
          <p>Slow sites kill conversions. I design and optimise every application to feel quick.</p>
          <table>
            <tbody>
              {SPEED.map(([label, value]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Stop>

        <Stop id="contact" index={8}>
          <span className="label">End of the road: your project here</span>
          <h2>Got a project or an open role?</h2>
          <p>
            Email: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
          <RoadContactForm />
          <div className="contact-foot">
            <SocialLinks variant="card" />
            <a className="btn" href={RESUME} target="_blank" rel="noopener noreferrer" data-track="Resume">
              Resume
            </a>
          </div>
        </Stop>
      </main>

      <footer>
        Designed and built by Anup Ashtankar. Rider avatar made with Avaturn. People models:{" "}
        <a href="/models/LICENSE-Microsoft-Rocketbox.txt">Microsoft Rocketbox, MIT License</a>.
      </footer>
    </>
  );
}
