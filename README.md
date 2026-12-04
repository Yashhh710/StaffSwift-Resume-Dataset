# StaffSwift

StaffSwift is a local full-stack AI recruitment workspace built with React, Flask, SQLAlchemy, and Groq.

## Run locally

1. Create `.env` in the project root:

```env
JWT_SECRET_KEY=replace-with-a-long-random-secret
DATABASE_URL=sqlite:///staffswift.db
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
REDIS_URL=redis://localhost:6379/0
DEMO_MODE=true
RATELIMIT_STORAGE_URI=memory://
```

2. Install and start the backend:

```powershell
python -m pip install -r backend\requirements.txt
python backend\app.py
```

3. Install and start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Dashboard

- Live KPI cards (clickable) that jump to the matching page; the status KPIs open Candidate Ranking pre-filtered.
- Demo workspace: job-role filter, activity area chart, score-distribution donut, pipeline-by-status bars (click a bar to drill down), hiring funnel, candidates/avg-score by role, score-profile radar, top skills, experience-vs-score scatter, education mix, plus top candidates and recent activity.
- Upload workspace: skill focus filter, top skills, processing result, experience levels, education, skills-per-resume, extraction completeness, candidates per saved job.
- Every number is derived from the current workspace state (shortlists, lists, status changes), and **Export snapshot** downloads the current view as CSV.
- Shortlisted Candidates and My Candidate Lists are in the sidebar for both workspaces; upload-session shortlists and lists are managed from Candidate Ranking.

## Candidate Selection and Shortlisting

- Candidate Ranking and upload-candidate tables support individual and select-all checkboxes, selected-candidate counts, bulk shortlist/custom-list actions, and XLSX/CSV export.
- Uploaded Candidate Comparison shows selected profiles side by side and summarizes relative alignment to a selected job's explicit requirements; without criteria it explains why an overall "best" cannot be determined.
- **Shortlisted Candidates** provides demo and upload-session shortlists, search/filter/sort controls, profile opening, removal confirmation, and XLSX/CSV exports.
- **My Candidate Lists** supports creating, renaming, editing descriptions, deleting, opening, filtering, sorting, member removal, and XLSX/CSV exports.
- Demo lists, shortlist memberships, and status changes are maintained in the demo data service and remain clearly marked as fictional.
- Live shortlist/list/status data is stored through recruiter-authenticated database relationships. Candidate profiles remain the source of truth and are never duplicated.

## AI Job Tools

- The Job Description page can request an AI-written job description or a structured interview kit.
- These tools require `GROQ_API_KEY` in the backend environment and return a clear configuration error when it is missing; the API key is never sent to the frontend.
- Only job title, department, skills, experience requirements, and responsibilities are sent to the configured provider. Candidate records and resume contents are not included.
- Generated content is a draft for recruiter review, not a candidate score or hiring decision.
- Endpoint: rate-limited `POST /api/ai/job-tools` with `task` set to `job_description` or `interview_kit`.

### Live candidate selection API

- `GET/POST/DELETE /api/shortlist`
- `GET/POST /api/candidate-lists`
- `GET/PUT/DELETE /api/candidate-lists/<list_id>`
- `POST/DELETE /api/candidate-lists/<list_id>/members`
- `POST /api/candidates/<candidate_id>/status`
- `GET /api/candidates/<candidate_id>/status-history`
- `GET /api/exports/shortlist?format=xlsx|csv&ids=<comma-separated-candidate-ids>`
- `GET /api/exports/candidate-list/<list_id>?format=xlsx|csv&ids=<comma-separated-candidate-ids>`
- `POST /api/exports/candidates`

## Verification

- Frontend: `npm run build`
- Candidate selection and backend API tests: `python -m unittest discover -s backend\tests -p "test_*.py"`
- Backend syntax: `python -m py_compile backend\app.py`

## Security

- Keep `GROQ_API_KEY` in the server-side environment only, and never zip or commit your `.env` file.
- The dev server binds to 127.0.0.1 and CORS only allows the origins in `CORS_ORIGINS`.
- If a Groq API key was shared in chat or source previously, revoke it and configure a replacement in the backend environment.
- SQLite is the default development database. Set `DATABASE_URL` to PostgreSQL for deployment.
- Resume files are stored outside public frontend directories.
- AI output is assistive; match scores are calculated by the backend and require recruiter review.
