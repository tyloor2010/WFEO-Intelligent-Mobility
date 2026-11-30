import { useEffect } from "react";
import { Link } from "wouter";
import { PublicNav } from "@/components/public-nav";
import { applyPageSeo } from "@/seo";
import "./team-page.css";

type TeamMember = {
  name: string;
  initials: string;
  index: string;
  focus: string[];
  description: string;
  portrait?: string;
};

const teamMembers: TeamMember[] = [
  {
    name: "Mohamed Nasser",
    initials: "MN",
    index: "01",
    focus: ["Web Development", "Graphic Design", "Practical Prototype Implementation"],
    description:
      "Responsible for web development, graphic design, and implementing the project's interactive prototype.",
  },
  {
    name: "Alaa Hany",
    initials: "AH",
    index: "02",
    focus: ["Web Development", "Graphic Design", "Practical Prototype Implementation"],
    description:
      "Contributes to web development, graphic design, and the practical implementation of the project prototype.",
  },
  {
    name: "Salma",
    initials: "S",
    index: "03",
    focus: ["Research", "Idea Development", "Project Concept Development"],
    description:
      "Contributes to research, exploring the problem space, and developing the project's core concept.",
  },
  {
    name: "Ahmed Mounir",
    initials: "AM",
    index: "04",
    focus: ["Research", "Idea Development", "Project Concept Development"],
    description:
      "Contributes to research, idea development, and shaping the project's engineering direction.",
  },
];

export function TeamPage() {
  useEffect(() => {
    applyPageSeo({
      title: "Meet the Team | WFEO Intelligent Mobility",
      description:
        "Meet the WFEO Intelligent Mobility team: research, engineering, design, and prototype contributors shaping a connected and sustainable mobility project.",
      path: "/team",
    });
  }, []);

  return (
    <div className="public-page team-page">
      <PublicNav />
      <main className="team-main">
        <header className="team-intro">
          <div className="team-kicker">THE PEOPLE BEHIND THE PROJECT</div>
          <div className="team-title-row">
            <h1 className="team-title" data-testid="heading-meet-team">Meet the Team</h1>
            <span className="team-edition" aria-label="Project team">WFEO / IM</span>
          </div>
          <p className="team-lede" data-testid="text-team-supporting">
            Behind every intelligent mobility solution is a team driven by research, engineering,
            creativity, and innovation.
          </p>
          <div className="team-index" aria-hidden="true">
            <span>TEAM DIRECTORY</span>
            <span>01 — 04&nbsp;&nbsp; / &nbsp;&nbsp;PROJECT MENTOR</span>
          </div>
        </header>

        <section className="team-roster" aria-label="Project team members">
          {teamMembers.map((member) => (
            <article
              className="team-profile"
              key={member.name}
              data-testid={`profile-member-${member.index}`}
            >
              <div className="team-profile-top">
                <span className="team-number" data-testid={`text-member-number-${member.index}`}>
                  {member.index}
                </span>
              <div
                className={`team-monogram${member.portrait ? " has-portrait" : ""}`}
                aria-hidden="true"
                data-testid={`monogram-member-${member.index}`}
              >
                {member.portrait ? (
                  <img src={member.portrait} alt="" />
                ) : (
                  <>
                    <span>{member.initials}</span>
                    <i />
                  </>
                )}
              </div>
                <span className="team-marker" aria-hidden="true">WFEO / IM</span>
              </div>
              <div className="team-profile-body">
                <div className="team-member-heading">
                  <h2 data-testid={`text-member-name-${member.index}`}>{member.name}</h2>
                  <span className="team-rule" aria-hidden="true" />
                </div>
                <ul className="team-focus" aria-label={`${member.name} responsibilities`}>
                  {member.focus.map((item, index) => (
                    <li key={item} data-testid={`text-responsibility-${member.index}-${index + 1}`}>
                      {item}
                    </li>
                  ))}
                </ul>
                <p
                  className="team-description"
                  data-testid={`text-member-description-${member.index}`}
                >
                  {member.description}
                </p>
              </div>
            </article>
          ))}
        </section>

        <section className="mentor-section" aria-labelledby="mentor-section-title" data-testid="section-project-mentor">
          <div className="mentor-rail">
            <span className="mentor-index">05</span>
            <h2 className="mentor-label" id="mentor-section-title">Project Mentor</h2>
          </div>
          <div className="mentor-content">
            <div className="mentor-mark" aria-hidden="true"><span>MS</span></div>
            <div className="mentor-copy">
              <div className="team-kicker">GUIDANCE / PROJECT DEVELOPMENT</div>
              <h3 data-testid="text-project-mentor-name">Mohamed Sobhy</h3>
              <p data-testid="text-project-mentor-description">
                Project Mentor — providing mentorship and guidance throughout the project's
                development.
              </p>
            </div>
            <span className="mentor-endmark" aria-hidden="true">WFEO</span>
          </div>
        </section>

        <footer className="team-footer">
          <span>WFEO / INTELLIGENT MOBILITY</span>
          <Link href="/" className="team-home-link" data-testid="link-team-home">
            Return to project overview <span aria-hidden="true">↗</span>
          </Link>
          <span>ENGINEERING COMPETITION PROJECT</span>
        </footer>
      </main>
    </div>
  );
}

export default TeamPage;
