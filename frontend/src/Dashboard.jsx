import { useMemo, useState } from 'react'
import { Download, Users, CheckCircle2, AlertTriangle, Briefcase, Gauge, Hourglass, Star, Bookmark, CalendarCheck, PauseCircle, ListChecks } from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie, Legend,
  AreaChart, Area, ComposedChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ScatterChart, Scatter, ZAxis
} from 'recharts'
import { dataService } from './services/dataService'

const C = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)']
const tooltipStyle = { background: 'var(--tooltip-bg)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-primary)', fontSize: 12 }
const axis = { tick: { fontSize: 11 }, tickLine: false, axisLine: false }
const normalize = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ')

function summarizeEducation(entries) {
  const categoryFor = value => {
    const text = normalize(value)
    if (!text || text === 'not found' || text === 'not listed') return 'Not found'
    if (/phd|doctorate|d phil|d phil/.test(text)) return 'Doctorate'
    if (/mba|m tech|m e|m sc|m com|m s |master|post graduate|pgdm|pg diploma/.test(text)) return 'Masters / Postgraduate'
    if (/b tech|b e |b sc|b com|bba|bca|b a |bachelor|graduate|degree/.test(text)) return 'Bachelors'
    if (/diploma|polytechnic|iti|12th|intermediate|hsc/.test(text)) return 'Diploma / School'
    if (/10th|secondary|high school|ssc/.test(text)) return 'Diploma / School'
    return 'Other'
  }
  const counts = {}
  entries.forEach(entry => {
    const category = categoryFor(entry.name)
    counts[category] = (counts[category] || 0) + (entry.value || 0)
  })
  return Object.entries(counts)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

function Empty({ text }) { return <div className="empty"><p>{text}</p></div> }
function ChartCard({ title, subtitle, children, empty, className = '' }) {
  return <section className={`card chart-card ${className}`}>
    <div className="section-title"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div></div>
    <div className="chart">{empty ? <Empty text={empty} /> : children}</div>
  </section>
}
function Kpi({ icon: Icon, label, value, tone, hint, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return <Tag className={`stat card kpi tone-${tone}${onClick ? ' kpi-link' : ''}`} onClick={onClick} type={onClick ? 'button' : undefined} title={hint}>
    <span className="kpi-icon"><Icon size={18} /></span>
    <div><small>{label}</small><strong>{value}</strong></div>
  </Tag>
}
function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url; link.download = filename
  document.body.appendChild(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
const csv = rows => rows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n')

function experienceMonths(record) {
  const text = String(record.experience || '')
  const years = Number(text.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)\b/i)?.[1] || 0)
  const months = Number(text.match(/(\d+)\s*months?\b/i)?.[1] || 0)
  return years || months ? Math.round(years * 12 + months) : null
}

/* ---------- Demo workspace ---------- */
function DemoDashboard({ onDrill, onNavigate }) {
  const [job, setJob] = useState('All')
  const [, setVersion] = useState(0)
  const stats = dataService.getDashboardStats()
  const data = dataService.getDashboardAnalytics(job)
  const education = summarizeEducation(data.education)
  const jobs = dataService.getJobs().map(item => item.title)
  const candidates = dataService.getCandidates().filter(c => job === 'All' || c.job === job).sort((a, b) => b.score - a.score)
  const count = status => dataService.getCandidates().filter(c => c.status === status).length
  const weekly = dataService.getWeeklyActivity()
  const activities = dataService.getActivities()
  const exportSnapshot = () => downloadText('staffswift-dashboard-snapshot.csv', csv([
    ['Metric', 'Value'], ['Workspace', 'Demo (fictional)'], ['Job filter', job], ['Candidates analysed', data.total], ['Average match score', data.average],
    [], ['Status', 'Candidates'], ...data.pipeline.map(r => [r.status, r.count]),
    [], ['Score band', 'Candidates'], ...data.scoreDistribution.map(r => [r.range, r.count]),
    [], ['Job', 'Candidates', 'Average score', 'Shortlisted'], ...data.byJob.map(r => [r.job, r.count, r.avgScore, r.shortlisted]),
    [], ['Skill', 'Candidates'], ...data.skills.map(r => [r.skill, r.count])
  ]))
  return <>
    <div className="dash-toolbar card">
      <label>Job role<select value={job} onChange={e => setJob(e.target.value)}><option value="All">All roles</option>{jobs.map(title => <option key={title}>{title}</option>)}</select></label>
      <div className="dash-toolbar-meta"><span>{data.total} candidates in view</span><span>Average match {data.average}%</span></div>
      <div className="dash-toolbar-actions"><button className="secondary" onClick={() => setVersion(v => v + 1)}>Refresh</button><button className="primary" onClick={exportSnapshot}><Download size={15} /> Export snapshot</button></div>
    </div>
    <div className="stats">
      <Kpi icon={Users} tone="teal" label="Resumes uploaded" value={stats.resumesUploaded} hint="Open Resume Screening" onClick={() => onNavigate('Resume Screening')} />
      <Kpi icon={CheckCircle2} tone="green" label="Analysed" value={stats.successfullyAnalysed} onClick={() => onDrill('All')} />
      <Kpi icon={AlertTriangle} tone="red" label="Failed" value={stats.failedToProcess} onClick={() => onNavigate('Reports')} />
      <Kpi icon={Briefcase} tone="blue" label="Active jobs" value={stats.activeJobs} onClick={() => onNavigate('Job Description')} />
      <Kpi icon={Gauge} tone="amber" label="Average match" value={`${stats.averageMatchScore}%`} />
      <Kpi icon={Hourglass} tone="slate" label="Awaiting review" value={stats.awaitingReview} onClick={() => onDrill('Pending Review')} />
      <Kpi icon={Star} tone="green" label="Strong matches (90+)" value={stats.strongMatches} />
      <Kpi icon={Bookmark} tone="teal" label="Shortlisted" value={dataService.getShortlist().length} onClick={() => onNavigate('Shortlisted Candidates')} />
      <Kpi icon={CalendarCheck} tone="blue" label="Interviews" value={count('Interview Scheduled')} onClick={() => onDrill('Interview Scheduled')} />
      <Kpi icon={PauseCircle} tone="amber" label="On hold" value={count('On Hold')} onClick={() => onDrill('On Hold')} />
      <Kpi icon={ListChecks} tone="rose" label="Custom lists" value={dataService.getLists().length} onClick={() => onNavigate('My Candidate Lists')} />
      <Kpi icon={Star} tone="slate" label="Bias tests run" value={stats.biasTestsCompleted} onClick={() => onNavigate('Bias Testing')} />
    </div>

    <div className="grid-2">
      <ChartCard title="Recruitment activity" subtitle="Screened vs shortlisted this week · illustrative">
        <ResponsiveContainer width="100%" height="100%"><AreaChart data={weekly} margin={{ left: -18, right: 6, top: 6 }}>
          <defs><linearGradient id="gScreened" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--c1)" stopOpacity=".35" /><stop offset="100%" stopColor="var(--c1)" stopOpacity="0" /></linearGradient></defs>
          <CartesianGrid vertical={false} /><XAxis dataKey="day" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" />
          <Area type="monotone" dataKey="screened" name="Screened" stroke="var(--c1)" strokeWidth={2.5} fill="url(#gScreened)" />
          <Area type="monotone" dataKey="shortlisted" name="Shortlisted" stroke="var(--c3)" strokeWidth={2.5} fill="transparent" />
        </AreaChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Match score distribution" subtitle="Click a slice to open ranking" empty={!data.total && 'No candidates for this role.'}>
        <ResponsiveContainer width="100%" height="100%"><PieChart>
          <Pie data={data.scoreDistribution} dataKey="count" nameKey="range" innerRadius="58%" outerRadius="86%" paddingAngle={3} stroke="none" onClick={() => onDrill('All', job)}>
            {data.scoreDistribution.map((_, i) => <Cell key={i} fill={C[i % C.length]} />)}
          </Pie><Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" />
        </PieChart></ResponsiveContainer>
      </ChartCard>
    </div>

    <div className="grid-2 even">
      <ChartCard title="Pipeline by status" subtitle="Click a bar to filter Candidate Ranking" empty={!data.pipeline.length && 'No candidates for this role.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={data.pipeline} layout="vertical" margin={{ left: 24, right: 12 }}>
          <CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="status" width={130} {...axis} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} />
          <Bar dataKey="count" name="Candidates" radius={[0, 6, 6, 0]} cursor="pointer" onClick={row => onDrill(row.status, job)}>{data.pipeline.map((_, i) => <Cell key={i} fill={C[i % C.length]} />)}</Bar>
        </BarChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Hiring funnel" subtitle="From upload to interview" empty={!data.total && 'No candidates for this role.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={data.funnel} margin={{ left: -18, right: 6 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="stage" {...axis} interval={0} /><YAxis allowDecimals={false} {...axis} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} />
          <Bar dataKey="value" name="Candidates" radius={[8, 8, 0, 0]}>{data.funnel.map((_, i) => <Cell key={i} fill={C[0]} fillOpacity={1 - i * 0.16} />)}</Bar>
        </BarChart></ResponsiveContainer>
      </ChartCard>
    </div>

    <div className="grid-2 even">
      <ChartCard title="Candidates and average score by role" subtitle="Bars: candidates · line: average score" empty={!data.byJob.length && 'No roles to show.'}>
        <ResponsiveContainer width="100%" height="100%"><ComposedChart data={data.byJob} margin={{ left: -18, right: -6 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="shortJob" {...axis} interval={0} />
          <YAxis yAxisId="l" allowDecimals={false} {...axis} /><YAxis yAxisId="r" orientation="right" domain={[0, 100]} {...axis} />
          <Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" />
          <Bar yAxisId="l" dataKey="count" name="Candidates" fill="var(--c1)" radius={[6, 6, 0, 0]} />
          <Bar yAxisId="l" dataKey="shortlisted" name="Shortlisted" fill="var(--c3)" radius={[6, 6, 0, 0]} />
          <Line yAxisId="r" type="monotone" dataKey="avgScore" name="Avg score %" stroke="var(--c4)" strokeWidth={2.5} dot={{ r: 4 }} />
        </ComposedChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Average score profile" subtitle="Strength across scoring components (%)" empty={!data.total && 'No candidates for this role.'}>
        <ResponsiveContainer width="100%" height="100%"><RadarChart data={data.radar} outerRadius="72%">
          <PolarGrid /><PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} /><PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Radar dataKey="value" name="Average %" stroke="var(--c1)" fill="var(--c1)" fillOpacity={0.3} strokeWidth={2} />
        </RadarChart></ResponsiveContainer>
      </ChartCard>
    </div>

    <div className="grid-3">
      <ChartCard title="Top skills" subtitle="Most common across candidates" empty={!data.skills.length && 'No skills found.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={data.skills} layout="vertical" margin={{ left: 18, right: 10 }}>
          <CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="skill" width={110} {...axis} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} /><Bar dataKey="count" name="Candidates" fill="var(--c2)" radius={[0, 6, 6, 0]} />
        </BarChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Experience vs score" subtitle="Each dot is a candidate" empty={!data.scatter.length && 'No candidates for this role.'}>
        <ResponsiveContainer width="100%" height="100%"><ScatterChart margin={{ left: -10, right: 10, top: 6 }}>
          <CartesianGrid /><XAxis type="number" dataKey="x" name="Experience (yrs)" {...axis} domain={[0, 'dataMax + 0.5']} /><YAxis type="number" dataKey="y" name="Score %" domain={[50, 100]} {...axis} /><ZAxis range={[60, 60]} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: '3 3' }} /><Scatter data={data.scatter} fill="var(--c3)" />
        </ScatterChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Education mix" subtitle="Highest qualification listed" empty={!data.education.length && 'No candidates for this role.'}>
        <ResponsiveContainer width="100%" height="100%"><PieChart>
          <Pie data={education} dataKey="value" nameKey="name" outerRadius="68%" stroke="none">{education.map((_, i) => <Cell key={i} fill={C[i % C.length]} />)}</Pie>
          <Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: 10, lineHeight: '14px', paddingTop: 4 }} />
        </PieChart></ResponsiveContainer>
      </ChartCard>
    </div>

    <div className="grid-2">
      <section className="card"><div className="section-title"><div><h3>Top matching candidates</h3><p>Illustrative demo scores</p></div><button className="text-button" onClick={() => onDrill('All', job)}>View all</button></div>
        <div className="table-wrap"><table><thead><tr><th>Candidate</th><th>Job</th><th>Match</th><th>Experience</th><th>Status</th></tr></thead><tbody>
          {candidates.slice(0, 8).map(c => <tr key={c.id}><td><strong>{c.name}</strong><small>{c.skills.slice(0, 3).join(' · ')}</small></td><td>{c.job}</td><td><b className="score">{c.score}%</b></td><td>{c.experience} yrs</td><td><span className="badge">{c.status}</span></td></tr>)}
        </tbody></table>{!candidates.length && <Empty text="No candidates for this role." />}</div></section>
      <section className="card"><div className="section-title"><h3>Recent activity</h3><span className="demo-label">Demo</span></div>
        <div className="activity">{activities.map(a => <div key={a.id}><span /><div><strong>{a.title}</strong><small>{a.description} · {a.time}</small></div></div>)}</div></section>
    </div>
  </>
}

/* ---------- Uploaded-data workspace ---------- */
function UploadDashboard({ uploadData, ownJobs = [], shortlistCount = 0, listCount = 0, onNavigate }) {
  const { records, totalFiles, failedCount, onReview, onSelect } = uploadData
  const [skillFocus, setSkillFocus] = useState('All')
  const allSkills = useMemo(() => Object.entries(records.flatMap(r => r.skills || []).reduce((map, skill) => { map[skill] = (map[skill] || 0) + 1; return map }, {})).sort((a, b) => b[1] - a[1]), [records])
  const view = skillFocus === 'All' ? records : records.filter(r => (r.skills || []).some(s => normalize(s) === normalize(skillFocus)))
  const skills = Object.entries(view.flatMap(r => r.skills || []).reduce((map, skill) => { map[skill] = (map[skill] || 0) + 1; return map }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([skill, count]) => ({ skill, count }))
  const status = [{ name: 'Analysed', value: records.length }, { name: 'Could not analyse', value: failedCount }].filter(r => r.value > 0)
  const bands = [['No data', m => m === null], ['<1 yr', m => m !== null && m < 12], ['1-2 yrs', m => m !== null && m >= 12 && m < 36], ['3-5 yrs', m => m !== null && m >= 36 && m < 72], ['6+ yrs', m => m !== null && m >= 72]]
  const experience = bands.map(([band, test]) => ({ band, count: view.filter(r => test(experienceMonths(r))).length }))
  const education = summarizeEducation(
    Object.entries(view.reduce((map, r) => { const key = r.education || 'Not found'; map[key] = (map[key] || 0) + 1; return map }, {}))
      .map(([name, value]) => ({ name, value }))
  )
  const perResume = [['0', n => n === 0], ['1-2', n => n >= 1 && n <= 2], ['3-5', n => n >= 3 && n <= 5], ['6+', n => n >= 6]].map(([band, test]) => ({ band, count: view.filter(r => test((r.skills || []).length)).length }))
  const completeness = ['Name', 'Email', 'Phone', 'Education', 'Skills'].map((field, i) => {
    const keys = ['name', 'email', 'phone', 'education', 'skills']
    const found = view.filter(r => Array.isArray(r[keys[i]]) ? r[keys[i]].length : r[keys[i]]).length
    return { field, found, missing: view.length - found }
  })
  const jobCoverage = ownJobs.map(job => {
    const target = new Set([...(job.requiredSkills || []), ...(job.preferredSkills || [])].map(normalize).filter(Boolean))
    return { job: job.title.length > 18 ? `${job.title.slice(0, 17)}…` : job.title, candidates: target.size ? records.filter(r => (r.skills || []).some(s => target.has(normalize(s)))).length : 0 }
  })
  const exportSnapshot = () => downloadText('staffswift-uploaded-dashboard.csv', csv([
    ['Metric', 'Value'], ['Workspace', 'Uploaded data'], ['Total files', totalFiles], ['Analysed', records.length], ['Failed', failedCount],
    [], ['Skill', 'Resumes'], ...allSkills.map(([skill, count]) => [skill, count])
  ]))
  const recent = [
    ...records.slice(0, 5).map(r => ({ id: r.key, title: 'Resume analysed', description: r.fileName })),
    ...(failedCount ? [{ id: 'failed', title: 'Analysis incomplete', description: `${failedCount} file${failedCount === 1 ? '' : 's'} could not be analysed` }] : [])
  ]
  return <>
    <div className="dash-toolbar card">
      <label>Focus on skill<select value={skillFocus} onChange={e => setSkillFocus(e.target.value)}><option value="All">All skills</option>{allSkills.map(([skill]) => <option key={skill}>{skill}</option>)}</select></label>
      <div className="dash-toolbar-meta"><span>{view.length} of {records.length} resumes in view</span></div>
      <div className="dash-toolbar-actions"><button className="primary" onClick={exportSnapshot}><Download size={15} /> Export snapshot</button></div>
    </div>
    <div className="stats">
      <Kpi icon={Users} tone="teal" label="Total resumes" value={totalFiles} />
      <Kpi icon={CheckCircle2} tone="green" label="Analysed" value={records.length} onClick={onReview} />
      <Kpi icon={AlertTriangle} tone="red" label="Failed" value={failedCount} />
      <Kpi icon={Briefcase} tone="blue" label="Saved jobs" value={ownJobs.length} onClick={() => onNavigate('Job Description')} />
      <Kpi icon={Bookmark} tone="amber" label="Shortlisted" value={shortlistCount} onClick={() => onNavigate('Shortlisted Candidates')} />
      <Kpi icon={ListChecks} tone="rose" label="Custom lists" value={listCount} onClick={() => onNavigate('My Candidate Lists')} />
    </div>
    <div className="grid-2">
      <ChartCard title="Top skills found" subtitle="Resumes mentioning each skill" empty={!skills.length && 'No skills were extracted from these resumes.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={skills} layout="vertical" margin={{ left: 22, right: 10 }}>
          <CartesianGrid horizontal={false} /><XAxis type="number" allowDecimals={false} {...axis} /><YAxis type="category" dataKey="skill" width={120} {...axis} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} /><Bar dataKey="count" name="Resumes" radius={[0, 6, 6, 0]}>{skills.map((_, i) => <Cell key={i} fill={C[i % C.length]} />)}</Bar>
        </BarChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Processing result" subtitle="Analysed vs failed files" empty={!status.length && 'No files processed yet.'}>
        <ResponsiveContainer width="100%" height="100%"><PieChart>
          <Pie data={status} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="86%" paddingAngle={3} stroke="none"><Cell fill="var(--c1)" /><Cell fill="var(--c4)" /></Pie>
          <Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" />
        </PieChart></ResponsiveContainer>
      </ChartCard>
    </div>
    <div className="grid-3">
      <ChartCard title="Experience levels" subtitle="Extracted from resumes" empty={!view.length && 'No resumes in view.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={experience} margin={{ left: -18, right: 6 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="band" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} />
          <Bar dataKey="count" name="Resumes" fill="var(--c1)" radius={[6, 6, 0, 0]} />
        </BarChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Education" subtitle="Highest qualification found" empty={!education.length && 'No resumes in view.'}>
        <ResponsiveContainer width="100%" height="100%"><PieChart>
          <Pie data={education} dataKey="value" nameKey="name" outerRadius="68%" stroke="none">{education.map((_, i) => <Cell key={i} fill={C[i % C.length]} />)}</Pie>
          <Tooltip contentStyle={tooltipStyle} /><Legend iconType="circle" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: 10, lineHeight: '14px', paddingTop: 4 }} />
        </PieChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Skills per resume" subtitle="How many skills were recognised" empty={!view.length && 'No resumes in view.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={perResume} margin={{ left: -18, right: 6 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="band" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} />
          <Bar dataKey="count" name="Resumes" fill="var(--c3)" radius={[6, 6, 0, 0]} />
        </BarChart></ResponsiveContainer>
      </ChartCard>
    </div>
    <div className="grid-2 even">
      <ChartCard title="Extraction completeness" subtitle="Which fields were found in each resume" empty={!view.length && 'No resumes in view.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={completeness} margin={{ left: -18, right: 6 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="field" {...axis} /><YAxis allowDecimals={false} {...axis} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} /><Legend iconType="circle" />
          <Bar dataKey="found" name="Found" stackId="a" fill="var(--c2)" /><Bar dataKey="missing" name="Missing" stackId="a" fill="var(--c4)" radius={[6, 6, 0, 0]} />
        </BarChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Candidates per saved job" subtitle="Exact skill overlap, not a match score" empty={!jobCoverage.length && 'Save a job description to see coverage.'}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={jobCoverage} margin={{ left: -18, right: 6 }}>
          <CartesianGrid vertical={false} /><XAxis dataKey="job" {...axis} interval={0} /><YAxis allowDecimals={false} {...axis} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-hover)' }} />
          <Bar dataKey="candidates" name="Candidates" fill="var(--c6)" radius={[6, 6, 0, 0]} />
        </BarChart></ResponsiveContainer>
      </ChartCard>
    </div>
    <div className="grid-2">
      <section className="card"><div className="section-title"><div><h3>Uploaded candidates</h3><p>Click a row for the full extracted profile</p></div><span className="demo-label">Your uploads only</span></div>
        <div className="table-wrap"><table><thead><tr><th>Candidate</th><th>Resume</th><th>Skills</th><th>Experience</th></tr></thead><tbody>
          {view.slice(0, 8).map(r => <tr key={r.key} className="clickable" onClick={() => onSelect(r)}><td><strong>{r.name || 'Name not found'}</strong><small>{r.email}</small></td><td>{r.fileName}</td><td>{(r.skills || []).slice(0, 4).join(', ') || '—'}</td><td>{r.experience || 'Not found'}</td></tr>)}
        </tbody></table>{!view.length && <Empty text="No resumes in view." />}</div>
        {view.length > 8 && <button className="text-button" onClick={onReview}>View all uploaded candidates</button>}</section>
      <section className="card"><div className="section-title"><h3>Recent activity</h3><span className="demo-label">Upload session</span></div>
        <div className="activity">{recent.length ? recent.map(a => <div key={a.id}><span /><div><strong>{a.title}</strong><small>{a.description}</small></div></div>) : <Empty text="No resume activity yet." />}</div></section>
    </div>
  </>
}

export default function Dashboard({ uploadData, ownJobs, shortlistCount, listCount, onDrill, onNavigate }) {
  return uploadData
    ? <UploadDashboard uploadData={uploadData} ownJobs={ownJobs} shortlistCount={shortlistCount} listCount={listCount} onNavigate={onNavigate} />
    : <DemoDashboard onDrill={onDrill} onNavigate={onNavigate} />
}
