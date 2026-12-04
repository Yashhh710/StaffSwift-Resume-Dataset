const skillTerms = [
  'JavaScript','TypeScript','React','Node.js','Python','Java','C#','C++','SQL','PostgreSQL',
  'MySQL','MongoDB','Flask','Django','AWS','Azure','Docker','Kubernetes','Git','Excel',
  'Communication','Customer Service','Customer Support','Customer Handling','CRM',
  'Salesforce','Zendesk','Ticket Management','Networking','Troubleshooting','Windows',
  'Active Directory','Leadership','Project Management','Negotiation','Client Relations',
  'Data Analysis','Power BI','Tableau','HTML','CSS','Machine Learning'
]
const experienceHeadings='(?:professional\\s+experience|work\\s+experience|employment\\s+history|employment|career\\s+history|career|experience|work\\s+history|professional\\s+background|work\\s+background)'

function textQuality(text) {
  return (text.match(/[\p{L}\p{N}]{2,}/gu)||[]).length
}

function enhanceOcrCanvas(canvas) {
  const context=canvas.getContext('2d',{willReadFrequently:true})
  if(!context)return
  const image=context.getImageData(0,0,canvas.width,canvas.height)
  const pixels=image.data
  for(let index=0;index<pixels.length;index+=4){
    const gray=0.299*pixels[index]+0.587*pixels[index+1]+0.114*pixels[index+2]
    const contrast=Math.max(0,Math.min(255,(gray-128)*1.2+128))
    pixels[index]=contrast
    pixels[index+1]=contrast
    pixels[index+2]=contrast
  }
  context.putImageData(image,0,0)
}

async function extractPdfText(file, onProgress) {
  const [pdfjs, workerAsset] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = workerAsset.default
  const pdfDocument = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages = []
  for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
    const page = await pdfDocument.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(content.items.map(item => {
      if (!('str' in item)) return ''
      return item.str + (item.hasEOL ? '\n' : ' ')
    }).join('').trim())
  }
  const embeddedText = pages.join('\n').trim()
  if (textQuality(embeddedText)>=14) return embeddedText
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    logger: message => {
      if (message.status === 'recognizing text' && typeof message.progress === 'number') {
        onProgress?.(Math.round(message.progress * 100))
      }
    }
  })
  try {
    const scannedPages = []
    for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = globalThis.document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not render the scanned PDF page for OCR.')
      await page.render({ canvasContext: context, viewport }).promise
      enhanceOcrCanvas(canvas)
      scannedPages.push((await worker.recognize(canvas)).data.text)
    }
    const scannedText=scannedPages.join('\n').trim()
    return textQuality(scannedText)>textQuality(embeddedText)?scannedText:embeddedText
  } finally {
    await worker.terminate()
  }
}

async function extractImageText(file, onProgress) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('This image format is not supported by your browser, or the image file is damaged.')
  }
  const maxDimension = 3000
  const scale = Math.min(1.5,maxDimension/Math.max(bitmap.width,bitmap.height))
  const canvas = globalThis.document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) {
    bitmap.close()
    throw new Error('Could not prepare this image for local OCR.')
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  enhanceOcrCanvas(canvas)

  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    logger: message => {
      if (message.status === 'recognizing text' && typeof message.progress === 'number') {
        onProgress?.(Math.round(message.progress * 100))
      }
    }
  })
  try {
    const result = await worker.recognize(canvas)
    return result.data.text.trim()
  } finally {
    await worker.terminate()
  }
}

function firstMatch(text, pattern) {
  return text.match(pattern)?.[0] || null
}

function sectionLines(lines, heading) {
  const start = lines.findIndex(line => new RegExp(`^\\s*${heading}\\s*:?\\s*$`, 'i').test(line))
  if (start < 0) return []
  const result = []
  for (const line of lines.slice(start + 1)) {
    if (/^\s*(education|professional experience|work experience|employment history|employment|career history|career|experience|work history|professional background|work background|skills|projects|certifications|achievements)\s*:?\s*$/i.test(line)) break
    if (line.trim()) result.push(line.trim())
  }
  return result
}

function getExperienceLines(lines) {
  const section=sectionLines(lines,experienceHeadings)
  if(section.length)return section
  const roleTerms=/\b(work|worked|employment|career|experience|position|role|job|engineer|developer|manager|analyst|executive|associate|consultant|intern|technician|supervisor|accountant|teacher|designer|sales|support|specialist|director|company|organization|responsibilit\w*)\b/i
  const academicTerms=/\b(education|graduat\w*|university|college|degree|course|school|date of birth|born)\b/i
  const results=new Set()
  lines.forEach((line,index)=>{
    const window=lines.slice(index,Math.min(lines.length,index+3))
    const dateMarkers=window.join(' ').match(/\b(?:19|20)\d{2}\b|\b(?:present|current|now)\b/gi)||[]
    if(dateMarkers.length<2||academicTerms.test(line))return
    const nearby=lines.slice(Math.max(0,index-1),Math.min(lines.length,index+4))
    if(!nearby.some(candidate=>roleTerms.test(candidate)))return
    nearby.forEach(candidate=>{if(candidate.trim()&&!academicTerms.test(candidate))results.add(candidate.trim())})
  })
  return [...results]
}

function formatExperience(years, months=0) {
  const parts=[]
  if(years)parts.push(`${years} ${Number(years)===1?'year':'years'}`)
  if(months)parts.push(`${months} ${Number(months)===1?'month':'months'}`)
  return parts.length?`${parts.join(' ')} of experience`:null
}

function experienceFromWorkDates(lines) {
  const workLines=getExperienceLines(lines)
  if(!workLines.length)return null
  const monthNames='Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?'
  const date=`(?:(?:${monthNames})\\.?\\s*)?(?:19|20)\\d{2}|(?:0?[1-9]|1[0-2])[/.-](?:19|20)\\d{2}|present|current|now`
  const range=new RegExp(`(${date})\\s*(?:-|–|—|to)\\s*(${date})`,'gi')
  const intervals=[]
  const monthIndex=(value,isEnd=false)=>{
    const normalized=value.toLowerCase()
    if(/\b(present|current|now)\b/.test(normalized))return new Date().getFullYear()*12+new Date().getMonth()
    const year=Number(value.match(/(?:19|20)\d{2}/)?.[0])
    if(!year)return null
    const numericMonth=value.match(/\b(0?[1-9]|1[0-2])[/.-](?:19|20)\d{2}\b/)
    if(numericMonth)return year*12+Number(numericMonth[1])-1
    const month=normalized.match(new RegExp(`\\b(${monthNames})\\b`,'i'))?.[1]
    if(!month)return year*12+(isEnd?11:0)
    const monthNumber=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].findIndex(prefix=>month.toLowerCase().startsWith(prefix))
    return year*12+Math.max(0,monthNumber)
  }
  for(const line of workLines){
    for(const match of line.matchAll(range)){
      const start=monthIndex(match[1])
      const end=monthIndex(match[2],true)
      if(start!==null&&end!==null&&end>=start)intervals.push({start,end})
    }
  }
  if(!intervals.length)return null
  intervals.sort((a,b)=>a.start-b.start)
  const merged=[]
  for(const interval of intervals){
    const previous=merged[merged.length-1]
    if(previous&&interval.start<=previous.end+1)previous.end=Math.max(previous.end,interval.end)
    else merged.push({...interval})
  }
  const totalMonths=merged.reduce((total,interval)=>total+interval.end-interval.start+1,0)
  return formatExperience(Math.floor(totalMonths/12),totalMonths%12)
}

export function extractExperience(text,lines=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)) {
  const explicit=text.match(/\b(\d+(?:\.\d+)?\+?)\s*(?:-\s*)?(?:years?|yrs?)(?:['’]s?)?\s*(?:(?:and|,)\s*(\d+)\s*months?)?\s*(?:of\s+)?(?:(?:hands[- ]on|professional|relevant|work)\s+)*(?:experience|exp)(?:\.)?(?!\w)/i)
  if(explicit)return formatExperience(explicit[1],explicit[2])
  const labeled=text.match(/\b(?:(?:total|professional|relevant|work)\s+)?(?:experience|exp\.?)\s*[:\-–]?\s*(\d+(?:\.\d+)?\+?)\s*(?:years?|yrs?)(?:\s*(?:and\s*)?(\d+)\s*months?)?/i)
  if(labeled)return formatExperience(labeled[1],labeled[2])
  const monthsOnly=text.match(/\b(?:experience|exp\.?)\s*[:\-–]?\s*(\d+)\s*months?\b/i)
  if(monthsOnly)return formatExperience(0,monthsOnly[1])
  const experienceLines=getExperienceLines(lines)
  const duration=experienceLines.join(' ').match(/\b(\d+(?:\.\d+)?\+?)\s*(?:years?|yrs?)(?:\s*(?:and\s*)?(\d+)\s*months?)?/i)
  if(duration)return formatExperience(duration[1],duration[2])
  return experienceFromWorkDates(lines)
}

function parseResume(text, file) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const email = firstMatch(text, /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
  const phone = firstMatch(text, /(?:\+?\d[\d\s().-]{7,}\d)/)
  const nameLine = lines.find(line =>
    line.length <= 70 &&
    /^[\p{L}][\p{L} .'-]+$/u.test(line) &&
    !/^(resume|curriculum vitae|cv|profile|summary|contact|experience|education|skills)$/i.test(line)
  )
  const skills = skillTerms.filter(term => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(text)
  })
  const skillEvidence = skills.map(skill => ({
    skill,
    source: lines.find(line => line.toLowerCase().includes(skill.toLowerCase())) || skill
  }))
  const educationLine = lines.find(line => /\b(bachelor|master|b\.?tech|b\.?e\.|m\.?tech|b\.?sc|m\.?sc|b\.?com|m\.?com|bba|mba|degree|diploma|university|college)\b/i.test(line))
  const education = educationLine ? educationLine.replace(/^\s*(?:education(?:al)?(?:\s+(?:qualifications?|background))?|qualifications?|academics?)\s*[:\-–—]\s*/i, '').trim() || null : null
  const experience = extractExperience(text,lines)
  const workExperience = getExperienceLines(lines)
  const projects = sectionLines(lines, 'projects')
  const certifications = sectionLines(lines, 'certifications')
  return {
    id: `UPLOAD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: nameLine || null,
    email,
    phone,
    skills,
    education,
    experience,
    workExperience,
    projects,
    certifications,
    evidence: skillEvidence,
    fileName: file.name,
    extractedCharacters: text.length,
    status: 'Analyzed locally'
  }
}

export async function analyzeResumeFile(file, onProgress) {
  const isPdf = file.name.toLowerCase().endsWith('.pdf')
  const text = isPdf
    ? await extractPdfText(file, onProgress)
    : await extractImageText(file, onProgress)
  if (!text.trim()) {
    throw new Error(isPdf
      ? 'No readable text found. This PDF may be damaged, encrypted, or too low quality for OCR.'
      : 'No readable text found in this image.')
  }
  return parseResume(text, file)
}
