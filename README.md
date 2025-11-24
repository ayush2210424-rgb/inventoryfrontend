## Inventory Management System – Frontend

SmartMart Inventory Management System frontend built with React + Vite.

### Tech Stack
- React 18 + Vite
- Tailwind CSS
- React Router
- Axios
- Chart.js (via react-chartjs-2)

### Prerequisites
- Node.js 18+
- npm 9+

### Setup
```bash
git clone https://github.com/ayush2210424-rgb/inventoryfrontend.git
cd inventoryfrontend
npm install
```

### Environment Variables
Create `.env` (or `.env.local`) in project root:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Start Development Server
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm run preview
```

### Scripts
| Command          | Description                    |
|------------------|--------------------------------|
| `npm run dev`    | Start dev server (Vite)        |
| `npm run build`  | Build for production           |
| `npm run preview`| Preview production build       |
| `npm run lint`   | (Add linting if configured)    |

### Project Structure
```
frontend/
├─ public/           # Static assets
├─ src/
│  ├─ components/    # Reusable UI components
│  ├─ context/       # Auth context
│  ├─ pages/         # Feature pages (Dashboard, Billing, etc.)
│  ├─ services/      # API wrappers
│  └─ main.tsx       # App entry
├─ package.json
├─ tsconfig.json
├─ tailwind.config.js
└─ README.md
```

### Deployment Notes
- Ensure `VITE_API_BASE_URL` points to your deployed backend URL.
- Build artifacts reside in `dist/` (already gitignored).

### License
ISC

