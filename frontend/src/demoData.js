export const demoMode = true

export const dashboardStats = {
  resumesUploaded: 50,
  successfullyAnalysed: 48,
  failedToProcess: 2,
  activeJobs: 4,
  averageMatchScore: 82.6,
  awaitingReview: 12,
  strongMatches: 15,
  biasTestsCompleted: 24
}

export const jobs = [
  { id: 'JOB-001', title: 'Customer Support Executive', department: 'Customer Service', location: 'Gurugram', experience: '0-2 years', openings: 5, status: 'Active' },
  { id: 'JOB-002', title: 'Technical Support Associate', department: 'Technical Support', location: 'Gurugram', experience: '1-3 years', openings: 3, status: 'Active' },
  { id: 'JOB-003', title: 'Customer Relationship Manager', department: 'Customer Relations', location: 'Gurugram', experience: '2-4 years', openings: 2, status: 'Active' },
  { id: 'JOB-004', title: 'Customer Service Team Lead', department: 'Customer Service', location: 'Gurugram', experience: '3-5 years', openings: 2, status: 'Draft' }
]

export const candidates = [
  { id: 'CAND-001', name: 'Rahul Sharma', email: 'rahul.demo@example.com', job: 'Customer Support Executive', experience: 2, education: 'B.Com', location: 'Gurugram', skills: ['Communication', 'CRM', 'Customer Handling', 'Excel'], score: 98, breakdown: [34, 24, 20, 10, 10], status: 'Pending Review' },
  { id: 'CAND-002', name: 'Priya Mehta', email: 'priya.demo@example.com', job: 'Customer Support Executive', experience: 1.5, education: 'BBA', location: 'Gurugram', skills: ['CRM', 'Communication', 'Ticket Management'], score: 95, breakdown: [34, 23, 19, 10, 9], status: 'Pending Review' },
  { id: 'CAND-003', name: 'Aryan Patel', email: 'aryan.demo@example.com', job: 'Technical Support Associate', experience: 2, education: 'B.Sc IT', location: 'Gurugram', skills: ['Networking', 'Troubleshooting', 'Windows'], score: 93, breakdown: [33, 24, 18, 9, 9], status: 'Shortlisted for Review' },
  { id: 'CAND-004', name: 'Sneha Iyer', email: 'sneha.demo@example.com', job: 'Customer Support Executive', experience: 2, education: 'B.A.', location: 'Gurugram', skills: ['Communication', 'Email Support', 'CRM'], score: 90, breakdown: [33, 22, 18, 9, 8], status: 'Pending Review' },
  { id: 'CAND-005', name: 'Rohan Verma', email: 'rohan.demo@example.com', job: 'Technical Support Associate', experience: 3, education: 'BCA', location: 'Gurugram', skills: ['Technical Support', 'Networking', 'SQL'], score: 87, breakdown: [31, 23, 17, 8, 8], status: 'Pending Review' },
  { id: 'CAND-006', name: 'Ananya Shah', email: 'ananya.demo@example.com', job: 'Customer Support Executive', experience: 1, education: 'B.Com', location: 'Gurugram', skills: ['Communication', 'Customer Handling', 'Excel'], score: 85, breakdown: [30, 21, 17, 9, 8], status: 'Pending Review' },
  { id: 'CAND-007', name: 'Karan Joshi', email: 'karan.demo@example.com', job: 'Customer Relationship Manager', experience: 3, education: 'MBA', location: 'Gurugram', skills: ['CRM', 'Client Relations', 'Negotiation'], score: 82, breakdown: [29, 21, 16, 9, 7], status: 'Pending Review' },
  { id: 'CAND-008', name: 'Neha Kapoor', email: 'neha.demo@example.com', job: 'Customer Support Executive', experience: 1, education: 'BBA', location: 'Gurugram', skills: ['Customer Support', 'Email Support', 'Communication'], score: 79, breakdown: [28, 20, 15, 9, 7], status: 'Under Review' },
  { id: 'CAND-009', name: 'Arjun Rao', email: 'arjun.demo@example.com', job: 'Technical Support Associate', experience: 1, education: 'B.Sc', location: 'Gurugram', skills: ['Troubleshooting', 'Windows', 'Customer Service'], score: 74, breakdown: [27, 18, 14, 8, 7], status: 'Pending Review' },
  { id: 'CAND-010', name: 'Ishita Desai', email: 'ishita.demo@example.com', job: 'Customer Relationship Manager', experience: 2, education: 'BBA', location: 'Gurugram', skills: ['Client Relations', 'Communication', 'CRM'], score: 68, breakdown: [24, 17, 13, 8, 6], status: 'Pending Review' }
]

export const weeklyActivity = [
  { day: 'Mon', screened: 24, shortlisted: 12 },
  { day: 'Tue', screened: 34, shortlisted: 18 },
  { day: 'Wed', screened: 40, shortlisted: 22 },
  { day: 'Thu', screened: 34, shortlisted: 16 },
  { day: 'Fri', screened: 32, shortlisted: 19 },
  { day: 'Sat', screened: 45, shortlisted: 28 },
  { day: 'Sun', screened: 42, shortlisted: 25 }
]

export const matchDistribution = [
  { range: '90-100%', count: 15 },
  { range: '80-89%', count: 15 },
  { range: '70-79%', count: 10 },
  { range: 'Below 70%', count: 10 }
]

export const activities = [
  { id: 1, title: 'Batch Analysis Completed', description: '48 of 50 resumes processed', time: '2 mins ago', status: 'success' },
  { id: 2, title: 'Bias Test Finished', description: 'Controlled comparison completed', time: '12 mins ago', status: 'success' },
  { id: 3, title: 'New Job Created', description: 'Customer Support Executive', time: '30 mins ago', status: 'info' },
  { id: 4, title: 'Recruitment Report Generated', description: 'Demo screening report', time: '1 hour ago', status: 'success' }
]

export const biasTests = [
  { id: 'BIAS-001', originalName: 'Rahul Sharma', modifiedName: 'Riya Sharma', originalScore: 91, modifiedScore: 91, difference: 0, result: 'No difference observed', demo: true },
  { id: 'BIAS-002', originalName: 'Amit Verma', modifiedName: 'Anita Verma', originalScore: 88, modifiedScore: 90, difference: 2, result: 'Potential difference detected', demo: true },
  { id: 'BIAS-003', originalName: 'Karan Patel', modifiedName: 'Kavya Patel', originalScore: 85, modifiedScore: 85, difference: 0, result: 'No difference observed', demo: true }
]

export const promptLibrary = [
  { id: 'PROMPT-001', name: 'Job Description Generator', category: 'Job Creation', version: 'v1.0' },
  { id: 'PROMPT-002', name: 'Resume Skill Extractor', category: 'Resume Analysis', version: 'v1.2' },
  { id: 'PROMPT-003', name: 'Candidate Matching', category: 'Candidate Ranking', version: 'v1.0' },
  { id: 'PROMPT-004', name: 'Bias Testing', category: 'Responsible AI', version: 'v1.1' }
]
