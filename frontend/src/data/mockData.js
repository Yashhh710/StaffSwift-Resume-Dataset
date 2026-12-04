import { jobs, candidates, weeklyActivity, matchDistribution, activities, biasTests, promptLibrary, dashboardStats } from '../demoData'

export { jobs, candidates, weeklyActivity, matchDistribution, activities, biasTests, promptLibrary, dashboardStats }

const names = [
  'Meera Nair','Vikram Singh','Kavya Reddy','Aditya Malhotra','Pooja Gupta','Nikhil Bhat','Tanya Khanna','Sahil Jain','Ritika Kapoor','Manish Yadav',
  'Divya Menon','Harsh Arora','Shreya Bose','Aman Chauhan','Nisha Sethi','Deepak Kumar','Garima Saxena','Abhishek Tiwari','Muskaan Arora','Varun Suri',
  'Payal Jain','Mohit Chadha','Swati Anand','Rahul Dubey','Aditi Bansal','Siddharth Roy','Tanvi Mishra','Nitin Oberoi','Kirti Sharma','Vishal Goel',
  'Shivani Rana','Kunal Mehta','Ayesha Khan','Prakash Das','Neha Mittal','Ravi Bhatia','Simran Gill','Ajay Chawla','Pallavi Joshi','Gaurav Sinha',
  'Akanksha Rao','Rohit Kulkarni','Mitali Sen','Dev Sharma','Bhavna Kapoor','Sumit Verma','Rhea Thomas','Sanket Pandey','Komal Arora','Yash Malhotra'
]
const skillSets = [
  ['Communication','CRM','Customer Handling','Excel'],['Networking','Troubleshooting','Windows','Active Directory'],
  ['Client Relations','Negotiation','CRM','Communication'],['Email Support','Ticket Management','Zendesk','Communication']
]
const extraCandidates = names.slice(0, 40).map((name, i) => ({
  id: `CAND-${String(i + 11).padStart(3, '0')}`,
  name,
  email: `${name.toLowerCase().replaceAll(' ', '.')}@demo.example.com`,
  job: i % 3 === 0 ? 'Customer Support Executive' : i % 3 === 1 ? 'Technical Support Associate' : 'Customer Relationship Manager',
  experience: 1 + (i % 5) * 0.5,
  education: ['BBA','B.Com','BCA','B.Sc IT','MBA'][i % 5],
  location: 'Gurugram',
  skills: skillSets[i % skillSets.length],
  projects: i % 2 ? ['CRM Workflow Improvement'] : ['Customer Helpdesk Migration'],
  certifications: i % 4 === 0 ? ['Customer Service Professional'] : [],
  score: 67 + ((i * 7) % 29),
  breakdown: [22 + (i % 12), 18 + (i % 7), 14 + (i % 6), 7 + (i % 4), 5 + (i % 5)],
  processingStatus: i >= 38 ? 'Failed' : 'Completed',
  status: i % 6 === 0 ? 'Shortlisted for Review' : i % 5 === 0 ? 'Under Review' : 'Pending Review'
}))

export const allRecords = [...candidates.map(c => ({ ...c, processingStatus: 'Completed' })), ...extraCandidates]
export const allCandidates = allRecords.filter(c => c.processingStatus !== 'Failed')

export const enhancedJobs = jobs.map((job, i) => ({
  ...job,
  requiredSkills: i === 1 ? ['Networking','Troubleshooting','Windows','Technical Support'] : i === 2 ? ['CRM','Client Relations','Negotiation','Communication'] : i === 3 ? ['Team Leadership','CRM','Communication','Customer Handling'] : ['Communication','CRM','Customer Handling','Excel'],
  preferredSkills: i === 1 ? ['Active Directory','SQL','Ticketing tools'] : i === 2 ? ['Salesforce','Account Management'] : ['Coaching','Reporting','Excel'],
  responsibilities: i === 1 ? ['Resolve technical incidents','Document solutions','Support customers'] : i === 2 ? ['Manage client relationships','Coordinate resolutions','Identify growth opportunities'] : i === 3 ? ['Lead the support team','Monitor service metrics','Coach team members'] : ['Respond to customer enquiries','Resolve issues','Maintain accurate CRM records'],
  employmentType: 'Full-time',
  description: `Fictional demo role for ${job.title}.`,
  createdAt: ['2026-11-28','2026-11-30','2026-12-01','2026-12-02'][i]
}))

export const candidateDetail = allRecords.reduce((map, candidate) => {
  map[candidate.id] = {
    ...candidate,
    missingSkills: candidate.job === 'Technical Support Associate'
      ? ['SQL'].filter(skill => !candidate.skills.includes(skill))
      : ['Advanced CRM'].filter(skill => !candidate.skills.includes(skill)),
    summary: `${candidate.name} is a fictional candidate record with ${candidate.experience} years of relevant experience and skills including ${candidate.skills.slice(0, 3).join(', ')}.`
  }
  return map
}, {})

export const reportOverview = {
  failedRecords: [{ id: 'FAIL-001', name: 'Resume_049.png', reason: 'OCR returned no readable text' }, { id: 'FAIL-002', name: 'Resume_050.png', reason: 'Image could not be decoded' }]
}
