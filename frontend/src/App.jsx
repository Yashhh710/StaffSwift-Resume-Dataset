import { useEffect, useMemo, useRef, useState } from 'react'
import { LayoutDashboard, Briefcase, Files, Trophy, Scale, GitCompareArrows, FileText, BookOpen, Settings, Upload, Sparkles, Download, ChevronRight, Database, Image as ImageIcon, BookmarkCheck, ListPlus, Trash2, X, Sun, Moon, Bookmark, ListChecks } from 'lucide-react'
import Dashboard from './Dashboard'
import * as XLSX from 'xlsx'
import { dataService } from './services/dataService'
import { analyzeResumeFile } from './services/resumeAnalysis'
import { generateAiJobContent } from './services/aiService'
import { jsPDF } from 'jspdf'
import './App.css'
import './theme.css'

const THEME_STORAGE_KEY = 'staffswift_theme'
const NAV_ITEMS = [
  ['Dashboard', LayoutDashboard], ['Job Description', Briefcase], ['Resume Screening', Files],
  ['Candidate Ranking', Trophy], ['Shortlisted Candidates', Bookmark], ['My Candidate Lists', ListChecks], ['Bias Testing', Scale], ['Candidate Comparison', GitCompareArrows],
  ['Reports', FileText], ['Prompt Library', BookOpen], ['Settings', Settings]
]
const UPLOAD_JOB_TEMPLATES = [
  {
    id: 'customer-support',
    title: 'Customer Support Specialist',
    department: 'Customer Experience',
    keywords: ['Customer Support', 'Customer Service', 'Customer Handling', 'Communication', 'CRM', 'Ticket Management', 'Client Relations'],
    requiredSkills: ['Customer Support', 'Communication', 'CRM'],
    preferredSkills: ['Ticket Management', 'Service Reporting'],
    experience: 'As defined by the hiring team',
    responsibilities: 'Respond to customer enquiries, resolve service issues, and maintain clear records in the CRM.'
  },
  {
    id: 'technical-support',
    title: 'Technical Support Associate',
    department: 'Information Technology',
    keywords: ['Technical Support', 'Troubleshooting', 'Networking', 'Windows', 'Active Directory', 'Help Desk', 'Ticketing'],
    requiredSkills: ['Troubleshooting', 'Technical Support', 'Networking'],
    preferredSkills: ['Windows', 'Active Directory', 'Ticketing'],
    experience: 'As defined by the hiring team',
    responsibilities: 'Troubleshoot technical issues, document resolutions, and support users with clear, timely communication.'
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    department: 'Analytics',
    keywords: ['Tableau', 'SQL', 'Excel', 'Data Analysis', 'Power BI', 'Reporting', 'Data Visualization'],
    requiredSkills: ['Data Analysis', 'SQL', 'Excel'],
    preferredSkills: ['Tableau', 'Power BI', 'Data Visualization'],
    experience: 'As defined by the hiring team',
    responsibilities: 'Prepare and analyze data, build clear reports, and communicate evidence-based findings to stakeholders.'
  },
  {
    id: 'operations-team-lead',
    title: 'Operations Team Lead',
    department: 'Operations',
    keywords: ['Team Leadership', 'Leadership', 'Coaching', 'Workforce Management', 'Quality Assurance', 'Reporting'],
    requiredSkills: ['Team Leadership', 'Coaching', 'Reporting'],
    preferredSkills: ['Workforce Management', 'Quality Assurance'],
    experience: 'As defined by the hiring team',
    responsibilities: 'Coordinate daily team operations, coach team members, and review service quality and performance reporting.'
  }
]

function getUploadJobSuggestions(records) {
  const normalize = value => String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ')
  const uploadedSkills = [...new Set(records.flatMap(record => Array.isArray(record.skills) ? record.skills : []).filter(Boolean))]
  return UPLOAD_JOB_TEMPLATES.map(template => {
    const keywords = new Set(template.keywords.map(normalize))
    const matchedSkills = uploadedSkills.filter(skill => keywords.has(normalize(skill)))
    return {
      ...template,
      matchedSkills,
      requiredSkills: matchedSkills.length ? [...new Set([...template.requiredSkills, ...matchedSkills])] : template.requiredSkills
    }
  }).sort((a, b) => Number(b.matchedSkills.length > 0) - Number(a.matchedSkills.length > 0))
}

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light')
  const [source, setSource] = useState(() => localStorage.getItem('staffswift_data_choice') || '')
  const [ownFiles, setOwnFiles] = useState([])
  const [page, setPage] = useState('Dashboard')
  const [screeningJobId,setScreeningJobId]=useState('')
  const [rankingFilter,setRankingFilter]=useState({status:'All',job:''})
  const go=label=>{setRankingFilter({status:'All',job:''});setPage(label)}
  const drill=(status='All',job='')=>{setRankingFilter({status,job:job&&job!=='All'?job:''});setPage('Candidate Ranking')}
  const selectedScreeningJob=dataService.getJobs().find(job=>job.id===screeningJobId)?.title||'All'
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])
  const useDemo = () => {
    localStorage.setItem('staffswift_data_choice', 'demo')
    setPage('Dashboard')
    setSource('demo')
  }
  const useOwnFiles = files => {
    setOwnFiles(files)
    setSource('uploads')
  }
  const startUploadWorkspace = () => {
    localStorage.removeItem('staffswift_data_choice')
    setOwnFiles([])
    setSource('')
  }
  if (!source) return <WelcomeChoice onDemo={useDemo} onOwnFiles={useOwnFiles} />
  if (source === 'uploads') return <>
    <OwnUploadWorkspace files={ownFiles} onFilesChange={setOwnFiles} onBack={() => { setSource(''); setOwnFiles([]) }} theme={theme} onThemeChange={setTheme}/>
  </>
  return <div className="app-shell">
    <aside>
      <div className="brand"><span className="brand-mark">S</span><div><strong>StaffSwift</strong><small>Recruitment AI</small></div></div>
      <nav>{NAV_ITEMS.map(([label, Icon]) => <button key={label} className={page === label ? 'active' : ''} onClick={() => go(label)}><Icon size={18}/><span>{label}</span></button>)}</nav>
    </aside>
    <main>
      <header><div><p className="eyebrow">Recruitment workspace</p><h1>{page}</h1></div><div className="header-actions"><ThemeToggle theme={theme} onChange={setTheme}/><span className="demo-label">Fictional demo dataset</span><button className="secondary" onClick={startUploadWorkspace}><Upload size={16}/> Upload resumes</button><button className="primary" onClick={() => setPage('Job Description')}><Sparkles size={17}/> Generate job</button></div></header>
      {page === 'Dashboard' && <Dashboard onDrill={drill} onNavigate={go}/>}
      {page === 'Job Description' && <Jobs />}
      {page === 'Resume Screening' && <Screening selectedJobId={screeningJobId} onSelectedJobChange={setScreeningJobId}/>}
      {page === 'Candidate Ranking' && <Candidates initialJob={rankingFilter.job||selectedScreeningJob} initialStatus={rankingFilter.status}/>}
      {page === 'Shortlisted Candidates' && <ShortlistedCandidates/>}
      {page === 'My Candidate Lists' && <CandidateLists/>}
      {page === 'Bias Testing' && <Bias />}
      {page === 'Candidate Comparison' && <Comparison />}
      {page === 'Reports' && <Reports />}
      {page === 'Prompt Library' && <Prompts />}
      {page === 'Settings' && <SettingsPage theme={theme} onThemeChange={setTheme} onChangeWorkspace={() => { localStorage.removeItem('staffswift_data_choice'); setSource('') }}/>}
    </main>
  </div>
}

function WelcomeChoice({ onDemo, onOwnFiles }) {
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const addFiles = incoming => {
    const accepted = incoming.filter(isSupportedUpload)
    const countExceeded = files.length + accepted.length > 50
    setError(accepted.length !== incoming.length ? 'Choose PDF or image files up to 25 MB each.' : countExceeded ? 'You can select up to 50 files.' : '')
    setFiles(current => [...current, ...accepted].slice(0, 50))
  }
  return <div className="welcome-page">
    <div className="welcome-box">
      <div className="brand"><span className="brand-mark">S</span><div><strong>StaffSwift</strong><small>Smart Hiring. Fair Screening.</small></div></div>
      <h1>How would you like to get started?</h1>
      <p className="muted">Choose a workspace to explore the recruitment assistant.</p>
      <div className="choice-grid">
        <section className="choice-card card">
          <div className="choice-icon"><Database size={22}/></div>
          <h2>Use demo data</h2>
          <p>Explore the dashboard with fictional jobs, candidate profiles, rankings, and reports.</p>
          <button className="primary wide" onClick={onDemo}>Continue with demo data</button>
        </section>
        <section className="choice-card card" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();addFiles(Array.from(e.dataTransfer.files))}}>
          <div className="choice-icon"><ImageIcon size={22}/></div>
          <h2>Upload your own data</h2>
          <p>Select resume documents from this device. PDF and image files are accepted.</p>
          <label className="file-picker secondary"><Upload size={16}/> Choose PDF or images<input type="file" accept=".pdf,application/pdf,image/*" multiple onChange={e=>addFiles(Array.from(e.target.files))}/></label>
          <div className="welcome-files">{files.map((file,index)=><div key={`${file.name}-${index}`}><span>{file.name} · {(file.size/1024).toFixed(1)} KB</span><button onClick={()=>setFiles(files.filter((_,i)=>i!==index))}>Remove</button></div>)}</div>
          {error&&<div className="error">{error}</div>}
          <button className="primary wide" disabled={!files.length} onClick={()=>onOwnFiles(files)}>Continue with selected files ({files.length}/50)</button>
          <small className="privacy-note">Files stay in this browser session. Resume files and extracted fields are not sent to an assistant service.</small>
        </section>
      </div>
    </div>
  </div>
}

function OwnUploadWorkspace({ files, onFilesChange, onBack, theme, onThemeChange }) {
  const [error,setError]=useState('')
  const [records,setRecords]=useState([])
  const [selectedSnapshot,setSelectedSnapshot]=useState(null)
  const [reviewing,setReviewing]=useState(false)
  const [ownDashboard,setOwnDashboard]=useState(false)
  const [uploadJobs,setUploadJobs]=useState([])
  const [selectedUploadJobId,setSelectedUploadJobId]=useState('All')
  const [uploadShortlist,setUploadShortlist]=useState([])
  const [uploadLists,setUploadLists]=useState([])
  const processed=useRef(new Set())
  const addRecordUpdate=(file,updates)=>setRecords(current=>{
    const key=`${file.name}:${file.lastModified}:${file.size}`
    const index=current.findIndex(item=>item.key===key)
    if(index<0)return [...current,{key,fileName:file.name,status:'Queued',...updates}]
    return current.map((item,i)=>i===index?{...item,...updates}:item)
  })
  const analyzeFiles=async incoming=>{
    for(const file of incoming){
      const key=`${file.name}:${file.lastModified}:${file.size}`
      if(processed.current.has(key))continue
      processed.current.add(key)
      addRecordUpdate(file,{status:'Analyzing locally',progress:0})
      try{
        const candidate=await analyzeResumeFile(file,progress=>addRecordUpdate(file,{progress}))
        addRecordUpdate(file,{...candidate,status:'Analysis complete',progress:100,error:null})
      }catch(ex){
        addRecordUpdate(file,{status:'Could not analyze',error:ex.message,progress:0})
      }
    }
  }
  // eslint-disable-next-line
  useEffect(()=>{analyzeFiles(files)},[])
  const addFiles=incoming=>{
    const accepted=incoming.filter(isSupportedUpload)
    const remaining=Math.max(0,50-files.length)
    const addition=accepted.slice(0,remaining)
    setError(accepted.length!==incoming.length?'Choose PDF or image files up to 25 MB each.':accepted.length>remaining?remaining===0?"You've reached the 50-file limit. Remove a file to add another.":`You can add up to ${remaining} more file${remaining===1?'':'s'} (50 maximum).`:'')
    if(!addition.length)return
    onFilesChange([...files,...addition])
    analyzeFiles(addition)
  }
  const removeFile=file=>{
    const key=`${file.name}:${file.lastModified}:${file.size}`
    onFilesChange(files.filter(item=>item!==file))
    setRecords(current=>current.filter(item=>item.key!==key))
    processed.current.delete(key)
    setUploadShortlist(current=>current.filter(item=>item.key!==key))
    setUploadLists(current=>current.map(list=>({...list,candidateKeys:list.candidateKeys.filter(item=>item!==key)})))
    if(selectedSnapshot?.key===key)setSelectedSnapshot(null)
    setError('')
  }
  const reanalyzeFile=file=>{
    const key=`${file.name}:${file.lastModified}:${file.size}`
    processed.current.delete(key)
    addRecordUpdate(file,{status:'Analyzing locally',progress:0,error:null})
    analyzeFiles([file])
  }
  const complete=useMemo(()=>records.filter(record=>record.status==='Analysis complete'),[records])
  const failed=useMemo(()=>records.filter(record=>record.status==='Could not analyze'),[records])
  const pending=useMemo(()=>records.filter(record=>record.status==='Analyzing locally'||record.status==='Queued'),[records])
  const selected=selectedSnapshot?records.find(record=>record.key===selectedSnapshot.key)||selectedSnapshot:null
  const selectedFile=selected?files.find(file=>`${file.name}:${file.lastModified}:${file.size}`===selected.key):null
  const resumeModal=selected&&<ResumeDetailModal selected={selected} selectedFile={selectedFile} onClose={()=>setSelectedSnapshot(null)} onReanalyze={reanalyzeFile}/>
  if(ownDashboard)return <><OwnDashboardShell records={complete} failedRecords={failed} totalFiles={files.length} failedCount={failed.length} ownJobs={uploadJobs} onOwnJobsChange={setUploadJobs} shortlist={uploadShortlist} onShortlistChange={setUploadShortlist} lists={uploadLists} onListsChange={setUploadLists} selectedJobId={selectedUploadJobId} onSelectedJobChange={setSelectedUploadJobId} onResumeAnalysis={()=>setOwnDashboard(false)} onChangeWorkspace={onBack} onSelect={setSelectedSnapshot} theme={theme} onThemeChange={onThemeChange}/>{resumeModal}</>
  return <div className="own-workspace">
    <header><div className="brand"><span className="brand-mark">S</span><div><strong>StaffSwift</strong><small>{reviewing?'Candidate review':'Your resume data'}</small></div></div><div className="header-actions"><ThemeToggle theme={theme} onChange={onThemeChange}/><button className="secondary" onClick={reviewing?()=>setReviewing(false):onBack}>{reviewing?'Back to analysis':'Back to start'}</button></div></header>
    {reviewing?<section className="card own-card own-review-card">
      <div className="section-title"><div><h1>Your analyzed candidates</h1><p>Review information extracted from your uploaded resumes.</p></div><div className="own-review-actions"><span className="badge">Your uploads only</span><button className="primary" onClick={()=>{setReviewing(false);setOwnDashboard(true)}}><LayoutDashboard size={15}/> Open dashboard with my data</button></div></div>
      <div className="analysis-summary"><div><strong>{complete.length}</strong><small>Analyzed</small></div><div><strong>{failed.length}</strong><small>Not included</small></div></div>
      <div className="table-wrap own-records"><table><thead><tr><th>Resume</th><th>Candidate</th><th>Email</th><th>Experience</th><th>Education</th><th>Skills found</th><th></th></tr></thead><tbody>{complete.map(record=><tr key={record.key} onClick={()=>setSelectedSnapshot(record)} className="clickable"><td>{record.fileName}</td><td>{record.name||'—'}</td><td>{record.email||'—'}</td><td>{record.experience|| (record.workExperience?.length?'Work history found':'—')}</td><td>{record.education||'—'}</td><td>{record.skills?.join(', ')||'—'}</td><td><button className="text-button" onClick={event=>{event.stopPropagation();setSelectedSnapshot(record)}}>View details</button></td></tr>)}</tbody></table></div>
      <p className="muted own-disclosure">This review contains only successfully analyzed files from this browser session. No demo candidates, scores, or AI-generated evaluations are included.</p>
    </section>:<section className="card own-card">
      <div className="section-title"><div><h1>Resume analysis</h1><p>Results are extracted locally from the resumes you selected.</p></div><span className="badge">Your data only</span></div>
      <label className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();addFiles(Array.from(e.dataTransfer.files))}}><Upload size={28}/><strong>Add PDF or image resumes</strong><span>Files stay in this browser · up to 50 files, 25 MB each<input type="file" accept=".pdf,application/pdf,image/*" multiple onChange={e=>addFiles(Array.from(e.target.files))}/></span></label>
      {error&&<div className="error">{error}</div>}
      <div className="analysis-summary"><div><strong>{files.length}</strong><small>Selected</small></div><div><strong>{complete.length}</strong><small>Analyzed</small></div><div><strong>{pending.length}</strong><small>Processing</small></div><div><strong>{failed.length}</strong><small>Could not analyze</small></div></div>
      <div className="own-next-step"><div><strong>{pending.length?'Analysis is still in progress':complete.length?'Your extracted candidates are ready':'No candidates ready yet'}</strong><span>{failed.length?`${failed.length} file${failed.length===1?' was':'s were'} not analyzed and will be excluded. `:''}Continue to review only successfully analyzed uploads.</span></div><div className="own-next-actions"><button className="secondary" disabled={!complete.length||pending.length>0} onClick={()=>setOwnDashboard(true)}><LayoutDashboard size={15}/> Go to dashboard</button><button className="primary" disabled={!complete.length||pending.length>0} onClick={()=>setReviewing(true)}>Review {complete.length} candidates <ChevronRight size={16}/></button></div></div>
      <div className="table-wrap own-records"><table><thead><tr><th>Resume</th><th>Candidate</th><th>Email</th><th>Skills found</th><th>Education</th><th>Status</th><th></th></tr></thead><tbody>
        {files.map(file=>{
          const record=records.find(item=>item.key===`${file.name}:${file.lastModified}:${file.size}`)
          return <tr key={`${file.name}:${file.lastModified}:${file.size}`} onClick={()=>record&&setSelectedSnapshot(record)} className={record?'clickable':''}>
            <td>{file.name}<small>{(file.size/1024).toFixed(1)} KB</small></td>
            <td>{record?.name||'—'}</td><td>{record?.email||'—'}</td>
            <td>{record?.skills?.join(', ')||'—'}</td><td>{record?.education||'—'}</td>
            <td><span className="badge">{record?.status||'Queued'}{record?.progress>0&&record.progress<100?` ${record.progress}%`:''}</span>{record?.error&&<small className="error-text">{record.error}</small>}</td>
            <td><button className="text-button" onClick={event=>{event.stopPropagation();removeFile(file)}}>Remove</button></td>
          </tr>
        })}
      </tbody></table>{!files.length&&<div className="empty"><p>Add resumes to extract candidate information.</p></div>}</div>
      <p className="muted own-disclosure">Local extraction only: PDF text is read in your browser and images use English OCR. No demo candidates or demo scores are used here. OCR and field extraction may be incomplete; verify details against the original resume. No AI-generated evaluation is performed.</p>
    </section>}
    {resumeModal}
  </div>
}

function OwnDashboardShell({records,failedRecords,totalFiles,failedCount,ownJobs,onOwnJobsChange,shortlist,onShortlistChange,lists,onListsChange,selectedJobId,onSelectedJobChange,onResumeAnalysis,onChangeWorkspace,onSelect,theme,onThemeChange}) {
  const [page,setPage]=useState('Dashboard')
  return <div className="app-shell own-data-app">
    <aside>
      <div className="brand"><span className="brand-mark">S</span><div><strong>StaffSwift</strong><small>Recruitment AI</small></div></div>
      <nav>{NAV_ITEMS.map(([label,Icon])=>{
        return <button key={label} className={page===label?'active':''} aria-current={page===label?'page':undefined} onClick={()=>setPage(label)}><Icon size={18}/><span>{label}</span></button>
      })}</nav>
    </aside>
    <main>
      <header><div><p className="eyebrow">Recruitment workspace</p><h1>{page}</h1></div><div className="header-actions"><ThemeToggle theme={theme} onChange={onThemeChange}/><span className="demo-label">Uploaded data only</span><button className="secondary" onClick={onResumeAnalysis}><Upload size={16}/> Resume analysis</button></div></header>
      {page==='Dashboard'&&<Dashboard uploadData={{records,totalFiles,failedCount,onReview:()=>setPage('Candidate Ranking'),onSelect}} ownJobs={ownJobs} shortlistCount={shortlist.length} listCount={lists.length} onNavigate={setPage}/>}
      {page==='Job Description'&&<Jobs uploaded ownJobs={ownJobs} onOwnJobsChange={onOwnJobsChange} uploadedRecords={records}/>}
      {page==='Resume Screening'&&<UploadedResumeScreening records={records} failedRecords={failedRecords} totalFiles={totalFiles} jobs={ownJobs} selectedJobId={selectedJobId} onSelectedJobChange={onSelectedJobChange} onSelect={onSelect} onOpenJobs={()=>setPage('Job Description')}/>}
      {page==='Candidate Ranking'&&<UploadedCandidateRanking records={records} jobs={ownJobs} onSelect={onSelect} onOpenJobs={()=>setPage('Job Description')} shortlist={shortlist} onShortlistChange={onShortlistChange} lists={lists} onListsChange={onListsChange}/>}
      {page==='Shortlisted Candidates'&&<UploadedShortlistedCandidates records={records} shortlist={shortlist} onShortlistChange={onShortlistChange}/>}
      {page==='My Candidate Lists'&&<UploadedCandidateLists records={records} lists={lists} onListsChange={onListsChange}/>}
      {page==='Bias Testing'&&<UploadedBiasTesting records={records}/>}
      {page==='Candidate Comparison'&&<UploadedCandidateComparison records={records} jobs={ownJobs} initialJobId={selectedJobId}/>}
      {page==='Reports'&&<UploadedReports records={records} failedRecords={failedRecords} totalFiles={totalFiles}/>}
      {page==='Prompt Library'&&<Prompts uploaded/>}
      {page==='Settings'&&<SettingsPage theme={theme} onThemeChange={onThemeChange} onChangeWorkspace={onChangeWorkspace}/>}
    </main>
  </div>
}

function ResumeDetailModal({selected,selectedFile,onClose,onReanalyze}) {
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal card own-resume-modal" onMouseDown={event=>event.stopPropagation()}>
    <div className="resume-detail-header"><div className="resume-avatar">{(selected.name||'R').slice(0,1).toUpperCase()}</div><div className="resume-detail-title"><h3>{selected.name||'Candidate details'}</h3><p>{selected.fileName} · Extracted locally</p></div><div className="resume-detail-actions">{selectedFile&&<button className="secondary" disabled={selected.status==='Analyzing locally'} onClick={()=>onReanalyze(selectedFile)}>{selected.status==='Analyzing locally'?'Scanning…':'Re-analyze'}</button>}<button className="secondary" onClick={onClose}>Close</button></div></div>
    <div className="resume-facts-grid">{[['Email',selected.email],['Phone',selected.phone],['Experience',selected.experience||(selected.workExperience?.length?'Details found':null)],['Education',selected.education]].map(([label,value])=><div className="resume-fact" key={label}><small>{label}</small><strong>{value||'Not found'}</strong></div>)}</div>
    <section className="resume-detail-section"><h4>Skills found</h4><div className="tag-row">{selected.skills?.length?selected.skills.map(skill=><span key={skill}>{skill}</span>):<p className="muted">No recognized skills found.</p>}</div></section>
    {selected.workExperience?.length>0&&<section className="resume-detail-section"><h4>Work experience details</h4><ul>{selected.workExperience.map((item,index)=><li key={index}>{item}</li>)}</ul></section>}
    <div className="resume-detail-columns"><section className="resume-detail-section"><h4>Projects</h4>{selected.projects?.length?<ul>{selected.projects.map((project,index)=><li key={index}>{project}</li>)}</ul>:<p className="resume-detail-empty">No projects found</p>}</section><section className="resume-detail-section"><h4>Certifications</h4>{selected.certifications?.length?<ul>{selected.certifications.map((cert,index)=><li key={index}>{cert}</li>)}</ul>:<p className="resume-detail-empty">No certifications found</p>}</section></div>
    <p className="resume-extraction-note">Extracted from this resume in your browser. Review details for accuracy.</p>
  </div></div>
}

function UploadedResumeScreening({records,failedRecords,totalFiles,jobs,selectedJobId,onSelectedJobChange,onSelect,onOpenJobs}) {
  const selectedJob=jobs.find(job=>job.id===selectedJobId)
  const normalize=value=>String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g,' ')
  const targetSkills=selectedJob?[...new Set([...(selectedJob.requiredSkills||[]),...(selectedJob.preferredSkills||[])].map(normalize).filter(Boolean))]:[]
  const matchedSkills=record=>(record.skills||[]).filter(skill=>targetSkills.includes(normalize(skill)))
  const filteredRecords=selectedJob&&targetSkills.length?records.filter(record=>matchedSkills(record).length>0):records
  return <>
    <div className="overview-grid own-screening-overview">
      <div><small>Total uploaded</small><strong>{totalFiles}</strong></div>
      <div><small>Analyzed</small><strong>{records.length}</strong></div>
      <div><small>Could not analyze</small><strong>{failedRecords.length}</strong></div>
    </div>
    <section className="card">
      <div className="section-title"><div><h3>Uploaded resume data</h3><p>All files from this upload session; extracted details are available for analyzed resumes.</p></div><span className="demo-label">Your uploads only</span></div>
      <div className="resume-job-filter"><label>Filter candidates by job description<select aria-label="Filter candidates by job description" value={selectedJobId} onChange={event=>onSelectedJobChange(event.target.value)}><option value="All">All candidates</option>{jobs.map(job=><option key={job.id} value={job.id}>{job.title}</option>)}</select></label>{!jobs.length&&<div className="resume-filter-empty"><span>No saved job descriptions yet.</span><button className="text-button" onClick={onOpenJobs}>Create a job description</button></div>}</div>
      {selectedJob&&targetSkills.length>0&&<p className="resume-filter-note">Showing {filteredRecords.length} of {records.length} analyzed resumes with exact matches to this job’s required or preferred skills. Failed uploads are excluded because their skills could not be extracted.</p>}
      {selectedJob&&!targetSkills.length&&<p className="resume-filter-note">This saved job has no required or preferred skills, so all analyzed resumes are shown. Add skills to the job description to filter candidates.</p>}
      {(records.length||failedRecords.length)?<div className="table-wrap own-records"><table><thead><tr><th>Resume</th><th>Candidate</th><th>Email</th><th>Phone</th><th>Experience</th><th>Education</th><th>Skills found</th>{selectedJob&&<th>Matched skills</th>}<th>Status</th><th></th></tr></thead><tbody>
        {filteredRecords.map(record=><tr key={record.key}><td>{record.fileName}</td><td>{record.name||'Name not found'}</td><td>{record.email||'—'}</td><td>{record.phone||'—'}</td><td>{record.experience||(record.workExperience?.length?'Details found':'Not found')}</td><td>{record.education||'Not found'}</td><td>{record.skills?.join(', ')||'—'}</td>{selectedJob&&<td>{matchedSkills(record).join(', ')||'—'}</td>}<td><span className="badge">Analysis complete</span></td><td><button className="text-button" onClick={()=>onSelect(record)}>View details</button></td></tr>)}
        {!selectedJob&&failedRecords.map(record=><tr key={record.key}><td>{record.fileName}</td><td colSpan="6">No extracted profile available{record.error?`: ${record.error}`:''}</td><td><span className="badge">Could not analyze</span></td><td>—</td></tr>)}
      </tbody></table>{selectedJob&&targetSkills.length>0&&!filteredRecords.length&&<Empty text="No analyzed resumes match the selected job skills."/>}</div>:<Empty text="No resumes have been uploaded in this session."/>}
      <p className="muted own-disclosure">This page uses only resumes uploaded in this browser session. Skill overlap is not an AI match score or hiring recommendation; verify extracted details against each original resume.</p>
    </section>
  </>
}

function isSupportedUpload(file) {
  const extension=file.name.toLowerCase().split('.').pop()
  const imageExtension=['png','jpg','jpeg','webp','gif','bmp','tif','tiff','avif','heic','heif'].includes(extension)
  return (extension==='pdf'||file.type.startsWith('image/')||imageExtension)&&file.size<=25*1024*1024
}

function Jobs({uploaded=false,ownJobs=[],onOwnJobsChange,uploadedRecords=[]}){
 const [demoJobs,setDemoJobs]=useState(()=>dataService.getJobs())
 const jobs=uploaded?ownJobs:demoJobs
 const [form,setForm]=useState({title:'',department:'',requiredSkills:'',preferredSkills:'',experience:'',responsibilities:'',employmentType:'Full-time',location:'Gurugram',status:'Draft'}),[search,setSearch]=useState(''),[statusFilter,setStatusFilter]=useState('All'),[editing,setEditing]=useState(null),[generated,setGenerated]=useState(null),[interviewKit,setInterviewKit]=useState(null),[aiLoading,setAiLoading]=useState(false),[aiError,setAiError]=useState('')
 const visible=jobs.filter(j=>j.title.toLowerCase().includes(search.toLowerCase())&&(statusFilter==='All'||j.status===statusFilter))
 const suggestions=uploaded?getUploadJobSuggestions(uploadedRecords):[]
 const reset=()=>{setForm({title:'',department:'',requiredSkills:'',preferredSkills:'',experience:'',responsibilities:'',employmentType:'Full-time',location:'Gurugram',status:'Draft'});setEditing(null);setGenerated(null);setInterviewKit(null);setAiError('')}
 const save=()=>{const payload={...form,title:form.title||(uploaded?'Untitled role':'Untitled Demo Role'),description:generated?.overview||form.responsibilities,requiredSkills:form.requiredSkills?form.requiredSkills.split(',').map(x=>x.trim()).filter(Boolean):generated?.skills||[],preferredSkills:form.preferredSkills?form.preferredSkills.split(',').map(x=>x.trim()).filter(Boolean):[],responsibilities:form.responsibilities?[form.responsibilities]:generated?.responsibilities||[],experience:form.experience||'Not specified',employmentType:form.employmentType,location:form.location,status:form.status}
 if(uploaded){const updated=editing?jobs.map(job=>job.id===editing?{...job,...payload}:job):[{...payload,id:`UPLOAD-JOB-${Date.now()}`,createdAt:new Date().toISOString().slice(0,10)},...jobs];onOwnJobsChange(updated)}else if(editing){dataService.updateJob(editing,payload);setDemoJobs(dataService.getJobs())}else{dataService.createJob(payload);setDemoJobs(dataService.getJobs())}reset()}
 const saveSuggestion=suggestion=>{
 if(jobs.some(job=>job.suggestionId===suggestion.id||(job.title===suggestion.title&&job.department===suggestion.department)))return
 const {id:suggestionId,title,department,requiredSkills,preferredSkills,experience,responsibilities}=suggestion
 onOwnJobsChange([{title,department,requiredSkills,preferredSkills,experience,responsibilities:[responsibilities],suggestionId,id:`UPLOAD-JOB-${Date.now()}`,description:responsibilities,employmentType:'Full-time',location:'Gurugram',status:'Draft',createdAt:new Date().toISOString().slice(0,10)},...jobs])
 setSearch('')
 setStatusFilter('All')
 }
 const isSuggestionSaved=suggestion=>jobs.some(job=>job.suggestionId===suggestion.id||(job.title===suggestion.title&&job.department===suggestion.department))
 const edit=j=>{setEditing(j.id);setForm({title:j.title,department:j.department,requiredSkills:(j.requiredSkills||[]).join(', '),preferredSkills:(j.preferredSkills||[]).join(', '),experience:j.experience||j.experienceRequirements||'',responsibilities:(j.responsibilities||[]).join('. '),employmentType:j.employmentType||'Full-time',location:j.location||'Gurugram',status:j.status||'Draft'})}
 const remove=id=>{if(uploaded)onOwnJobsChange(jobs.filter(job=>job.id!==id));else{dataService.deleteJob(id);setDemoJobs(dataService.getJobs())}}
 const generate=async task=>{
   setAiLoading(true)
   setAiError('')
   try{
     const result=await generateAiJobContent(task,{
       title:form.title,
       department:form.department,
       required_skills:form.requiredSkills.split(',').map(value=>value.trim()).filter(Boolean),
       preferred_skills:form.preferredSkills.split(',').map(value=>value.trim()).filter(Boolean),
       experience:form.experience,
       responsibilities:form.responsibilities
     })
     if(task==='job_description'){setGenerated(result);setInterviewKit(null)}
     else{setInterviewKit(result);setGenerated(null)}
   }catch(error){
     setAiError(error.message||'AI generation failed. Please try again.')
   }finally{
     setAiLoading(false)
   }
 }
 return <div className="grid-form"><section className="card"><div className="section-title"><h3>Job details</h3></div><div className="form-grid">
  {[['title','Job title'],['department','Department'],['requiredSkills','Required skills (comma separated)'],['preferredSkills','Preferred skills'],['experience','Experience requirements'],['responsibilities','Job responsibilities'],['location','Location']].map(([key,label])=><label key={key}>{label}<input value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}
  <label>Employment type<select value={form.employmentType} onChange={e=>setForm({...form,employmentType:e.target.value})}><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Remote</option></select></label><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Draft</option></select></label>
 </div><div className="actions"><button className="secondary" disabled={aiLoading} onClick={()=>generate('job_description')}><Sparkles size={16}/>{aiLoading?'Generating…':'Generate job description'}</button><button className="secondary" disabled={aiLoading} onClick={()=>generate('interview_kit')}><Sparkles size={16}/>{aiLoading?'Generating…':'Generate interview kit'}</button>{editing&&<button className="secondary" onClick={reset}>Cancel</button>}<button className="primary" onClick={save}>{editing?'Update job':'Save job'}</button></div>{aiError&&<div className="error" role="alert">{aiError}</div>}{generated&&<div className="generated"><h4>AI-generated job description draft</h4><p>{generated.overview}</p><h5>Responsibilities</h5><ul>{(generated.responsibilities||[]).map((item,index)=><li key={index}>{item}</li>)}</ul><h5>Qualifications</h5><ul>{(generated.required_qualifications||[]).map((item,index)=><li key={`required-${index}`}>{item}</li>)}</ul><p className="muted">Review and edit this draft before saving or publishing.</p></div>}{interviewKit&&<div className="generated"><h4>Structured interview kit</h4><ol className="ai-question-list">{(interviewKit.questions||[]).map((item,index)=><li key={index}><strong>{item.question}</strong><small>{item.competency}</small><p>Follow-up: {item.follow_up}</p></li>)}</ol><h5>Evaluation criteria</h5><ul>{(interviewKit.evaluation_criteria||[]).map((item,index)=><li key={index}>{item}</li>)}</ul><p className="muted">{interviewKit.inclusivity_note}</p></div>}<p className="ai-disclosure">AI receives job-role details only. Candidate records and resume contents are not sent.</p>{uploaded&&<p className="muted">Job descriptions are saved in this browser session only. No demo jobs are loaded.</p>}</section>
 <section className="card"><div className="section-title"><h3>Saved jobs</h3><span className="demo-label">{uploaded?'Upload session':'Session state'}</span></div><div className="toolbar"><input placeholder="Search jobs" value={search} onChange={e=>setSearch(e.target.value)} /><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option>All</option><option>Active</option><option>Draft</option></select></div>{uploaded&&<div className="job-suggestions"><div className="suggestion-title"><h4>Suggested job descriptions</h4><p>Ready-to-use templates, prioritized by skills found in your uploaded resumes.</p></div>{suggestions.map(suggestion=>{const saved=isSuggestionSaved(suggestion);return <article className="job-suggestion" key={suggestion.id}><div className="job-suggestion-copy"><strong>{suggestion.title}</strong><small>{suggestion.department} · {suggestion.requiredSkills.join(', ')}</small><span>{suggestion.matchedSkills.length?`From uploaded skills: ${suggestion.matchedSkills.join(', ')}`:'Ready-to-use template'}</span></div><button className={saved?'secondary':'primary'} disabled={saved} onClick={()=>saveSuggestion(suggestion)}>{saved?'Saved':'Save job'}</button></article>})}<p className="suggestion-disclaimer">Suggestions use extracted skills only; confirm requirements before publishing.</p></div>}<h4 className="saved-jobs-heading">Saved jobs</h4>{visible.map(j=><div className="list-row" key={j.id}><div><strong>{j.title}</strong><small>{j.department} · {j.location} · {j.status}</small></div><div className="row-actions"><button onClick={()=>edit(j)}>Edit</button><button onClick={()=>remove(j.id)}>Delete</button></div></div>)}{!visible.length&&<Empty text={uploaded?'Choose a suggestion above or create a job description.':'No matching jobs.'}/>}</section></div>
}

function Screening({selectedJobId,onSelectedJobChange}){
 const [jobs]=useState(()=>dataService.getJobs())
 const job=selectedJobId
 const [files,setFiles]=useState([])
 const [result,setResult]=useState(null)
 const [busy,setBusy]=useState(false)
 const [progress,setProgress]=useState(0)
 const [error,setError]=useState('')
 const addFiles=list=>{
   if(busy)return
   const valid=list.filter(isSupportedUpload)
   setError(valid.length===list.length?'':'Choose PDF or image files up to 25 MB each.')
   setResult(null)
   setFiles(prev=>[...prev,...valid].slice(0,50))
 }
 const submit=()=>{
   if(!job||!files.length)return
   const selectedJob=jobs.find(item=>item.id===job)
   if(!selectedJob)return
   setBusy(true);setProgress(0);setResult(null)
   let value=0
   const timer=setInterval(()=>{
     value=Math.min(100,value+10);setProgress(value)
     if(value===100){
       clearInterval(timer)
       const completed=Math.max(0,files.length-2)
       setBusy(false)
       setResult({total:files.length,completed,failed:Math.min(2,files.length),jobTitle:selectedJob.title,files:files.map((file,index)=>({name:file.name,status:index<completed?'Simulated success':'Simulated failure'})),status:'Simulated processing complete',simulated:true})
     }
   },180)
 }
 return <div className="grid-form">
   <section className="card">
     <div className="section-title"><h3>Upload resumes</h3><p>PDF/image simulation · no AI API request</p></div>
     <label>Select target job<select value={job} disabled={busy} onChange={e=>{onSelectedJobChange(e.target.value);setResult(null)}}><option value="">Choose a job</option>{jobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}</select></label>
     <label className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();addFiles(Array.from(e.dataTransfer.files))}}>
       <Upload size={28}/><strong>Drop PDF or image resumes here</strong><span>or click to browse</span>
       <input type="file" accept=".pdf,application/pdf,image/*" multiple disabled={busy} onChange={e=>addFiles(Array.from(e.target.files))}/>
     </label>
     {error&&<div className="error">{error}</div>}
     <div className="file-list">{files.map((f,i)=><div key={`${f.name}-${i}`}><span>{f.name} · {(f.size/1024).toFixed(1)} KB</span><button disabled={busy} onClick={()=>{setFiles(files.filter((_,n)=>n!==i));setResult(null)}}>Remove</button></div>)}</div>
     <button className="primary wide" disabled={!job||!files.length||busy} onClick={submit}>{busy?`Simulating processing… ${progress}%`:'Upload and process demo batch'}</button>
   </section>
   <section className="card">
     <div className="section-title"><h3>Processing summary</h3><span className="demo-label">Simulated</span></div>
     {busy&&<div className="progress-bar"><span style={{width:`${progress}%`}}/></div>}
     {result?<><div className="progress-summary"><div><strong>{result.total}</strong><small>Total</small></div><div><strong>{result.completed}</strong><small>Completed</small></div><div><strong>{result.failed}</strong><small>Failed</small></div></div><section className="screening-results"><div className="section-title"><div><h4>Results for {result.jobTitle}</h4><p>Only this selected job is included.</p></div><span className="demo-label">Selected job only</span></div><div className="table-wrap"><table><thead><tr><th>Uploaded resume</th><th>Simulation status</th></tr></thead><tbody>{result.files.map((file,index)=><tr key={`${file.name}-${index}`}><td>{file.name}</td><td><span className="badge">{file.status}</span></td></tr>)}</tbody></table></div><p className="muted">This is a demo simulation; it does not calculate candidate matches or AI scores.</p></section></>:<Empty text="Upload a demo batch to begin simulated screening."/>}
   </section>
 </div>
}

const exportRows=(candidates,listName='',demo=true)=>candidates.map(c=>({
  'Data Source':demo?'Demo (fictional)':'Uploaded resume',
  'Candidate ID':c.id||'',
  'Candidate Name':c.name||'',
  'Email':c.email||'',
  'Phone':c.phone||'',
  'Job Title':c.job||c.jobTitle||'',
  'Location':c.location||'',
  'Experience':typeof c.experience==='number'?`${c.experience} yrs`:(c.experience||''),
  'Education':c.education||'',
  'Skills':(c.skills||[]).join('; '),
  'Match Score (%)':demo?(c.score??c.match_score??''):'',
  'Missing Skills':(c.missingSkills||[]).join('; '),
  'Candidate Status':c.status||'',
  'Shortlist Date':c.shortlistDate?new Date(c.shortlistDate).toISOString().slice(0,10):'',
  'Custom List Name':listName
}))
function saveBlob(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),0)}
function downloadSpreadsheet(candidates,filename='staffswift_candidates',format='xlsx',listName='',demo=true){
 const rows=exportRows(candidates,listName,demo)
 const headers=Object.keys(exportRows([{}],'',demo)[0])
 if(format==='csv'){
  const escape=value=>`"${String(value??'').replaceAll('"','""')}"`
  saveBlob(new Blob(['\ufeff'+headers.map(escape).join(',')+'\r\n'+rows.map(row=>headers.map(key=>escape(row[key])).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),`${filename}.csv`)
  return
 }
 const worksheet=XLSX.utils.aoa_to_sheet([
  ['StaffSwift Candidate Export'],
  [`Export date: ${new Date().toISOString()}`],
  [demo?'DEMO DATA - fictional records':'Uploaded resume data - extracted locally; verify against originals']
 ])
 XLSX.utils.sheet_add_json(worksheet,rows,{origin:'A5',header:headers})
 worksheet['!autofilter']={ref:`A5:${XLSX.utils.encode_col(headers.length-1)}${Math.max(5,rows.length+5)}`}
 worksheet['!cols']=headers.map(key=>({wch:Math.max(key.length,Math.min(32,rows.reduce((max,row)=>Math.max(max,String(row[key]??'').length),0)))}))
 const workbook=XLSX.utils.book_new()
 XLSX.utils.book_append_sheet(workbook,worksheet,(listName||'Candidates').replace(/[\\/?*[\]:]/g,' ').slice(0,31))
 XLSX.writeFile(workbook,`${filename}.xlsx`)
}

function Candidates({initialJob='All',initialStatus='All'}){
 const [query,setQuery]=useState(''),[job,setJob]=useState(initialJob),[status,setStatus]=useState(initialStatus),[sort,setSort]=useState('desc'),[page,setPage]=useState(1),[selected,setSelected]=useState(null),[selectedIds,setSelectedIds]=useState([]),[listModal,setListModal]=useState(false),[toast,setToast]=useState('')
 const all=dataService.getCandidates()
 const visible=all.filter(c=>(c.name.toLowerCase().includes(query.toLowerCase())||(c.skills||[]).join(' ').toLowerCase().includes(query.toLowerCase()))&&(job==='All'||c.job===job)&&(status==='All'||c.status===status)).sort((a,b)=>sort==='desc'?b.score-a.score:a.score-b.score)
 const pageSize=10,pages=Math.ceil(visible.length/pageSize),rows=visible.slice((page-1)*pageSize,page*pageSize)
 const jobs=[...new Set(all.map(c=>c.job))]
 const category=c=>c.score>=90?'Strong Match':c.score>=80?'Good Match':c.score>=70?'Partial Match':'Low Match'
 const toggle=id=>setSelectedIds(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id])
 const toggleAll=()=>setSelectedIds(current=>rows.every(c=>current.includes(c.id))?current.filter(id=>!rows.some(c=>c.id===id)): [...new Set([...current,...rows.map(c=>c.id)])])
 const selectedCandidates=all.filter(c=>selectedIds.includes(c.id))
 const notify=text=>{setToast(text);window.setTimeout(()=>setToast(''),2500)}
 const addToShortlist=()=>{dataService.addToShortlist(selectedIds);notify(`${selectedIds.length} candidate${selectedIds.length===1?'':'s'} added to shortlist`)}
 const removeFromShortlist=()=>{dataService.removeFromShortlist(selectedIds);notify(`${selectedIds.length} candidate${selectedIds.length===1?'':'s'} removed from shortlist`)}
 const [chosenList,setChosenList]=useState('')
 return <section className="card"><div className="section-title"><div><h3>Candidate ranking</h3><p>{job==='All'?'Illustrative demo scores · not AI-generated evaluations':`Showing results for ${job} · illustrative demo scores only`}</p></div><span className="demo-label">{all.length} demo candidates</span></div>
 {toast&&<div className="toast" role="status">{toast}</div>}
 <div className="toolbar"><input placeholder="Search name or skill" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);setSelectedIds([])}}/><select value={job} onChange={e=>{setJob(e.target.value);setPage(1);setSelectedIds([])}}><option>All</option>{jobs.map(j=><option key={j}>{j}</option>)}</select><select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);setSelectedIds([])}}><option>All</option><option>New</option><option>Under Review</option><option>Shortlisted</option><option>Shortlisted for Review</option><option>Interview Scheduled</option><option>Selected</option><option>Rejected</option><option>On Hold</option><option>Pending Review</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="desc">Highest score</option><option value="asc">Lowest score</option></select></div>
 {selectedIds.length>0&&<div className="bulk-toolbar"><strong>{selectedIds.length} selected</strong><button className="primary" onClick={addToShortlist}><BookmarkCheck size={15}/> Add to Shortlist</button><button className="secondary" onClick={()=>setListModal(true)}><ListPlus size={15}/> Add to Custom List</button><button className="secondary" onClick={removeFromShortlist}>Remove from Shortlist</button><button className="secondary" onClick={()=>downloadSpreadsheet(selectedCandidates,'staffswift_selected_candidates','xlsx')}><Download size={15}/> Export XLSX</button><button className="secondary" onClick={()=>downloadSpreadsheet(selectedCandidates,'staffswift_selected_candidates','csv')}>Export CSV</button><button className="text-button" onClick={()=>setSelectedIds([])}>Clear Selection</button></div>}
 <div className="table-wrap"><table><thead><tr><th><input type="checkbox" aria-label="Select all candidates" checked={rows.length>0&&rows.every(c=>selectedIds.includes(c.id))} onChange={toggleAll}/></th><th>Rank</th><th>Candidate</th><th>Job role</th><th>Skills matched</th><th>Experience</th><th>Score</th><th>Status</th><th>Category</th></tr></thead><tbody>{rows.map(c=><tr key={c.id} className={selectedIds.includes(c.id)?'selected-row clickable':'clickable'}><td onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={`Select ${c.name}`} checked={selectedIds.includes(c.id)} onChange={()=>toggle(c.id)}/></td><td onClick={()=>setSelected(c)}>{visible.indexOf(c)+1}</td><td onClick={()=>setSelected(c)}><strong>{c.name}</strong><small>{c.id} · {c.education}</small></td><td onClick={()=>setSelected(c)}>{c.job}</td><td onClick={()=>setSelected(c)}>{c.skills.slice(0,3).join(', ')}</td><td onClick={()=>setSelected(c)}>{c.experience} yrs</td><td onClick={()=>setSelected(c)}><b className="score">{c.score}%</b></td><td onClick={()=>setSelected(c)}><span className="badge status-badge">{c.status||'New'}</span></td><td onClick={()=>setSelected(c)}><span className="badge">{category(c)}</span></td></tr>)}</tbody></table></div>
 <div className="pagination"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {pages||1}</span><button disabled={page===pages||pages===0} onClick={()=>setPage(page+1)}>Next</button></div>
 {listModal&&<div className="modal-backdrop" onMouseDown={()=>setListModal(false)}><div className="modal card" onMouseDown={e=>e.stopPropagation()}><div className="section-title"><div><h3>Add to custom list</h3><p>Select a list for {selectedIds.length} candidate{selectedIds.length===1?'':'s'}.</p></div><button className="icon-button" onClick={()=>setListModal(false)}><X size={16}/></button></div><select value={chosenList} onChange={e=>setChosenList(e.target.value)}><option value="">Choose a list</option>{dataService.getLists().map(list=><option key={list.id} value={list.id}>{list.name}</option>)}</select>{!dataService.getLists().length&&<p className="muted">Create a candidate list first.</p>}<div className="actions"><button className="secondary" onClick={()=>setListModal(false)}>Cancel</button><button className="primary" disabled={!chosenList} onClick={()=>{dataService.addCandidatesToList(chosenList,selectedIds);setListModal(false);notify('Candidates added to custom list')}}>Add candidates</button></div></div></div>}
 {selected&&<CandidateDetail candidate={selected} close={()=>setSelected(null)}/>}
 </section>
}

function UploadedCandidateRanking({records,jobs=[],onSelect,onOpenJobs,shortlist=[],onShortlistChange,lists=[],onListsChange}){
 const [query,setQuery]=useState('')
 const [selectedIds,setSelectedIds]=useState([])
 const [sort,setSort]=useState('name')
 const [jobFilter,setJobFilter]=useState('All')
 const [skillFilter,setSkillFilter]=useState('All')
 const [educationFilter,setEducationFilter]=useState('All')
 const [experienceFilter,setExperienceFilter]=useState('All')
 const [page,setPage]=useState(1)
 const [listModal,setListModal]=useState(false)
 const [chosenList,setChosenList]=useState('')
 const [toast,setToast]=useState('')
 const notify=text=>{setToast(text);window.setTimeout(()=>setToast(''),2500)}
 const shortlistedKeys=new Set(shortlist.map(item=>item.key))
 const addSelectedToShortlist=()=>{const fresh=selectedIds.filter(key=>!shortlistedKeys.has(key));onShortlistChange([...fresh.map(key=>({key,date:new Date().toISOString()})),...shortlist]);notify(fresh.length?`${fresh.length} candidate${fresh.length===1?'':'s'} added to shortlist`:'Already shortlisted')}
 const removeSelectedFromShortlist=()=>{onShortlistChange(shortlist.filter(item=>!selectedIds.includes(item.key)));notify('Removed from shortlist')}
 const addSelectedToList=()=>{onListsChange(lists.map(list=>list.id===chosenList?{...list,candidateKeys:[...new Set([...list.candidateKeys,...selectedIds])]}:list));setListModal(false);setChosenList('');notify('Candidates added to list')}
 const normalize=value=>String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g,' ')
 const experienceMonths=record=>{
   const text=String(record.experience||'')
   const years=Number(text.match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)\b/i)?.[1]||0)
   const months=Number(text.match(/(\d+)\s*months?\b/i)?.[1]||0)
   return years||months?Math.round(years*12+months):null
 }
 const selectedJob=jobs.find(job=>job.id===jobFilter)
 const jobSkills=new Set(selectedJob?[...(selectedJob.requiredSkills||[]),...(selectedJob.preferredSkills||[])].map(normalize).filter(Boolean):[])
 const matchedJobSkills=record=>(record.skills||[]).filter(skill=>jobSkills.has(normalize(skill)))
 const skills=[...new Set(records.flatMap(record=>record.skills||[]))].sort((a,b)=>a.localeCompare(b))
 const educations=[...new Set(records.map(record=>record.education).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
 const experienceMatches=record=>{
   if(experienceFilter==='All')return true
   const months=experienceMonths(record)
   if(experienceFilter==='Unknown')return months===null
   if(months===null)return false
   if(experienceFilter==='Under2')return months<24
   if(experienceFilter==='2to5')return months>=24&&months<72
   if(experienceFilter==='6to9')return months>=72&&months<120
   return months>=120
 }
 const matching=records.filter(record=>{
   const searchText=`${record.name||''} ${record.email||''} ${record.fileName||''} ${(record.skills||[]).join(' ')} ${record.education||''}`.toLowerCase()
   return searchText.includes(query.toLowerCase())&&
     (skillFilter==='All'||(record.skills||[]).some(skill=>normalize(skill)===normalize(skillFilter)))&&
     (educationFilter==='All'||record.education===educationFilter)&&
     experienceMatches(record)&&
     (!selectedJob||!jobSkills.size||matchedJobSkills(record).length>0)
 })
 const sorted=[...matching].sort((a,b)=>{
   if(sort==='experienceDesc'||sort==='experienceAsc'){
     const monthsA=experienceMonths(a)
     const monthsB=experienceMonths(b)
     if(monthsA===null&&monthsB===null)return 0
     if(monthsA===null)return 1
     if(monthsB===null)return -1
     return sort==='experienceDesc'?monthsB-monthsA:monthsA-monthsB
   }
   if(sort==='skillsDesc')return (b.skills||[]).length-(a.skills||[]).length
   return (a.name||a.fileName).localeCompare(b.name||b.fileName)
 })
 const pageSize=10
 const pages=Math.ceil(sorted.length/pageSize)
 const rows=sorted.slice((page-1)*pageSize,page*pageSize)
 const updateFilter=setter=>event=>{setter(event.target.value);setPage(1);setSelectedIds([])}
 const toggleUploadSelection=key=>setSelectedIds(current=>current.includes(key)?current.filter(item=>item!==key):[...current,key])
 const selectedUploadCandidates=records.filter(record=>selectedIds.includes(record.key))
 const toggleAllUpload=()=>setSelectedIds(current=>{
   const allRowsSelected=rows.every(record=>current.includes(record.key))
   return allRowsSelected
     ? current.filter(id=>!rows.some(record=>record.key===id))
     : [...new Set([...current,...rows.map(record=>record.key)])]
 })
 const exportSelectedUploads=format=>{
   const candidates=selectedUploadCandidates.map(record=>({...record,id:record.key,job:selectedJob?.title||'Upload session',experience:Number(String(record.experience||'').match(/\d+/)?.[0]||0)}))
   downloadSpreadsheet(candidates,'staffswift_selected_uploaded_candidates',format,'',false)
 }
 return <section className="card"><div className="section-title"><div><h3>Uploaded candidate profiles</h3><p>Extracted resume details only; no match scores or AI ranking are generated.</p></div><span className="demo-label">Your uploads only</span></div><div className="toolbar uploaded-candidate-filters"><input aria-label="Search candidates" placeholder="Search candidates, resumes, or skills" value={query} onChange={updateFilter(setQuery)}/><select aria-label="Filter by job description" value={jobFilter} onChange={updateFilter(setJobFilter)}><option value="All">All job descriptions</option>{jobs.map(job=><option key={job.id} value={job.id}>{job.title}</option>)}</select><select aria-label="Filter by skill" value={skillFilter} onChange={updateFilter(setSkillFilter)}><option value="All">All skills</option>{skills.map(skill=><option key={skill}>{skill}</option>)}</select><select aria-label="Filter by education" value={educationFilter} onChange={updateFilter(setEducationFilter)}><option value="All">All education</option>{educations.map(education=><option key={education}>{education}</option>)}</select><select aria-label="Filter by experience" value={experienceFilter} onChange={updateFilter(setExperienceFilter)}><option value="All">All experience</option><option value="Under2">Under 2 years</option><option value="2to5">2-5 years</option><option value="6to9">6-9 years</option><option value="10plus">10+ years</option><option value="Unknown">Experience not found</option></select><select aria-label="Sort candidates" value={sort} onChange={updateFilter(setSort)}><option value="name">Name A-Z</option><option value="experienceDesc">Experience high-low</option><option value="experienceAsc">Experience low-high</option><option value="skillsDesc">Most skills found</option></select></div>{selectedJob&&<p className="candidate-filter-note">{jobSkills.size?`Filtered by exact overlap with ${selectedJob.title} required and preferred skills. This is not a match score.`:`${selectedJob.title} has no required or preferred skills; job filtering is not applied.`}</p>}{!jobs.length&&<p className="candidate-filter-note">No saved job descriptions yet. <button className="text-button" onClick={onOpenJobs}>Create one</button> to filter candidates by its skills.</p>} {selectedIds.length>0&&<div className="bulk-toolbar"><strong>{selectedIds.length} selected</strong> <button className="primary" onClick={addSelectedToShortlist}><BookmarkCheck size={15}/> Add to Shortlist</button><button className="secondary" onClick={()=>setListModal(true)}><ListPlus size={15}/> Add to Custom List</button><button className="secondary" onClick={removeSelectedFromShortlist}>Remove from Shortlist</button><button className="secondary" onClick={()=>exportSelectedUploads('xlsx')}>Export XLSX</button><button className="secondary" onClick={()=>exportSelectedUploads('csv')}>Export CSV</button><button className="text-button" onClick={()=>setSelectedIds([])}>Clear Selection</button></div>}
 <div className="candidate-filter-count">Showing {rows.length?((page-1)*pageSize+1):0}-{Math.min(page*pageSize,sorted.length)} of {sorted.length} candidates</div><div className="table-wrap"><table><thead><tr><th><input type="checkbox" aria-label="Select all uploaded candidates" checked={rows.length>0&&rows.every(record=>selectedIds.includes(record.key))} onChange={toggleAllUpload}/></th><th>Rank</th><th>Candidate</th><th>Resume</th><th>Email</th><th>Experience</th><th>Education</th><th>Skills</th>{selectedJob&&jobSkills.size>0&&<th>Job skills matched</th>}</tr></thead><tbody>{rows.map((record,index)=><tr key={record.key} className="clickable"><td onClick={event=>event.stopPropagation()}><input type="checkbox" aria-label={`Select ${record.name||record.fileName}`} checked={selectedIds.includes(record.key)} onChange={()=>toggleUploadSelection(record.key)}/></td><td onClick={()=>onSelect(record)}>{(page-1)*pageSize+index+1}</td><td onClick={()=>onSelect(record)}>{record.name||'Name not found'}</td><td>{record.fileName}</td><td>{record.email||'—'}</td><td>{record.experience||'Not found'}</td><td>{record.education||'Not found'}</td><td>{record.skills?.join(', ')||'—'}</td>{selectedJob&&jobSkills.size>0&&<td>{matchedJobSkills(record).join(', ')||'—'}</td>}</tr>)}</tbody></table>{!rows.length&&<Empty text="No candidates match these filters."/>}</div><div className="pagination"><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {pages||1}</span><button disabled={page===pages||pages===0} onClick={()=>setPage(page+1)}>Next</button></div>{toast&&<div className="toast" role="status">{toast}</div>}{listModal&&<div className="modal-backdrop" onMouseDown={()=>setListModal(false)}><div className="modal card" onMouseDown={e=>e.stopPropagation()}><div className="section-title"><div><h3>Add to custom list</h3><p>Select a list for {selectedIds.length} candidate{selectedIds.length===1?'':'s'}.</p></div><button className="icon-button" onClick={()=>setListModal(false)}><X size={16}/></button></div><select value={chosenList} onChange={e=>setChosenList(e.target.value)}><option value="">Choose a list</option>{lists.map(list=><option key={list.id} value={list.id}>{list.name}</option>)}</select>{!lists.length&&<p className="muted">Create a list first under My Candidate Lists.</p>}<div className="actions"><button className="secondary" onClick={()=>setListModal(false)}>Cancel</button><button className="primary" disabled={!chosenList} onClick={addSelectedToList}>Add candidates</button></div></div></div>}</section>
}

function UploadedBiasTesting({records}){
 const [checked,setChecked]=useState(false)
 const fields=[['Name',record=>record.name],['Email',record=>record.email],['Phone',record=>record.phone],['Experience',record=>record.experience||record.workExperience?.length],['Education',record=>record.education],['Skills',record=>record.skills?.length]]
 return <><div className="grid-form"><section className="card"><div className="section-title"><div><h3>Bias testing availability</h3><p>Uploaded resumes are parsed locally. This workspace does not score candidates or connect to a scoring model.</p></div><span className="demo-label">No model test</span></div><p className="muted">A genuine bias test requires repeated outputs from the model being evaluated. This upload-only workspace cannot produce bias scores or certify fairness.</p><button className="primary" onClick={()=>setChecked(true)}>Check extracted field coverage</button>{checked&&<p className="muted">Coverage check complete. This reports missing extracted fields only; it is not an AI fairness or bias test.</p>}</section><section className="card"><div className="section-title"><h3>Uploaded profiles</h3></div><div className="overview-grid"><div><small>Analyzed resumes</small><strong>{records.length}</strong></div><div><small>Fields checked</small><strong>{fields.length}</strong></div></div></section></div><section className="card"><div className="section-title"><h3>Extracted field coverage</h3><span className="demo-label">Upload data only</span></div><div className="table-wrap"><table><thead><tr><th>Resume</th><th>Candidate</th><th>Field</th><th>Found</th></tr></thead><tbody>{records.flatMap(record=>fields.map(([label,hasValue])=><tr key={`${record.key}-${label}`}><td>{record.fileName}</td><td>{record.name||'Name not found'}</td><td>{label}</td><td>{hasValue(record)?'Yes':'Not found'}</td></tr>))}</tbody></table></div></section></>
}

function UploadedCandidateComparison({records,jobs=[],initialJobId='All'}){
 const [selected,setSelected]=useState([])
 const [query,setQuery]=useState('')
 const [jobId,setJobId]=useState(initialJobId)
 const visible=records.filter(record=>`${record.name||''} ${record.fileName||''} ${record.email||''}`.toLowerCase().includes(query.toLowerCase()))
 const chosen=records.filter(record=>selected.includes(record.key))
 const selectedJob=jobs.find(job=>job.id===jobId)
 const toggle=key=>setSelected(current=>current.includes(key)?current.filter(item=>item!==key):current.length<3?[...current,key]:current)
 const requiredSkills=[...new Set((selectedJob?.requiredSkills||[]).map(skill=>String(skill).trim()).filter(Boolean))]
 const normalize=value=>String(value||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ')
 const parseExperienceYears=value=>{
   const match=String(value||'').match(/(\d+(?:\.\d+)?)\s*(?:years?|yrs?)\b/i)
   return match?Number(match[1]):null
 }
 const minimumExperience=parseExperienceYears(selectedJob?.experience)
 const assessments=chosen.map(record=>{
   const skills=Array.isArray(record.skills)?record.skills:[]
   const matchedSkills=requiredSkills.filter(required=>skills.some(skill=>normalize(skill)===normalize(required)))
   return {record,matchedSkills,experienceYears:parseExperienceYears(record.experience)}
 })
 let conclusion=''
 if(chosen.length){
   if(!selectedJob){
     conclusion='Select a saved job to compare candidates against explicit role requirements. Without job criteria, the available resume fields are not enough to determine who is best overall.'
   }else if(!requiredSkills.length&&minimumExperience===null){
     conclusion=`${selectedJob.title} has no parsed required skills or minimum-experience requirement. The profiles are shown side by side, but the available criteria do not support choosing a strongest match.`
   }else{
     let leaders=assessments
     const highestMatched=requiredSkills.length?Math.max(...leaders.map(item=>item.matchedSkills.length)):null
     if(requiredSkills.length){
       leaders=leaders.filter(item=>item.matchedSkills.length===highestMatched)
     }
     if(requiredSkills.length&&highestMatched===0){
       conclusion=`None of the selected profiles list any of ${selectedJob.title}'s ${requiredSkills.length} required skills. The extracted data does not support identifying a strongest match.`
     }else if(!requiredSkills.length&&minimumExperience!==null&&leaders.every(item=>item.experienceYears===null)){
       conclusion=`Experience was not extracted for the selected profiles, so their alignment with ${selectedJob.title}'s ${minimumExperience}-year requirement cannot be determined.`
     }else{
       let experienceRequirementMet=false
       if(minimumExperience!==null){
         const meetsRequirement=leaders.filter(item=>item.experienceYears!==null&&item.experienceYears>=minimumExperience)
         if(meetsRequirement.length){leaders=meetsRequirement;experienceRequirementMet=true}
         else if(!requiredSkills.length){
           const knownExperience=leaders.filter(item=>item.experienceYears!==null)
           if(knownExperience.length){
             const highestExperience=Math.max(...knownExperience.map(item=>item.experienceYears))
             leaders=knownExperience.filter(item=>item.experienceYears===highestExperience)
           }
         }
       }
       const leaderNames=leaders.map(item=>item.record.name||item.record.fileName)
       const matchedSummary=requiredSkills.length
         ? `${leaders[0].matchedSkills.length} of ${requiredSkills.length} required skills matched`
         : experienceRequirementMet
           ? `meets the ${minimumExperience}-year experience requirement`
           : `highest extracted experience is ${leaders[0].experienceYears} years, below the ${minimumExperience}-year requirement`
       conclusion=leaders.length===1
         ? `${leaderNames[0]} shows the strongest alignment among the selected profiles for ${selectedJob.title} (${matchedSummary}).`
         : `The selected profiles are tied for strongest alignment for ${selectedJob.title} (${matchedSummary}): ${leaderNames.join(', ')}.`
       if(requiredSkills.length&&minimumExperience!==null&&!experienceRequirementMet){
         conclusion+=` None of the strongest skill matches has extracted experience meeting the ${minimumExperience}-year requirement.`
       }
       if(minimumExperience!==null&&leaders.some(item=>item.experienceYears===null)){
         conclusion+=' Some experience details were unavailable, so verify them against the original resumes.'
       }
     }
   }
 }
 const rows=[
   ['Resume',record=>record.fileName],
   ['Email',record=>record.email],
   ['Phone',record=>record.phone],
   ['Experience',record=>record.experience],
   ['Education',record=>record.education],
   ['Skills',record=>(record.skills||[]).join(', ')],
   ['Projects',record=>(record.projects||[]).join(', ')],
   ['Certifications',record=>(record.certifications||[]).join(', ')],
   ...(selectedJob&&requiredSkills.length?[['Required skills matched',record=>{
     const assessment=assessments.find(item=>item.record.key===record.key)
     return `${assessment?.matchedSkills.length||0} of ${requiredSkills.length}${assessment?.matchedSkills.length?` — ${assessment.matchedSkills.join(', ')}`:''}`
   }]]:[])
 ]
 return <div className="comparison-layout">
   <section className="card candidate-picker-card">
     <div className="section-title"><div><h3>Select uploaded candidates</h3><p>Choose up to three profiles to compare side by side.</p></div><span className="demo-label">Your uploads only</span></div>
     <div className="toolbar"><input placeholder="Search uploaded candidates" value={query} onChange={event=>setQuery(event.target.value)}/><span className="muted">{visible.length} found</span></div>
     <div className="compare-picker">{visible.map(record=><button key={record.key} className={selected.includes(record.key)?'selected':''} onClick={()=>toggle(record.key)} aria-pressed={selected.includes(record.key)}><strong>{record.name||record.fileName}</strong><span>{selected.includes(record.key)?'Selected':'Select'}</span></button>)}</div>
     <p className="selection-count">{selected.length} of 3 selected</p>
   </section>
   <section className="card comparison-results-card">
     <div className="section-title"><div><h3>Candidate comparison</h3><p>Extracted profile details in parallel columns.</p></div>{chosen.length>0&&<span className="badge">{chosen.length} selected</span>}</div>
     {jobs.length>0&&<label className="comparison-job-select">Compare against job<select value={jobId} onChange={event=>setJobId(event.target.value)}><option value="All">No job selected</option>{jobs.map(job=><option key={job.id} value={job.id}>{job.title}</option>)}</select></label>}
     {chosen.length?<div className="table-wrap comparison-side-by-side-wrap"><table className="comparison-side-by-side"><thead><tr><th>Profile field</th>{chosen.map(record=><th key={record.key}><strong>{record.name||'Name not found'}</strong><small>{record.key} · {record.fileName}</small></th>)}</tr></thead><tbody>{rows.map(([label,getValue])=><tr key={label}><th scope="row">{label}</th>{chosen.map(record=><td key={record.key}>{getValue(record)||'Not found'}</td>)}</tr>)}</tbody></table></div>:<Empty text="Select candidates above to compare their extracted details."/>}
     {conclusion&&<div className="comparison-conclusion"><strong>Comparison conclusion</strong><p>{conclusion}</p><small>This is a transparent comparison of extracted fields, not an AI decision or hiring recommendation. Verify details with the original resumes.</small></div>}
   </section>
 </div>
}

function Bias(){
 const [tests,setTests]=useState(()=>dataService.getBiasTests()),[result,setResult]=useState(null)
 const run=()=>{const test=dataService.createSimulatedBiasTest();setTests(dataService.getBiasTests());setResult(test)}
 return <><div className="grid-form"><section className="card"><div className="section-title"><h3>Controlled bias test</h3><p>Fictional names with identical fictional qualifications</p></div><button className="primary" onClick={run}><Scale size={16}/> Run simulated test</button><p className="muted">DEMO RESULTS — not evidence that a real AI model is unbiased.</p></section><section className="card"><div className="section-title"><h3>Latest test outcome</h3><span className="demo-label">Demo</span></div>{result?<div className="bias-result"><div><small>Original</small><strong>{result.originalScore}%</strong></div><div><small>Modified</small><strong>{result.modifiedScore}%</strong></div><div><small>Difference</small><strong>{result.difference}%</strong></div><div className="outcome">{result.result}</div></div>:<Empty text="Start a simulated test to view an illustrative result."/>}</section></div><section className="card"><div className="section-title"><h3>Bias test records</h3></div><div className="table-wrap"><table><thead><tr><th>ID</th><th>Original</th><th>Modified</th><th>Original score</th><th>Modified score</th><th>Difference</th><th>Result</th></tr></thead><tbody>{tests.map(t=><tr key={t.id}><td>{t.id}</td><td>{t.originalName}</td><td>{t.modifiedName}</td><td>{t.originalScore}%</td><td>{t.modifiedScore}%</td><td>{t.difference}%</td><td><span className="badge">{t.result}</span></td></tr>)}</tbody></table></div></section></>
}

function Comparison(){
 const [rows]=useState(()=>dataService.getCandidates()),[selected,setSelected]=useState([]),[query,setQuery]=useState(''),[showAll,setShowAll]=useState(false)
 const toggle=id=>setSelected(selected.includes(id)?selected.filter(x=>x!==id):selected.length<3?[...selected,id]:selected)
 const chosen=rows.filter(c=>selected.includes(c.id))
 const visible=rows.filter(candidate=>candidate.name.toLowerCase().includes(query.toLowerCase()))
 const displayed=query||showAll?visible:visible.slice(0,12)
 const jobs=dataService.getJobs()
 const rankedChosen=chosen.map(candidate=>{
  const role=jobs.find(job=>job.title===candidate.job)
  const requiredSkills=role?.requiredSkills||[]
  const candidateSkills=new Set(candidate.skills.map(skill=>skill.toLowerCase()))
  const matchedSkills=requiredSkills.filter(skill=>candidateSkills.has(skill.toLowerCase()))
  const missingSkills=requiredSkills.filter(skill=>!candidateSkills.has(skill.toLowerCase()))
  return {candidate,requiredSkills,matchedSkills,missingSkills}
 }).sort((a,b)=>b.candidate.score-a.candidate.score||b.matchedSkills.length-a.matchedSkills.length)
 const topCandidate=rankedChosen[0]
 const topCandidates=topCandidate?rankedChosen.filter(item=>item.candidate.score===topCandidate.candidate.score&&item.matchedSkills.length===topCandidate.matchedSkills.length):[]
 return <div className="comparison-layout">
   <section className="card candidate-picker-card">
     <div className="section-title"><div><h3>Select candidates</h3><p>Choose up to three fictional candidates</p></div><span className="demo-label">Illustrative</span></div>
     <div className="toolbar"><input aria-label="Search comparison candidates" placeholder="Search candidates" value={query} onChange={event=>setQuery(event.target.value)}/><span className="muted">{visible.length} found</span></div>
     <div className="compare-picker">{displayed.map(c=><button key={c.id} className={selected.includes(c.id)?'selected':''} onClick={()=>toggle(c.id)} aria-pressed={selected.includes(c.id)}><strong>{c.name}</strong><span>{c.score}%</span></button>)}</div>
     {!query&&visible.length>12&&<button className="secondary show-candidates-button" onClick={()=>setShowAll(value=>!value)}>{showAll?'Show fewer candidates':`Show all candidates (${visible.length})`}</button>}
     <p className="selection-count">{selected.length} of 3 selected</p>
   </section>
   <section className="card comparison-results-card">
     <div className="section-title"><div><h3>Candidate comparison</h3><p>Side-by-side job-related details</p></div>{chosen.length>0&&<span className="badge">{chosen.length} selected</span>}</div>
     {chosen.length?<div className="table-wrap"><table className="comparison-data-table"><thead><tr><th>Criterion</th>{chosen.map(c=><th key={c.id}>{c.name}</th>)}</tr></thead><tbody>{[['Match score',...chosen.map(c=>c.score+'%')],['Experience',...chosen.map(c=>c.experience+' years')],['Skills',...chosen.map(c=>c.skills.join(', ')||'—')],['Education',...chosen.map(c=>c.education||'Not provided')],['Review status',...chosen.map(c=>c.status)]].map((r,i)=><tr key={i}><th>{r[0]}</th>{r.slice(1).map((v,n)=><td key={n}>{v}</td>)}</tr>)}</tbody></table></div>:<Empty text="Select candidates in the selection box to compare them here."/>}
   </section>
   <section className="card recommendation-card">
     <div className="section-title"><div><h3>Selected-candidate recommendation</h3><p>Strengths and trade-offs for selected candidates only</p></div><span className="demo-label">Demo suggestion</span></div>
     {topCandidate?<><div className="recommendation-callout"><strong>{topCandidates.length===1?'Best fit among selected':`Joint top match: ${topCandidates.map(item=>item.candidate.name).join(' and ')}`}</strong><p>{topCandidates.length===1?`${topCandidate.candidate.name} leads the selected group with an illustrative ${topCandidate.candidate.score}% match score and ${topCandidate.matchedSkills.length} of ${topCandidate.requiredSkills.length} listed required skills for ${topCandidate.candidate.job}.`:`These candidates share the highest illustrative score (${topCandidate.candidate.score}%) and match ${topCandidate.matchedSkills.length} listed required skills. The demo data does not establish a unique best candidate.`}</p></div><div className="recommendation-list">{rankedChosen.map(item=>{const isTop=topCandidates.some(top=>top.candidate.id===item.candidate.id);const skillStrength=item.matchedSkills.length?`Matches ${item.matchedSkills.join(', ')}.`:`Profile lists ${item.candidate.skills.slice(0,3).join(', ')||'no skills'}; none of the listed role requirements matched.`;const reason=isTop?`Top by the displayed demo score and required-skill overlap (${item.candidate.score}%, ${item.matchedSkills.length}/${item.requiredSkills.length} skills).`:item.candidate.score===topCandidate.candidate.score?`Tied on score, but matches ${item.matchedSkills.length} required skills versus ${topCandidate.matchedSkills.length} for the top match.`:`Illustrative score is ${topCandidate.candidate.score-item.candidate.score} points below the top match; ${item.matchedSkills.length} required skills match versus ${topCandidate.matchedSkills.length}.`;return <article className="recommendation-item" key={item.candidate.id}><div className="recommendation-item-title"><strong>{item.candidate.name}</strong><span>{item.candidate.score}% · {item.candidate.job}</span></div><p><strong>Strengths:</strong> {skillStrength} {item.candidate.experience} years of experience.</p><p><strong>{isTop?'Why this candidate leads':'Why not ranked first'}:</strong> {reason}</p><p><strong>Skills to review:</strong> {item.missingSkills.length?item.missingSkills.join(', '):'No listed required-skill gaps in this demo profile.'}</p></article>})}</div><p className="recommendation-disclaimer">Illustrative demo suggestion based only on the selected candidates’ sample scores and listed skills. It is not generated by an AI model and is not a hiring decision.</p></>:<Empty text="Select candidates above to see a demo recommendation and profile strengths for those candidates only."/>}
   </section>
 </div>
}

function Reports(){
 const report=dataService.getReports()
 const downloadCsv=()=>{const rows=['Candidate ID,Candidate Name,Job,Match Score,Experience,Status',''];for(const c of dataService.getCandidates())rows.push([c.id,c.name,c.job,c.score,c.experience,c.status].map(v=>`"${String(v).replaceAll('"','""')}"`).join(','));const blob=new Blob(['DEMO DATA - StaffSwift fictional report\n'+rows.join('\n')],{type:'text/csv'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='staffswift-demo-report.csv';a.click();URL.revokeObjectURL(url)}
 const downloadPdf=()=>{const candidates=dataService.getCandidates();const pdf=new jsPDF();pdf.setFontSize(18);pdf.text('StaffSwift Demo Report',14,18);pdf.setFontSize(10);pdf.text('DEMO DATA - fictional recruitment records',14,26);pdf.text(`Jobs: ${report.jobCount}; Candidates: ${report.candidateCount}; Average match: ${report.dashboardStats.averageMatchScore}%`,14,34);let y=44;candidates.forEach((c,i)=>{if(y>278){pdf.addPage();y=18}pdf.text(`${i+1}. ${c.id} - ${c.name} - ${c.job} - ${c.score}%`,14,y);y+=7});pdf.save('staffswift-demo-report.pdf')}
 return <div className="grid-2"><section className="card"><div className="section-title"><h3>Demo reports</h3><p>Generated from current fictional state</p><span className="demo-label">DEMO DATA</span></div><div className="report-actions"><button className="primary" onClick={downloadCsv}><Download size={16}/> Download CSV</button><button className="secondary" onClick={downloadPdf}><FileText size={16}/> Download PDF</button></div></section><section className="card"><div className="section-title"><h3>Recruitment overview</h3></div><div className="overview-grid"><div><small>Resumes</small><strong>{report.dashboardStats.resumesUploaded}</strong></div><div><small>Analysed</small><strong>{report.dashboardStats.successfullyAnalysed}</strong></div><div><small>Failed</small><strong>{report.dashboardStats.failedToProcess}</strong></div><div><small>Jobs</small><strong>{report.jobCount}</strong></div></div><p className="muted">Includes candidate ranking, skills, match distribution, and the fictional failed resume records.</p></section></div>
}
function UploadedReports({records,failedRecords,totalFiles}){
 const csvValue=value=>`"${String(value??'').replaceAll('"','""')}"`
 const downloadCsv=()=>{
   const headers=['Resume','Candidate','Email','Phone','Experience','Education','Skills','Projects','Certifications','Processing status']
   const rows=[
     headers,
     ...records.map(record=>[record.fileName,record.name,record.email,record.phone,record.experience,record.education,(record.skills||[]).join('; '),(record.projects||[]).join('; '),(record.certifications||[]).join('; '),'Analysis complete']),
     ...failedRecords.map(record=>[record.fileName,'','','','','','','','',record.error||'Could not analyze'])
   ]
   const blob=new Blob([`Uploaded data only - StaffSwift resume report\r\n${rows.map(row=>row.map(csvValue).join(',')).join('\r\n')}`],{type:'text/csv;charset=utf-8'})
   const url=URL.createObjectURL(blob)
   const link=document.createElement('a')
   link.href=url
   link.download='staffswift-uploaded-resume-report.csv'
   document.body.appendChild(link)
   link.click()
   link.remove()
   setTimeout(()=>URL.revokeObjectURL(url),0)
 }
 const downloadPdf=()=>{
   const pdf=new jsPDF()
   pdf.setFontSize(18)
   pdf.text('StaffSwift Uploaded Resume Report',14,18)
   pdf.setFontSize(10)
   pdf.text('Uploaded data only - locally extracted fields; not an AI evaluation.',14,26)
   pdf.text(`Resumes: ${totalFiles}   Analyzed: ${records.length}   Failed: ${failedRecords.length}`,14,34)
   let y=44
   const rows=[
     ...records.map(record=>`${record.fileName}: ${record.name||'Name not found'} | ${record.experience||'Experience not found'} | ${(record.skills||[]).join(', ')||'No skills found'}`),
     ...failedRecords.map(record=>`${record.fileName}: Could not analyze`)
   ]
   for(const row of rows){
     const lines=pdf.splitTextToSize(row,180)
     if(y+lines.length*6>282){pdf.addPage();y=18}
     pdf.text(lines,14,y)
     y+=lines.length*6+3
   }
   pdf.save('staffswift-uploaded-resume-report.pdf')
 }
 return <><div className="grid-2"><section className="card"><div className="section-title"><div><h3>Uploaded resume report</h3><p>Exports use only this upload session.</p></div><span className="demo-label">Your data only</span></div><div className="report-actions"><button className="primary" onClick={downloadCsv}><Download size={16}/> Download CSV</button><button className="secondary" onClick={downloadPdf}><FileText size={16}/> Download PDF</button></div></section><section className="card"><div className="section-title"><h3>Processing overview</h3></div><div className="overview-grid"><div><small>Uploaded</small><strong>{totalFiles}</strong></div><div><small>Analyzed</small><strong>{records.length}</strong></div><div><small>Failed</small><strong>{failedRecords.length}</strong></div><div><small>Skills found</small><strong>{new Set(records.flatMap(record=>record.skills||[])).size}</strong></div></div><p className="muted">No demo candidates, scores, or AI-generated recommendations are included.</p></section></div><section className="card"><div className="section-title"><h3>Report details</h3></div><div className="table-wrap"><table><thead><tr><th>Resume</th><th>Candidate</th><th>Experience</th><th>Skills found</th><th>Status</th></tr></thead><tbody>{records.map(record=><tr key={record.key}><td>{record.fileName}</td><td>{record.name||'Name not found'}</td><td>{record.experience||'Not found'}</td><td>{record.skills?.join(', ')||'—'}</td><td>Analysis complete</td></tr>)}{failedRecords.map(record=><tr key={record.key}><td>{record.fileName}</td><td>—</td><td>—</td><td>—</td><td>{record.error||'Could not analyze'}</td></tr>)}</tbody></table></div></section></>
}
function ThemeToggle({theme,onChange}) {
  const Icon=theme==='dark'?Moon:Sun
  const nextTheme=theme==='dark'?'light':'dark'
  return <button className="icon-button theme-toggle" type="button" onClick={()=>onChange(nextTheme)} aria-label={`Switch to ${nextTheme} mode`} title={`Switch to ${nextTheme} mode`}><Icon size={17}/></button>
}

function SettingsPage({theme,onThemeChange,onChangeWorkspace}){return <section className="card"><div className="section-title"><h3>Workspace settings</h3></div><div className="theme-setting"><div><strong>Appearance</strong><p className="muted">Choose the theme used across StaffSwift.</p></div><div className="theme-options" role="group" aria-label="Color theme"><button type="button" className={`secondary theme-option${theme==='light'?' active':''}`} aria-pressed={theme==='light'} onClick={()=>onThemeChange('light')}><Sun size={16}/> Light Mode</button><button type="button" className={`secondary theme-option${theme==='dark'?' active':''}`} aria-pressed={theme==='dark'} onClick={()=>onThemeChange('dark')}><Moon size={16}/> Dark Mode</button></div></div><p className="muted">StaffSwift currently opens without an account. You can choose a workspace again at any time.</p><button className="secondary" onClick={onChangeWorkspace}>Choose workspace</button></section>}
function UploadedShortlistedCandidates({records=[],shortlist=[],onShortlistChange}) {
 const [query,setQuery]=useState('')
 const [sort,setSort]=useState('recent')
 const [selectedIds,setSelectedIds]=useState([])
 const rows=shortlist.map(item=>{const record=records.find(r=>r.key===item.key);return record?{...record,shortlistDate:item.date,shortlistedBy:'This session'}:null}).filter(Boolean)
 const visible=rows.filter(record=>`${record.name||''} ${record.key||''} ${record.fileName||''}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='name'?(a.name||a.fileName||'').localeCompare(b.name||b.fileName||''):(b.shortlistDate||'').localeCompare(a.shortlistDate||''))
 const toggle=key=>setSelectedIds(current=>current.includes(key)?current.filter(item=>item!==key):[...current,key])
 const toggleAll=()=>setSelectedIds(current=>visible.every(record=>current.includes(record.key))?current.filter(key=>!visible.some(r=>r.key===key)):[...new Set([...current,...visible.map(record=>record.key)])])
 const exportRowsFor=(list,format,name)=>downloadSpreadsheet(list.map(record=>({...record,id:record.key,job:'Upload session'})),name,format,'',false)
 return <section className="card"><div className="section-title"><div><h3>Shortlisted Candidates</h3><p>Shortlist candidates from Candidate Ranking; this list is kept for the current upload session.</p></div><span className="demo-label">Your uploads only</span></div>
 <div className="toolbar"><input placeholder="Search name or resume" value={query} onChange={e=>setQuery(e.target.value)}/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Recently shortlisted</option><option value="name">Name A-Z</option></select><button className="secondary" disabled={!rows.length} onClick={()=>exportRowsFor(rows,'xlsx','staffswift_uploaded_shortlist')}><Download size={15}/> Export all XLSX</button><button className="secondary" disabled={!rows.length} onClick={()=>exportRowsFor(rows,'csv','staffswift_uploaded_shortlist')}>Export all CSV</button></div>
 {selectedIds.length>0&&<div className="bulk-toolbar"><strong>{selectedIds.length} selected</strong><button className="secondary" onClick={()=>{onShortlistChange(shortlist.filter(item=>!selectedIds.includes(item.key)));setSelectedIds([])}}>Remove from shortlist</button><button className="secondary" onClick={()=>exportRowsFor(rows.filter(r=>selectedIds.includes(r.key)),'xlsx','staffswift_uploaded_selected')}>Export selected XLSX</button><button className="text-button" onClick={()=>setSelectedIds([])}>Clear Selection</button></div>}
 <div className="table-wrap"><table><thead><tr><th><input type="checkbox" aria-label="Select all" checked={visible.length>0&&visible.every(record=>selectedIds.includes(record.key))} onChange={toggleAll}/></th><th>Name</th><th>Resume</th><th>Experience</th><th>Skills</th><th>Selection date</th></tr></thead><tbody>{visible.map(record=><tr key={record.key} className={selectedIds.includes(record.key)?'selected-row':''}><td><input type="checkbox" aria-label={`Select ${record.name||record.fileName}`} checked={selectedIds.includes(record.key)} onChange={()=>toggle(record.key)}/></td><td><strong>{record.name||'Name not found'}</strong></td><td>{record.fileName}</td><td>{record.experience||'Not found'}</td><td>{(record.skills||[]).join(', ')||'—'}</td><td>{record.shortlistDate?new Date(record.shortlistDate).toLocaleDateString():''}</td></tr>)}</tbody></table>{!visible.length&&<Empty text={rows.length?'No shortlisted candidates match this search.':'Nothing shortlisted yet. Select candidates in Candidate Ranking and choose Add to Shortlist.'}/>}</div>
 </section>
}

function UploadedCandidateLists({records=[],lists=[],onListsChange}) {
 const [openId,setOpenId]=useState('')
 const [modal,setModal]=useState(null)
 const [name,setName]=useState('')
 const [description,setDescription]=useState('')
 const [confirmDelete,setConfirmDelete]=useState(false)
 const [toast,setToast]=useState('')
 const openList=lists.find(list=>list.id===openId)
 const members=openList?records.filter(record=>openList.candidateKeys.includes(record.key)):[]
 const notify=text=>{setToast(text);window.setTimeout(()=>setToast(''),2500)}
 const startCreate=()=>{setName('');setDescription('');setModal('create')}
 const startEdit=()=>{setName(openList.name);setDescription(openList.description||'');setModal('edit')}
 const save=()=>{
  const clean=name.trim()
  if(!clean)return
  if(lists.some(list=>list.id!==(modal==='edit'?openId:'')&&list.name.toLowerCase()===clean.toLowerCase())){notify('A list with this name already exists');return}
  if(modal==='create')onListsChange([{id:`UL-${Date.now()}`,name:clean,description:description.trim(),candidateKeys:[]},...lists])
  else onListsChange(lists.map(list=>list.id===openId?{...list,name:clean,description:description.trim()}:list))
  notify(modal==='create'?'Candidate list created':'Candidate list updated');setModal(null)
 }
 const removeCandidate=key=>onListsChange(lists.map(list=>list.id===openId?{...list,candidateKeys:list.candidateKeys.filter(item=>item!==key)}:list))
 const exportOpenList=format=>downloadSpreadsheet(members.map(record=>({...record,id:record.key,job:'Upload session'})),`staffswift_${openList.name.replaceAll(' ','_')}`,format,openList.name,false)
 return <section className="card"><div className="section-title"><div><h3>My Candidate Lists</h3><p>Create lists, then add candidates from Candidate Ranking.</p></div><button className="primary" onClick={startCreate}>Create new list</button></div>
 {toast&&<div className="toast" role="status">{toast}</div>}
 {!openList&&<><div className="candidate-list-grid">{lists.map(list=><article className="candidate-list-card" key={list.id}><div><strong>{list.name}</strong><small>{records.filter(r=>list.candidateKeys.includes(r.key)).length} candidates</small></div>{list.description&&<p>{list.description}</p>}<button className="secondary" onClick={()=>setOpenId(list.id)}>Open list</button></article>)}</div>{!lists.length&&<Empty text="No custom lists yet. Create one to start organising candidates."/>}</>}
 {openList&&<><div className="list-detail-header"><button className="text-button" onClick={()=>setOpenId('')}>← All lists</button><div><h3>{openList.name}</h3>{openList.description&&<p>{openList.description}</p>}</div><div className="actions"><button className="secondary" disabled={!members.length} onClick={()=>exportOpenList('xlsx')}>Export XLSX</button><button className="secondary" disabled={!members.length} onClick={()=>exportOpenList('csv')}>Export CSV</button><button className="secondary" onClick={startEdit}>Edit</button><button className="danger" onClick={()=>setConfirmDelete(true)}><Trash2 size={15}/> Delete</button></div></div><div className="table-wrap"><table><thead><tr><th>Candidate</th><th>Resume</th><th>Experience</th><th>Skills</th><th></th></tr></thead><tbody>{members.map(record=><tr key={record.key}><td><strong>{record.name||record.fileName}</strong></td><td>{record.fileName}</td><td>{record.experience||'Not found'}</td><td>{(record.skills||[]).join(', ')||'—'}</td><td><button className="text-button" onClick={()=>removeCandidate(record.key)}>Remove</button></td></tr>)}</tbody></table>{!members.length&&<Empty text="This list is empty. Add candidates from Candidate Ranking."/>}</div></>}
 {modal&&<div className="modal-backdrop" onMouseDown={()=>setModal(null)}><div className="modal card" onMouseDown={e=>e.stopPropagation()}><div className="section-title"><h3>{modal==='create'?'Create candidate list':'Edit candidate list'}</h3></div><label>List name<input value={name} onChange={e=>setName(e.target.value)} maxLength={180}/></label><label>Description (optional)<input value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="actions"><button className="secondary" onClick={()=>setModal(null)}>Cancel</button><button className="primary" disabled={!name.trim()} onClick={save}>{modal==='create'?'Create list':'Save changes'}</button></div></div></div>}
 {confirmDelete&&<ConfirmDialog title="Delete candidate list?" message={`Delete "${openList.name}"? Candidate profiles will not be deleted.`} confirmLabel="Delete list" onCancel={()=>setConfirmDelete(false)} onConfirm={()=>{onListsChange(lists.filter(list=>list.id!==openId));setOpenId('');setConfirmDelete(false);notify('Candidate list deleted')}}/>}
 </section>
}

function ShortlistedCandidates(){
 const [rows,setRows]=useState(()=>dataService.getShortlist())
 const [query,setQuery]=useState(''),[job,setJob]=useState('All'),[experience,setExperience]=useState('All'),[sort,setSort]=useState('recent'),[selectedIds,setSelectedIds]=useState([]),[confirmRemove,setConfirmRemove]=useState(false),[profile,setProfile]=useState(null),[toast,setToast]=useState('')
 const jobs=[...new Set(rows.map(c=>c.job).filter(Boolean))]
 const visible=rows.filter(c=>(`${c.name||''} ${c.id||''}`.toLowerCase().includes(query.toLowerCase()))&&(job==='All'||c.job===job)&&(
   experience==='All'||(experience==='Under2'&&c.experience<2)||(experience==='2to5'&&c.experience>=2&&c.experience<6)||(experience==='6plus'&&c.experience>=6)
 )).sort((a,b)=>{
   if(sort==='score')return (b.score||0)-(a.score||0)
   if(sort==='experience')return (b.experience||0)-(a.experience||0)
   return new Date(b.shortlistDate||0)-new Date(a.shortlistDate||0)
 })
 const toggle=id=>setSelectedIds(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id])
 const toggleAll=()=>setSelectedIds(current=>visible.every(c=>current.includes(c.id))?current.filter(id=>!visible.some(c=>c.id===id)):[...new Set([...current,...visible.map(c=>c.id)])])
 const notify=text=>{setToast(text);window.setTimeout(()=>setToast(''),2500)}
 const remove=ids=>{dataService.removeFromShortlist(ids);setRows(dataService.getShortlist());setSelectedIds([]);setConfirmRemove(false);notify('Candidates removed from shortlist')}
 return <section className="card"><div className="section-title"><div><h3>Shortlisted Candidates</h3><p>Fictional candidates retained in the demo shortlist.</p></div><span className="demo-label">Demo shortlist</span></div>{toast&&<div className="toast" role="status">{toast}</div>}
 <div className="toolbar"><input placeholder="Search name or candidate ID" value={query} onChange={e=>setQuery(e.target.value)}/><select value={job} onChange={e=>setJob(e.target.value)}><option>All</option>{jobs.map(item=><option key={item}>{item}</option>)}</select><select value={experience} onChange={e=>setExperience(e.target.value)}><option value="All">All experience</option><option value="Under2">Under 2 years</option><option value="2to5">2-5 years</option><option value="6plus">6+ years</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Recently shortlisted</option><option value="score">Highest match score</option><option value="experience">Highest experience</option></select><button className="secondary" onClick={()=>downloadSpreadsheet(rows,'staffswift_shortlisted_candidates','xlsx')} disabled={!rows.length}><Download size={15}/> Export all XLSX</button><button className="secondary" onClick={()=>downloadSpreadsheet(rows,'staffswift_shortlisted_candidates','csv')} disabled={!rows.length}>Export all CSV</button></div>
 {selectedIds.length>0&&<div className="bulk-toolbar"><strong>{selectedIds.length} selected</strong><button className="secondary" onClick={()=>setConfirmRemove(true)}><Trash2 size={15}/> Remove from Shortlist</button><button className="secondary" onClick={()=>downloadSpreadsheet(rows.filter(c=>selectedIds.includes(c.id)),`staffswift_selected_shortlisted_${Date.now()}`,'xlsx')}>Export selected XLSX</button><button className="secondary" onClick={()=>downloadSpreadsheet(rows.filter(c=>selectedIds.includes(c.id)),`staffswift_selected_shortlisted_${Date.now()}`,'csv')}>Export selected CSV</button><button className="text-button" onClick={()=>setSelectedIds([])}>Clear Selection</button></div>}
 <div className="table-wrap"><table><thead><tr><th><input type="checkbox" aria-label="Select all shortlisted candidates" checked={visible.length>0&&visible.every(c=>selectedIds.includes(c.id))} onChange={toggleAll}/></th><th>Candidate ID</th><th>Name</th><th>Job title</th><th>Experience</th><th>Skills</th><th>Match score</th><th>Status</th><th>Selection date</th><th>Shortlisted by</th><th></th></tr></thead><tbody>{visible.map(c=><tr key={c.id} className={selectedIds.includes(c.id)?'selected-row':''}><td><input type="checkbox" aria-label={`Select ${c.name}`} checked={selectedIds.includes(c.id)} onChange={()=>toggle(c.id)}/></td><td>{c.id}</td><td><strong>{c.name}</strong></td><td>{c.job}</td><td>{c.experience} yrs</td><td>{(c.skills||[]).slice(0,3).join(', ')}</td><td><b className="score">{c.score}%</b></td><td><span className="badge">{c.status||'New'}</span></td><td>{c.shortlistDate?new Date(c.shortlistDate).toLocaleDateString():''}</td><td>{c.shortlistedBy||'—'}</td><td><button className="text-button" onClick={()=>setProfile(c)}>Open</button></td></tr>)}</tbody></table>{!visible.length&&<Empty text="No shortlisted candidates match these filters."/>}</div>
 {confirmRemove&&<ConfirmDialog title="Remove shortlisted candidates?" message={`Remove ${selectedIds.length} selected candidate${selectedIds.length===1?'':'s'} from the shortlist? Candidate profiles will be preserved.`} confirmLabel="Remove" onCancel={()=>setConfirmRemove(false)} onConfirm={()=>remove(selectedIds)}/>}
 {profile&&<CandidateDetail candidate={profile} close={()=>setProfile(null)}/>}
 </section>
}

function CandidateLists(){
 const [lists,setLists]=useState(()=>dataService.getLists())
 const [openListId,setOpenListId]=useState('')
 const [modal,setModal]=useState(null)
 const [draftName,setDraftName]=useState('')
 const [draftDescription,setDraftDescription]=useState('')
 const [query,setQuery]=useState('')
 const [sort,setSort]=useState('name')
 const [selectedIds,setSelectedIds]=useState([])
 const [confirmDelete,setConfirmDelete]=useState(false)
 const [toast,setToast]=useState('')
 const openList=lists.find(list=>list.id===openListId)
 const notify=text=>{setToast(text);window.setTimeout(()=>setToast(''),2500)}
 const refresh=()=>setLists(dataService.getLists())
 const startCreate=()=>{setDraftName('');setDraftDescription('');setModal('create')}
 const startEdit=list=>{setDraftName(list.name);setDraftDescription(list.description||'');setModal('edit')}
 const save=()=>{try{if(modal==='create')dataService.createList(draftName,draftDescription);else dataService.updateList(openListId,{name:draftName,description:draftDescription});setModal(null);refresh();notify(modal==='create'?'Candidate list created':'Candidate list updated')}catch(error){notify(error.message)}}
 const removeList=()=>{try{dataService.deleteList(openListId);setOpenListId('');setConfirmDelete(false);refresh();notify('Candidate list deleted')}catch(error){notify(error.message)}}
 const visible=(openList?.candidates||[]).filter(c=>`${c.name||''} ${c.id||''}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='score'?(b.score||0)-(a.score||0):sort==='experience'?(b.experience||0)-(a.experience||0):(a.name||'').localeCompare(b.name||''))
 const toggle=id=>setSelectedIds(current=>current.includes(id)?current.filter(item=>item!==id):[...current,id])
 const toggleAll=()=>setSelectedIds(current=>visible.every(c=>current.includes(c.id))?current.filter(id=>!visible.some(c=>c.id===id)):[...new Set([...current,...visible.map(c=>c.id)])])
 const removeSelected=()=>{dataService.removeCandidatesFromList(openListId,selectedIds);setSelectedIds([]);refresh();notify('Candidates removed from list')}
 return <section className="card"><div className="section-title"><div><h3>My Candidate Lists</h3><p>Create focused lists and maintain candidate memberships without duplicating profiles.</p></div><button className="primary" onClick={startCreate}>Create new list</button></div>{toast&&<div className="toast" role="status">{toast}</div>}
 {!openList&&<><div className="candidate-list-grid">{lists.map(list=><article className="candidate-list-card" key={list.id}><div><strong>{list.name}</strong><small>{list.candidateIds?.length||list.candidates?.length||0} candidates</small></div>{list.description&&<p>{list.description}</p>}<div className="actions"><button className="secondary" onClick={()=>{setOpenListId(list.id);setSelectedIds([])}}>Open list</button><button className="text-button" onClick={()=>startEdit(list)}>Rename / Edit</button></div></article>)}</div>{!lists.length&&<Empty text="Create a custom candidate list to organize shortlisted or reviewed candidates."/>}</>}
 {openList&&<><div className="list-detail-header"><button className="text-button" onClick={()=>setOpenListId('')}>← All lists</button><div><h3>{openList.name}</h3>{openList.description&&<p>{openList.description}</p>}</div><div className="actions"><button className="secondary" onClick={()=>downloadSpreadsheet(openList.candidates,`staffswift_${openList.name.replaceAll(' ','_')}`,'xlsx',openList.name)} disabled={!openList.candidates.length}>Export list XLSX</button><button className="secondary" onClick={()=>downloadSpreadsheet(openList.candidates,`staffswift_${openList.name.replaceAll(' ','_')}`,'csv',openList.name)} disabled={!openList.candidates.length}>Export CSV</button><button className="secondary" onClick={()=>startEdit(openList)}>Edit</button><button className="danger" onClick={()=>setConfirmDelete(true)}><Trash2 size={15}/> Delete</button></div></div>
 <div className="toolbar"><input placeholder="Search name or candidate ID" value={query} onChange={e=>setQuery(e.target.value)}/><select value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name A-Z</option><option value="score">Highest match score</option><option value="experience">Highest experience</option></select></div>
 {selectedIds.length>0&&<div className="bulk-toolbar"><strong>{selectedIds.length} selected</strong><button className="secondary" onClick={removeSelected}>Remove from list</button><button className="secondary" onClick={()=>downloadSpreadsheet(openList.candidates.filter(c=>selectedIds.includes(c.id)),`staffswift_${openList.name.replaceAll(' ','_')}_selected`,'xlsx',openList.name)}>Export selected XLSX</button><button className="secondary" onClick={()=>downloadSpreadsheet(openList.candidates.filter(c=>selectedIds.includes(c.id)),`staffswift_${openList.name.replaceAll(' ','_')}_selected`,'csv',openList.name)}>Export selected CSV</button><button className="text-button" onClick={()=>setSelectedIds([])}>Clear Selection</button></div>}
 <div className="table-wrap"><table><thead><tr><th><input type="checkbox" checked={visible.length>0&&visible.every(c=>selectedIds.includes(c.id))} onChange={toggleAll}/></th><th>Candidate ID</th><th>Name</th><th>Job</th><th>Experience</th><th>Skills</th><th>Match score</th><th>Status</th></tr></thead><tbody>{visible.map(c=><tr key={c.id} className={selectedIds.includes(c.id)?'selected-row':''}><td><input type="checkbox" checked={selectedIds.includes(c.id)} onChange={()=>toggle(c.id)}/></td><td>{c.id}</td><td><strong>{c.name}</strong></td><td>{c.job}</td><td>{c.experience} yrs</td><td>{(c.skills||[]).slice(0,3).join(', ')}</td><td><b className="score">{c.score}%</b></td><td><span className="badge">{c.status||'New'}</span></td></tr>)}</tbody></table>{!visible.length&&<Empty text="This list is empty or no candidates match your search."/>}</div></>}
 {modal&&<div className="modal-backdrop" onMouseDown={()=>setModal(null)}><div className="modal card" onMouseDown={e=>e.stopPropagation()}><div className="section-title"><div><h3>{modal==='create'?'Create candidate list':'Edit candidate list'}</h3></div><button className="icon-button" onClick={()=>setModal(null)}><X size={16}/></button></div><label>List name<input value={draftName} maxLength={180} onChange={e=>setDraftName(e.target.value)} /></label><label>Description (optional)<input value={draftDescription} onChange={e=>setDraftDescription(e.target.value)} /></label><div className="actions"><button className="secondary" onClick={()=>setModal(null)}>Cancel</button><button className="primary" disabled={!draftName.trim()} onClick={save}>{modal==='create'?'Create list':'Save changes'}</button></div></div></div>}
 {confirmDelete&&<ConfirmDialog title="Delete candidate list?" message={`Delete "${openList.name}"? Candidate profiles will not be deleted.`} confirmLabel="Delete list" onCancel={()=>setConfirmDelete(false)} onConfirm={removeList}/>}
 </section>
}

function ConfirmDialog({title,message,confirmLabel='Confirm',onCancel,onConfirm}) {
 return <div className="modal-backdrop" onMouseDown={onCancel}><div className="modal card confirm-dialog" onMouseDown={e=>e.stopPropagation()}><h3>{title}</h3><p className="muted">{message}</p><div className="actions"><button className="secondary" onClick={onCancel}>Cancel</button><button className="danger" onClick={onConfirm}>{confirmLabel}</button></div></div></div>
}

function CandidateDetail({candidate,close}) {
 const [detail,setDetail]=useState(()=>dataService.getCandidateById(candidate.id)||candidate)
 const updateStatus=status=>setDetail(current=>dataService.updateCandidateStatus(current.id,status))
 return <div className="modal-backdrop" onMouseDown={close}><div className="modal card" onMouseDown={e=>e.stopPropagation()}><div className="section-title"><div><h3>{detail.name}</h3><p>{detail.id} · {detail.job}</p></div><button className="secondary" onClick={close}>Close</button></div><div className="overview-grid"><div><small>Match score</small><strong>{detail.score}%</strong></div><div><small>Experience</small><strong>{detail.experience} yrs</strong></div><div><small>Education</small><strong>{detail.education}</strong></div><div><small>Status</small><select aria-label="Candidate status" value={detail.status||'New'} onChange={e=>updateStatus(e.target.value)}><option>New</option><option>Under Review</option><option>Shortlisted</option><option>Shortlisted for Review</option><option>Interview Scheduled</option><option>Selected</option><option>Rejected</option><option>On Hold</option><option>Pending Review</option></select></div></div><p className="muted">{detail.summary||`Fictional candidate profile for ${detail.name}.`}</p><h4>Skills</h4><div className="tag-row">{detail.skills.map(skill=><span key={skill}>{skill}</span>)}</div><h4>Projects and certifications</h4><p className="muted">{(detail.projects||[]).join(', ')||'No projects listed'} · {(detail.certifications||[]).join(', ')||'No certifications listed'}</p>{detail.statusHistory?.length>0&&<><h4>Status history</h4>{detail.statusHistory.map(item=><p className="muted" key={item.id}>{item.fromStatus||'New'} → {item.toStatus} · {item.recruiter} · {new Date(item.changedAt).toLocaleString()}</p>)}</>}</div></div>
}
function Prompts({uploaded=false}){
 const [rows,setRows]=useState(()=>dataService.getPromptLibrary()),[selected,setSelected]=useState(null),[draft,setDraft]=useState('')
 const open=p=>{setSelected(p);setDraft(p.description)}
 const save=()=>{const updated=dataService.updatePrompt(selected.id,{description:draft});setRows(dataService.getPromptLibrary());setSelected(updated)}
 const duplicate=p=>{dataService.duplicatePrompt(p.id);setRows(dataService.getPromptLibrary())}
 return <section className="card"><div className="section-title"><h3>Prompt Library</h3><span className="demo-label">{uploaded?'Built-in templates':'Fictional prompts'}</span></div>{uploaded&&<p className="muted">These editable app templates are not candidate records and do not send uploaded resumes to an AI service.</p>}<div className="table-wrap"><table><thead><tr><th>ID</th><th>Name</th><th>Category</th><th>Version</th><th>Last updated</th><th>Actions</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td>{p.id}</td><td><strong>{p.name}</strong></td><td>{p.category}</td><td><span className="badge">{p.version}</span></td><td>{p.lastUpdated}</td><td><button className="text-button" onClick={()=>open(p)}>View</button><button className="text-button" onClick={()=>duplicate(p)}>Duplicate</button></td></tr>)}</tbody></table></div>{selected&&<div className="prompt-editor"><div className="section-title"><h3>{selected.name}</h3><button className="secondary" onClick={()=>setSelected(null)}>Close</button></div><label>Description<textarea value={draft} onChange={e=>setDraft(e.target.value)}/></label><div className="history"><strong>Version history</strong>{selected.history.map(h=><small key={h}>{h}</small>)}</div><button className="primary" onClick={save}>Save changes</button></div>}</section>
}
function Empty({text}){return <div className="empty"><p>{text}</p></div>}

export default App
