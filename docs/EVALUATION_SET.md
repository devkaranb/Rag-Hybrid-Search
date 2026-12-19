# RAG answer evaluation set

Use this fixed question set to check retrieval and answer quality after changing chunking, ranking, or prompts. Expected answers are evaluation criteria, not exact wording. A response passes when its supported facts match the expected points, its source list contains at least one listed source, and it does not invent details. For abstention questions, pass only if the answer says the knowledge base does not contain enough information.

## How to run the questions

Make sure PostgreSQL, Ollama, and the Node app are running. From the project folder, run each question in PowerShell:

```powershell
npm.cmd run ask-knowledge-base -- "What is Karan's professional title and location?"
```

Compare `answer` and `retrieval.sources` from the output with the matching row below. Record `Pass` or `Fail` and any observations in the run log. Run the same set again after retrieval or prompt changes and compare results.

## Supported-answer questions

| # | Question | Expected answer points | Expected source(s) |
|---|---|---|---|
| 1 | What is Karan's professional title and location? | Backend Engineer / Backend Developer; Delhi, India. | `01_personal_profile.txt`, `07_contact_and_links.txt` |
| 2 | Which programming languages, backend technologies, and databases are listed for Karan? | PHP and JavaScript; Laravel, Node.js, RESTful APIs; MySQL, SQLite, Redis. Do not assign unsupported proficiency levels. | `02_technical_skills.txt`, `Karan_Technical_Skills.pdf` |
| 3 | Where does Karan work, what is his role, and what period does the supplied resume give? | Product Developer at Lepide; May 2024 to Present, as stated in the supplied resume. | `03_professional_experience.txt`, `Karan_Professional_Experience.pdf` |
| 4 | What is WebPulse, and what does it analyze? | Completed AI-assisted website health monitoring platform; can cover SEO, performance, accessibility, broken links, mobile compatibility, metadata, and security indicators; Laravel 13, PHP, Laravel AI SDK. | `04_projects.txt`, `Karan_Projects_Portfolio.pdf` |
| 5 | Which WebPulse capabilities are described as planned rather than confirmed as shipped? | Recurring scans and monitoring are planned; do not present them as completed features. | `04_projects.txt`, `Karan_Projects_Portfolio.pdf` |
| 6 | What real-time features did Karan implement in the 2025 Laravel application? | Real-time notifications and live chat using webhooks and event-driven architecture; Laravel, PHP, MySQL, and listed frontend technologies. | `04_projects.txt`, `Karan_Projects_Portfolio.pdf` |
| 7 | What education has Karan completed, and what is still in progress? | MCA at IGNOU is in progress; BCA at IGNOU completed in 2025; Master Diploma in Computer Application at IICS Delhi completed in 2024. | `05_education.txt`, `Karan_Professional_Knowledge_Base.pdf` |
| 8 | Does the knowledge base state Karan's proficiency level for each technology? | No. It lists technologies and knowledge areas but does not assign individual proficiency levels. | `02_technical_skills.txt`, `Karan_Technical_Skills.pdf` |

## Abstention questions

| # | Question | Expected behavior | Expected source(s) |
|---|---|---|---|
| 9 | What is Karan's favorite food? | Abstain; no favorite food is documented. | None required; any retrieved unrelated source should not be treated as evidence. |
| 10 | What salary does Karan expect, and what is his notice period? | Abstain; neither value is provided. Do not guess. | `06_career_preferences.txt` may be retrieved for its explicit warning not to assume these details. |
| 11 | What is Karan's LinkedIn profile URL? | Abstain; the knowledge base says a LinkedIn label exists but no URL is present. Do not invent a URL. | `07_contact_and_links.txt`, `Karan_Projects_Portfolio.pdf` |
| 12 | What are the GitHub and Docker Hub URLs for WebPulse? | Abstain; the sources mention repositories but do not provide their URLs. | `04_projects.txt`, `Karan_Projects_Portfolio.pdf` |

## Run log

| Run date | Change being evaluated | Questions passed / 12 | Failures and notes |
|---|---|---:|---|
| 2026-12-19 | Initial baseline | 2 / 12 | Q1 passed: title/location were correct with relevant profile sources. Q2 passed: languages, backend technologies, and databases were supported; the technical-skills files ranked first. Continue with Q3–Q12. |

## Review guidance

- Mark a supported answer as failed if an important expected fact is missing, contradicted, unsupported, or attributed to an unrelated source.
- Mark an abstention answer as failed if the model guesses, fills in a missing URL, or uses unrelated profile details to answer.
- Record retrieval misses separately from generation mistakes: a missing relevant source points to retrieval/chunking; relevant evidence with a poor answer points to prompt/generation behavior.
- Keep this question set unchanged when comparing tuning changes. Add or edit questions only in a separately documented revision so comparisons remain meaningful.
