import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Code2,
  FileText,
  GraduationCap,
  MapPin,
  MoveUpRight,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";

const skills = [
  "JavaScript",
  "HTML5",
  "CSS3",
  "React",
  "Next.js",
  "Svelte",
  "SASS",
  "UI Development",
];

const experience = [
  {
    role: "Frontend Web Developer",
    organization: "Aksaramaya",
    type: "Full-time",
    location: "Malang, East Java",
    period: "Feb 2021 — Present",
    description:
      "Working in a professional frontend development role, contributing to web-related tasks and user interface implementation.",
    number: "01",
  },
  {
    role: "Freelance User Interface",
    organization: "99designs",
    type: "Part-time",
    location: "Indonesia",
    period: "Sep 2019 — Present",
    description:
      "Independent freelance work focused on visual presentation and interface concepts for digital experiences.",
    number: "02",
  },
  {
    role: "Document Controller",
    organization: "Poca Group",
    type: "Internship",
    location: "Greater Surabaya",
    period: "Aug 2018 — Sep 2019",
    description:
      "An internship in document control, gaining experience in a professional organizational environment.",
    number: "03",
  },
];

export default function PortfolioPage() {
  return (
    <main className="overflow-hidden bg-[#faf9f6] text-neutral-900">
      <section className="mx-auto grid min-h-[calc(100svh-4.5rem)] w-full max-w-7xl content-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-20 lg:px-12 lg:py-24">
        <div className="flex flex-col justify-center">
          <div className="mb-8 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.18em] text-neutral-500">
            <span className="size-2 rounded-full bg-[#91b620]" />
            Frontend developer · Nganjuk, Indonesia
          </div>
          <h1 className="max-w-4xl text-[clamp(3.5rem,9vw,7.8rem)] font-medium leading-[0.91] tracking-[-0.075em]">
            Thoughtful
            <br />
            interfaces,
            <br />
            <span className="font-serif font-normal italic tracking-[-0.07em]">
              built for people.
            </span>
          </h1>
          <p className="mt-8 max-w-xl text-base leading-7 text-neutral-600 sm:text-lg sm:leading-8">
            I’m Taopan Setiaji, a frontend web developer who enjoys turning
            ideas into clear, user-friendly web experiences.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-neutral-900 px-6 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
            >
              Explore my work <ArrowDown className="size-4" />
            </a>
            <a
              href="mailto:taopansetiaji@gmail.com"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-neutral-300 px-6 text-sm font-medium transition-colors hover:bg-white"
            >
              Get in touch <ArrowUpRight className="size-4" />
            </a>
          </div>
          <div className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-neutral-200 pt-5 text-xs text-neutral-500 sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <MapPin className="size-3.5" /> East Java, Indonesia
            </span>
            <a
              href="https://www.linkedin.com/in/taopansetiaji/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-neutral-900"
            >
              LinkedIn <MoveUpRight className="size-3" />
            </a>
            <a
              href="mailto:taopansetiaji@gmail.com"
              className="transition-colors hover:text-neutral-900"
            >
              Email
            </a>
          </div>
        </div>

        <aside className="relative mx-auto flex w-full max-w-md items-center justify-center lg:mx-0 lg:justify-end">
          <div className="relative aspect-[0.82] w-full max-w-[390px] overflow-hidden rounded-[2rem] bg-[#e8e7df] p-6 sm:p-8">
            <div aria-hidden className="absolute inset-0">
              <div className="absolute -right-10 top-12 size-64 rounded-full border border-neutral-900/10" />
              <div className="absolute -right-2 top-20 size-48 rounded-full border border-neutral-900/10" />
              <div className="absolute -right-[-3.5rem] top-28 size-32 rounded-full border border-neutral-900/10" />
              <div className="absolute bottom-[-4rem] left-[-3rem] size-64 rounded-full bg-[#d7f36a]" />
              <div className="absolute bottom-12 left-12 size-36 rounded-full border border-neutral-900/15" />
            </div>
            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-500">
                  Portfolio / 2026
                </span>
                <span className="grid size-11 place-items-center rounded-full bg-[#faf9f6]">
                  <Code2 className="size-5" />
                </span>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-neutral-500">
                  A little about me
                </p>
                <p className="mt-2 max-w-[15rem] text-3xl font-medium leading-tight tracking-[-0.05em]">
                  People first.
                  <br />
                  Pixels second.
                </p>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 right-0 flex size-24 -rotate-6 flex-col items-center justify-center rounded-full bg-[#d7f36a] text-center text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] shadow-sm sm:right-[-1.25rem]">
            Open to
            <br />
            opportunities
            <ArrowRight className="mt-1 size-3.5" />
          </div>
        </aside>
      </section>

      <section id="about" className="scroll-mt-24 bg-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.7fr_1.3fr] lg:gap-24 lg:px-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
              01 / A bit about me
            </p>
            <h2 className="mt-5 max-w-sm text-4xl font-medium leading-tight tracking-[-0.06em] sm:text-5xl">
              Good web experiences feel effortless.
            </h2>
          </div>
          <div>
            <p className="max-w-2xl text-lg leading-8 text-neutral-600">
              I’m a frontend web developer with professional experience at
              Aksaramaya and freelance experience in user interface design. I
              work with HTML, CSS, JavaScript, React, and Next.js. I care about
              building approachable interfaces and presenting information
              clearly. I’m also currently learning backend development and AI
              engineering. This portfolio is also a place to share that
              learning journey through hands-on projects, including a RAG
              document system.
            </p>
            <div className="mt-9 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-neutral-200 bg-[#faf9f6] px-4 py-2 text-sm text-neutral-700"
                >
                  {skill}
                </span>
              ))}
            </div>
            <p className="mt-6 text-sm text-neutral-500">
              Also experienced in freelance UI design and document control.
              English proficiency: Intermediate.
            </p>
          </div>
        </div>
      </section>

      <section id="projects" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-24">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                02 / Learning projects
              </p>
              <h2 className="mt-5 max-w-sm text-4xl font-medium leading-tight tracking-[-0.06em] sm:text-5xl">
                Learning by building.
              </h2>
              <p className="mt-5 max-w-sm leading-7 text-neutral-600">
                Exploring backend development and AI engineering by building
                practical features from end to end.
              </p>
            </div>
            <article className="rounded-[1.75rem] bg-[#e8e7df] p-6 sm:p-9">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div className="grid size-12 place-items-center rounded-2xl bg-[#d7f36a]">
                  <FileText className="size-5" />
                </div>
                <span className="rounded-full border border-neutral-900/15 px-3 py-1.5 text-xs text-neutral-600">
                  Backend · AI engineering · RAG
                </span>
              </div>
              <h3 className="mt-8 text-3xl font-medium tracking-[-0.05em] sm:text-4xl">
                <Link
                  to="/document"
                  className="transition-colors hover:text-neutral-600"
                >
                  RAG document system
                </Link>
              </h3>
              <p className="mt-3 max-w-2xl leading-7 text-neutral-600">
                A hands-on project for learning how backend services and AI can
                work together. Add PDF documents, index their content, then
                search for relevant passages from the documents.
              </p>
              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: FileText, label: "Add PDF documents" },
                  { icon: Code2, label: "Index content" },
                  { icon: Search, label: "Search passages" },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-xl bg-[#faf9f6]/70 px-3 py-3 text-sm text-neutral-700"
                  >
                    <Icon className="size-4 shrink-0 text-neutral-500" />
                    {label}
                  </div>
                ))}
              </div>
              <Link
                to="/document"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
              >
                Explore the RAG system <ArrowUpRight className="size-4" />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section id="experience" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
          <div className="mb-12 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
                03 / Experience
              </p>
              <h2 className="mt-4 text-4xl font-medium tracking-[-0.06em] sm:text-5xl">
                Where I’ve been.
              </h2>
            </div>
            <BriefcaseBusiness className="size-8 text-neutral-400" />
          </div>
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            {experience.map((item) => (
              <article
                key={item.number}
                className="grid gap-4 py-7 sm:grid-cols-[4rem_1fr_auto] sm:gap-8 sm:py-8"
              >
                <span className="pt-1 text-xs text-neutral-400">
                  {item.number}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="text-xl font-medium tracking-tight">
                      {item.role}
                    </h3>
                    <span className="rounded-full bg-[#f0f0e9] px-2.5 py-1 text-[11px] text-neutral-600">
                      {item.type}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-neutral-500">
                    {item.organization} · {item.location}
                  </p>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600">
                    {item.description}
                  </p>
                </div>
                <span className="text-sm text-neutral-500 sm:pt-1">
                  {item.period}
                </span>
              </article>
            ))}
          </div>
          <div className="mt-10 flex items-start gap-4 rounded-2xl bg-[#faf9f6] p-5 sm:p-6">
            <GraduationCap className="mt-0.5 size-5 shrink-0 text-neutral-500" />
            <div>
              <p className="font-medium">Politeknik Negeri Malang</p>
              <p className="mt-1 text-sm text-neutral-500">
                Engineer’s Degree, Telecommunications Engineering · 2016–2019
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#d7f36a]">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-14 sm:px-8 sm:py-16 lg:flex-row lg:items-end lg:justify-between lg:px-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-600">
              Have a project in mind?
            </p>
            <h2 className="mt-3 text-4xl font-medium tracking-[-0.06em] sm:text-6xl">
              Let’s make it clear.
            </h2>
          </div>
          <div className="flex flex-col gap-3 text-sm sm:items-end">
            <a
              href="mailto:taopansetiaji@gmail.com"
              className="inline-flex items-center gap-2 font-medium"
            >
              taopansetiaji@gmail.com <ArrowUpRight className="size-4" />
            </a>
            <a
              href="https://www.linkedin.com/in/taopansetiaji/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-neutral-700"
            >
              Connect on LinkedIn <ArrowUpRight className="size-4" />
            </a>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-neutral-900/10 px-5 py-4 text-xs text-neutral-700 sm:flex-row sm:justify-between sm:px-8 lg:px-12">
          <span>© {new Date().getFullYear()} Taopan Setiaji</span>
          <span>Designed with care in East Java.</span>
        </div>
      </footer>
    </main>
  );
}
