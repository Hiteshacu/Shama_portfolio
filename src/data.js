export const github = 'https://github.com/Shama-patwardhan'
export const linkedin = 'https://www.linkedin.com/in/shama-patwardhan-566985293/'
export const email = 'mailto:shama.patwardhan970@gmail.com'

export const education = [
  [
    '2027 · Expected',
    'B.E. in Artificial Intelligence & Data Science',
    'Shri Madhwa Vadiraja Institute of Technology & Management, VTU',
    '8.43 CGPA',
  ],
  ['2023', 'PUC · PCMC', 'Vidyodaya Pre-University College, Udupi', '93%'],
  ['2021', 'SSLC', 'Sri Anantheshwara English Medium High School, Udupi', '91.84%'],
]
export const skills = [
  ['Programming', 'Python', 'Java', 'SQL', 'FastAPI'],
  ['AI & language', 'Machine Learning', 'NLP', 'LLMs', 'RAG'],
  ['Databases & tools', 'MongoDB', 'Supabase', 'Git', 'GitHub', 'VS Code', 'MS Excel', 'Power BI'],
]
export const projects = [
  {
    title: 'Smart PDF Assistant',
    category: 'Document Q&A',
    repo: 'smart-pdf-assistant',
    stack: ['Python', 'FastAPI', 'FAISS', 'Sentence Transformers', 'Groq', 'React'],
    summary: 'Ask a question, check the source passage and turn a long PDF into a study sheet.',
    story: [
      'The assistant extracts text from each page, splits it into overlapping passages and converts those passages into embeddings. FAISS retrieves the closest matches for each question.',
      'Readers can restrict a search to one file. The model gets the relevant passages as context, and source cards let readers check the evidence. For longer documents, the study tool combines notes from multiple sections into one sheet.',
    ],
  },
  {
    title: 'Untangle',
    category: 'Writing analysis',
    repo: 'untangle_ai-text-rephraser',
    stack: ['Python', 'FastAPI', 'React', 'Pytest', 'Ruff'],
    summary: 'Spot repetitive phrasing and compare edits side by side before changing a draft.',
    story: [
      'Untangle highlights patterns often associated with AI writing, such as repeated transitions and unusually uniform sentence lengths. It gives writers specific passages to review without making claims about who wrote them.',
      'Writers can apply suggested changes one at a time. Preservation checks look for changes to numbers and citations. The API validates incoming text, with automated tests for the analysis, suggestions and error handling.',
    ],
  },
  {
    title: 'NordicGuard',
    category: 'Data privacy',
    repo: 'nordicguard-gdpr_compliance_platform',
    stack: ['Next.js', 'Supabase', 'Python', 'RAG', 'LLMs'],
    summary:
      'Review privacy questions against GDPR references and redact sensitive fields in documents.',
    story: [
      'NordicGuard combines document retrieval, language models and tool calling to help teams investigate compliance questions. The dashboard brings together source documents, conversations and review workflows.',
      'The redaction tools identify personal information and offer masking, hashing or removal. The project explores how to keep sensitive values out of model inputs while retaining useful context for review.',
    ],
  },
  {
    title: 'SURAKSHA',
    category: 'In development',
    stack: ['Android', 'GPS', 'Sensor data', 'Machine Learning'],
    summary: 'A personal safety app designed to share a location and alert trusted contacts in one tap.',
    story: [
      'I’m developing an Android SOS flow with live GPS sharing, trusted-contact notifications and a way to cancel false alarms.',
      'I’m also exploring whether motion, audio and location signals together could help identify unusual situations. This includes accelerometer and gyroscope data. Automatic threat detection is still a research goal.',
    ],
  },
]
export const more = [
  [
    'sentiment-analyzer',
    'Sentiment Analyzer',
    'A FastAPI and Streamlit app that reports sentiment and confidence using a RoBERTa model.',
  ],
  [
    'elevator',
    'Elevator Request System',
    'Real-time elevator dispatch with a request queue, Redis and Socket.IO.',
  ],
  ['feedback', 'Feedback Form', 'A Flask form that stores submissions in SQLite.'],
  ['timerjs', 'Stopwatch', 'A JavaScript timer with pause and reset controls.'],
  ['flask', 'Flask Starter', 'A small two-page app with Flask templates.'],
  ['portfolio', 'Early Portfolio', 'An earlier web design built in HTML and CSS.'],
  [
    'agentcamp-workshop-langchain',
    'AgentCamp 2026',
    'Workshop fork covering LangChain agents and tool calling.',
  ],
  ['hack-mysore-1.0', 'Hack Mysore 1.0', 'Event fork · Empty repository.'],
]
export const awards = [
  [1, 'Hackathon Premier League', 'SMVITM', '2026'],
  [1, 'Tech Showcase', 'Project Exhibition, SMVITM', '2026'],
  [1, 'Start-Up Pitch', 'TechYuva, Srinivas University', '2025'],
  [
    2,
    'HackSky ’25',
    'Manipal Institute of Technology, Bengaluru',
    '2025',
    'https://www.daijiworld.com/index.php/news/newsDisplay?newsID=1288435',
  ],
  [2, 'DevHack', 'Sahyadri College of Engineering & Management', '2025'],
  [2, 'Ideathon', 'TechYuva, Srinivas University', '2025'],
  [3, 'HackMITTEN 2.0', 'National Level Hackathon', ''],
  [
    1,
    'Project Nexus',
    'Shri Devi Institute of Technology, Mangaluru',
    '2024',
    'https://sode-edu.in/smvitm/wp-content/uploads/2025/04/DS_Newsletter1.pdf#page=15',
  ],
]
