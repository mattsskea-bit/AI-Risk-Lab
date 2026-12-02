# AI-Risk-Lab
A hands-on exploration of AI system implementation, automated evaluation, observability, resilience and technical risk assurance.

## Getting Started

### Prerequisites

- Node.js 24 LTS
- npm
- Git

### Installation

Install all project dependencies from the repository root:

​```bash
npm ci
​```

### Local Development

Start the frontend and backend development servers:

​```bash
npm run dev
​```

| Application | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend API | http://127.0.0.1:3001 |
| Health endpoint | http://127.0.0.1:3001/api/health |

Press Ctrl+C to stop both development servers.

All dependencies are managed centrally using npm workspaces.
Individual workspace installations are not required.