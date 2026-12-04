import { DEMO_MODE } from '../config/appConfig'
import { enhancedJobs, allCandidates, allRecords, candidateDetail, weeklyActivity, activities, biasTests, promptLibrary, reportOverview } from '../data/mockData'

let jobs = enhancedJobs.map(item => ({ ...item }))
let candidates = allCandidates.map(item => ({ ...item, skills: [...item.skills], breakdown: [...item.breakdown] }))
const promptDescriptions = {
  'Candidate Matching': 'Compare fictional candidate qualifications against job requirements using a transparent, explainable scoring framework.',
  'Bias Testing': 'Create controlled fictional name variations and compare repeated matching outcomes.',
  'Job Description Generator': 'Create an inclusive fictional job-description draft from recruiter-entered requirements.',
  'Resume Skill Extractor': 'Extract illustrative skills and experience fields from fictional resume text.',
  'PROMPT-005': 'Summarise a fictional candidate profile without making a hiring recommendation.',
  'PROMPT-006': 'Compare multiple fictional candidates across job-related criteria.'
}
let prompts = [
  ...promptLibrary.map(item => ({ ...item, description: promptDescriptions[item.name] || 'Fictional reusable prompt for the StaffSwift demo workflow.', lastUpdated: '2026-12-02', history: ['v1.0 - Initial draft', `${item.version} - Current demo version`] })),
  { id: 'PROMPT-005', name: 'Candidate Summary Generator', category: 'Candidate Analysis', version: 'v1.0', description: promptDescriptions['PROMPT-005'], lastUpdated: '2026-12-02', history: ['v1.0 - Initial draft'] },
  { id: 'PROMPT-006', name: 'Candidate Comparison', category: 'Candidate Analysis', version: 'v1.0', description: promptDescriptions['PROMPT-006'], lastUpdated: '2026-12-02', history: ['v1.0 - Initial draft'] }
]
let biasRecords = biasTests.map(item => ({ ...item }))
let shortlist = []
let candidateLists = []

const nextId = (prefix, items) => `${prefix}-${String(items.reduce((max, item) => Math.max(max, Number(String(item.id).split('-').pop()) || 0), 0) + 1).padStart(3, '0')}`
const avg = values => values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10 : 0
const countBy = (items, keyFn) => items.reduce((map, item) => { const key = keyFn(item); map[key] = (map[key] || 0) + 1; return map }, {})
const STATUS_ORDER = ['New', 'Pending Review', 'Under Review', 'Shortlisted for Review', 'Shortlisted', 'Interview Scheduled', 'Selected', 'On Hold', 'Rejected']
const scoreBand = score => score >= 90 ? '90-100%' : score >= 80 ? '80-89%' : score >= 70 ? '70-79%' : 'Below 70%'
const cloneCandidate = item => ({ ...item, skills: [...(item.skills || [])], breakdown: [...(item.breakdown || [])], projects: [...(item.projects || [])], certifications: [...(item.certifications || [])] })

export const dataService = {
  getDashboardStats: () => {
    const failed = allRecords.length - candidates.length
    return {
      resumesUploaded: allRecords.length,
      successfullyAnalysed: candidates.length,
      failedToProcess: failed,
      activeJobs: jobs.filter(job => job.status === 'Active').length,
      averageMatchScore: avg(candidates.map(c => c.score)),
      awaitingReview: candidates.filter(c => ['Pending Review', 'Under Review', 'New'].includes(c.status || 'New')).length,
      strongMatches: candidates.filter(c => c.score >= 90).length,
      biasTestsCompleted: biasRecords.length
    }
  },
  getWeeklyActivity: () => weeklyActivity.map(item => ({ ...item })),
  getMatchDistribution: (jobTitle = 'All') => {
    const pool = candidates.filter(c => jobTitle === 'All' || c.job === jobTitle)
    const counts = countBy(pool, c => scoreBand(c.score))
    return ['90-100%', '80-89%', '70-79%', 'Below 70%'].map(range => ({ range, count: counts[range] || 0 }))
  },
  getDashboardAnalytics: (jobTitle = 'All') => {
    const pool = candidates.filter(c => jobTitle === 'All' || c.job === jobTitle)
    const shortlistedIds = new Set(shortlist.map(row => row.candidateId))
    const statusCounts = countBy(pool, c => c.status || 'New')
    const skillCounts = Object.entries(countBy(pool.flatMap(c => c.skills || []), skill => skill)).sort((a, b) => b[1] - a[1])
    const byJob = Object.entries(countBy(pool, c => c.job)).map(([job, count]) => {
      const members = pool.filter(c => c.job === job)
      return { job, shortJob: job.replace('Customer ', 'Cust. ').replace('Technical ', 'Tech. ').replace(' Relationship Manager', ' Rel. Mgr').replace(' Executive', ' Exec.').replace(' Associate', ' Assoc.'), count, avgScore: avg(members.map(c => c.score)), shortlisted: members.filter(c => shortlistedIds.has(c.id)).length }
    })
    const education = Object.entries(countBy(pool, c => c.education || 'Not listed')).map(([name, value]) => ({ name, value }))
    const experienceBands = [['<1 yr', c => c.experience < 1], ['1-2 yrs', c => c.experience >= 1 && c.experience < 2], ['2-3 yrs', c => c.experience >= 2 && c.experience < 3], ['3+ yrs', c => c.experience >= 3]]
      .map(([band, test]) => ({ band, count: pool.filter(test).length }))
    const components = ['Skills', 'Experience', 'Projects', 'Education', 'Certs']
    const breakdownMax = [35, 25, 20, 10, 10]
    const radar = components.map((subject, index) => ({ subject, value: pool.length ? Math.round(avg(pool.map(c => ((c.breakdown || [])[index] || 0) / breakdownMax[index] * 100))) : 0 }))
    const funnel = [
      { stage: 'Uploaded', value: jobTitle === 'All' ? allRecords.length : pool.length },
      { stage: 'Analysed', value: pool.length },
      { stage: 'Strong match (80+)', value: pool.filter(c => c.score >= 80).length },
      { stage: 'Shortlisted', value: pool.filter(c => shortlistedIds.has(c.id)).length },
      { stage: 'Interview+', value: pool.filter(c => ['Interview Scheduled', 'Selected'].includes(c.status)).length }
    ]
    return {
      total: pool.length,
      average: avg(pool.map(c => c.score)),
      pipeline: STATUS_ORDER.map(status => ({ status, count: statusCounts[status] || 0 })).filter(row => row.count > 0),
      skills: skillCounts.slice(0, 8).map(([skill, count]) => ({ skill, count })),
      byJob, education, experienceBands, radar, funnel,
      scatter: pool.map(c => ({ x: c.experience, y: c.score, name: c.name })),
      scoreDistribution: dataService.getMatchDistribution(jobTitle)
    }
  },
  getJobs: () => jobs.map(item => ({ ...item })),
  getJobById: id => jobs.find(item => item.id === id),
  createJob: job => {
    const created = { ...job, id: nextId('JOB', jobs), status: job.status || 'Draft', createdAt: new Date().toISOString().slice(0, 10) }
    jobs = [created, ...jobs]
    return created
  },
  updateJob: (id, updates) => {
    jobs = jobs.map(job => job.id === id ? { ...job, ...updates } : job)
    return jobs.find(job => job.id === id)
  },
  deleteJob: id => { jobs = jobs.filter(job => job.id !== id); return true },
  getCandidates: () => candidates.map(item => ({ ...item })),
  getCandidateById: id => candidates.find(item => item.id === id) || candidateDetail[id],
  getShortlist: () => shortlist.map(row => ({
    ...cloneCandidate(candidates.find(item => item.id === row.candidateId) || row.candidate),
    shortlistDate: row.shortlistDate,
    shortlistedBy: row.shortlistedBy
  })),
  addToShortlist: (candidateIds, recruiterName = 'Demo Recruiter') => {
    const ids = new Set(candidateIds)
    ids.forEach(id => {
      if (!shortlist.some(row => row.candidateId === id)) {
        const candidate = candidates.find(item => item.id === id)
        if (candidate) shortlist.unshift({ candidateId: id, candidate: cloneCandidate(candidate), shortlistDate: new Date().toISOString(), shortlistedBy: recruiterName })
      }
    })
    return dataService.getShortlist()
  },
  removeFromShortlist: candidateIds => {
    const ids = new Set(candidateIds)
    shortlist = shortlist.filter(row => !ids.has(row.candidateId))
    return dataService.getShortlist()
  },
  getLists: () => candidateLists.map(list => ({
    ...list,
    candidates: list.candidateIds.map(id => candidates.find(candidate => candidate.id === id)).filter(Boolean).map(cloneCandidate)
  })),
  createList: (name, description = '') => {
    const duplicate = candidateLists.some(list => list.name.toLowerCase() === name.trim().toLowerCase())
    if (!name.trim()) throw new Error('List name is required')
    if (duplicate) throw new Error('A list with this name already exists')
    const list = { id: nextId('LIST', candidateLists), name: name.trim(), description: description.trim(), candidateIds: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    candidateLists.unshift(list)
    return list
  },
  updateList: (id, updates) => {
    const list = candidateLists.find(item => item.id === id)
    if (!list) throw new Error('Candidate list not found')
    if (updates.name !== undefined) {
      const name = String(updates.name).trim()
      if (!name) throw new Error('List name is required')
      if (candidateLists.some(item => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) throw new Error('A list with this name already exists')
      list.name = name
    }
    if (updates.description !== undefined) list.description = String(updates.description).trim()
    list.updatedAt = new Date().toISOString()
    return dataService.getLists().find(item => item.id === id)
  },
  deleteList: id => {
    if (!candidateLists.some(item => item.id === id)) throw new Error('Candidate list not found')
    candidateLists = candidateLists.filter(item => item.id !== id)
    return true
  },
  addCandidatesToList: (listId, candidateIds) => {
    const list = candidateLists.find(item => item.id === listId)
    if (!list) throw new Error('Candidate list not found')
    const existing = new Set(list.candidateIds)
    candidateIds.forEach(id => {
      if (candidates.some(candidate => candidate.id === id)) existing.add(id)
    })
    list.candidateIds = [...existing]
    list.updatedAt = new Date().toISOString()
    return dataService.getLists().find(item => item.id === listId)
  },
  removeCandidatesFromList: (listId, candidateIds) => {
    const list = candidateLists.find(item => item.id === listId)
    if (!list) throw new Error('Candidate list not found')
    const removed = new Set(candidateIds)
    list.candidateIds = list.candidateIds.filter(id => !removed.has(id))
    list.updatedAt = new Date().toISOString()
    return dataService.getLists().find(item => item.id === listId)
  },
  updateCandidateStatus: (candidateId, status, recruiterName = 'Demo Recruiter') => {
    const candidate = candidates.find(item => item.id === candidateId)
    if (!candidate) throw new Error('Candidate not found')
    const history = candidate.statusHistory || []
    history.unshift({ id: `STATUS-${Date.now()}`, fromStatus: candidate.status, toStatus: status, recruiter: recruiterName, changedAt: new Date().toISOString() })
    candidate.status = status
    candidate.statusHistory = history
    return cloneCandidate(candidate)
  },
  getBiasTests: () => biasRecords.map(item => ({ ...item })),
  createSimulatedBiasTest: () => {
    const swaps = { Rahul: 'Riya', Amit: 'Anita', Karan: 'Kavya', Priya: 'Pranav', Neha: 'Nikhil', Ananya: 'Arjun', Sneha: 'Sahil', Meera: 'Mohit', Pooja: 'Prakash', Divya: 'Dev', Kavya: 'Karan', Riya: 'Rahul' }
    const candidate = candidates[Math.floor(Math.random() * candidates.length)]
    const [first, ...rest] = candidate.name.split(' ')
    const swapped = swaps[first] || `${first.slice(0, -1)}${first.endsWith('a') ? 'an' : 'a'}`
    const difference = [0, 0, 0, 1, 2, 3][Math.floor(Math.random() * 6)]
    const record = { id: nextId('BIAS', biasRecords), originalName: candidate.name, modifiedName: [swapped, ...rest].join(' '), originalScore: candidate.score, modifiedScore: Math.min(100, candidate.score + difference), difference, result: difference === 0 ? 'No difference observed' : 'Potential difference detected', demo: true }
    biasRecords = [record, ...biasRecords]
    return record
  },
  getActivities: () => activities.map(item => ({ ...item })),
  getPromptLibrary: () => prompts.map(item => ({ ...item, history: [...item.history] })),
  updatePrompt: (id, updates) => {
    prompts = prompts.map(prompt => prompt.id === id ? { ...prompt, ...updates, lastUpdated: new Date().toISOString().slice(0, 10) } : prompt)
    return prompts.find(prompt => prompt.id === id)
  },
  duplicatePrompt: id => {
    const source = prompts.find(prompt => prompt.id === id)
    const copy = { ...source, id: nextId('PROMPT', prompts), name: `${source.name} Copy`, version: 'v1.0-DRAFT', history: ['v1.0-DRAFT - Duplicated for demo'] }
    prompts = [...prompts, copy]
    return copy
  },
  getReports: () => ({ dashboardStats: dataService.getDashboardStats(), failedRecords: reportOverview.failedRecords, candidateCount: candidates.length, jobCount: jobs.length }),
  isDemo: () => DEMO_MODE
}
