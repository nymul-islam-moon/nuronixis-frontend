# Nuronixis Frontend

React 18 + Vite + Tailwind CSS frontend for the Nuronixis product management system. Provides interfaces for page owners to upload products and admins to review/approve them.

## Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local development, optional with Docker)
- Backend API running on `http://localhost:8000`

## Quick Start with Docker

### 1. Start the Frontend

```bash
cd /Projects/Python/nuronixis/nuronixis-frontend
docker compose up -d
```

Frontend runs on `http://localhost:3001`

### 2. Verify Frontend is Running

```bash
curl http://localhost:3001
```

You should see the HTML response with the React app.

### 3. View Docker Logs

**View only frontend logs:**
```bash
docker compose logs -f frontend
```

**View last 100 lines:**
```bash
docker compose logs --tail 100 nuronixis-frontend
```

**Search for errors in logs:**
```bash
docker compose logs nuronixis-frontend | grep ERROR
```

**Follow logs in real-time with timestamps:**
```bash
docker compose logs -f --timestamps nuronixis-frontend
```

### 4. Stop the Frontend

```bash
docker compose down
```

## File Structure

```
nuronixis-frontend/
├── index.html                      # Entry HTML (Vite root)
├── package.json                    # Node dependencies
├── vite.config.js
├── tailwind.config.js
├── nginx.conf                      # Production static-file serving
├── public/                         # Static assets
└── src/
    ├── main.jsx                    # React entry point
    ├── App.jsx                     # Main router & layout
    ├── api.js                      # API client (all backend calls)
    ├── index.css                   # Tailwind entry point
    ├── logger.js
    │
    ├── pages/                      # Route-level components (React Router)
    │   ├── Home.jsx, Dashboard.jsx, ProductsList.jsx, Placeholder.jsx
    │   ├── PrivacyPolicy.jsx, TermsCondition.jsx
    │   ├── AdminPanel/             # Admin routes: Login, Pages, PageAccounts,
    │   │                          #   AdminProductUploadReview, AdminProductsList,
    │   │                          #   AdminCustomers, AdminSubscriptions, BundlePacks,
    │   │                          #   ConversationLogs, AdminLlmStats, AdminTtfv,
    │   │                          #   AdaptivePipeline, AdminWebhookMonitor, ...
    │   └── PagePanel/               # Page-owner routes: PageLogin, ProductManagement,
    │                                #   PageProducts, PageOrders, PageSubscription,
    │                                #   BusinessProfileForm
    │
    ├── components/                 # Shared, reusable components (Layout, Sidebar,
    │                               #   Header, Table, Modal, Pagination, Badge, ...)
    ├── hooks/                      # Custom React hooks (useAuthGuard,
    │                               #   usePageOwnerAuth, usePageProducts, useSubscription, ...)
    ├── context/                    # React context providers (DarkModeContext,
    │                               #   ApprovalJobContext)
    ├── lib/                        # queryClient, queryKeys, apiHelpers
    ├── constants/                  # statusMaps.js
    └── utils/                      # clearCache.js, tokenCalculator.js
```

## Running Locally (without Docker)

### Setup

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend runs on `http://localhost:5173` (Vite default)

### Build for Production

```bash
# Build optimized bundle
npm run build

# Output goes to dist/
```

## Authentication

Two user types with separate login flows:

### Admin Login
- URL: `http://localhost:3001/auth/admin-secure-panel`
- Credentials from `.env` (backend):
  - Email: `nymulislam.dev@gmail.com`
  - Password: `Moon@12345`
- Token stored as `admin_token` in localStorage
- Access: `/admin/*` routes

### Page Owner Login
- URL: `http://localhost:3001/login`
- Credentials: Page name + password (created by admin)
- Token stored as `page_token` in localStorage
- Access: `/page/*` routes

**Only one token can be active** — logging in as one type clears the other.

## Key Pages

### Page Owner

**Dashboard** (`/page/dashboard`)
- Welcome message
- Quick links to product upload and live products

**Product Upload** (`/page/upload`)
- Single product form (with validation)
- Bulk CSV upload
- Shows draft products with validation errors
- Submit valid products for admin review
- Bulk submit button for multiple products
- Real-time progress tracking via SSE

**Live Products** (`/page/products`)
- View all approved & enriched products
- Shows: product name, category, price, stock, "Live" badge
- Upload new products button

### Admin

**Dashboard** (`/admin/dashboard`)
- System overview (admin view, no subscription items hidden)
- Quick access to pending product reviews

**Product Upload Review** (`/admin/product-uploads`)
- List all pending submissions with estimated tokens & costs
- Compact filter bar (status, search by product name)
- Approve/reject individual products
- Bulk approve button for multiple products
- Real-time progress tracking via SSE
- Detail modal showing full product info

**Products** (`/admin/products`)
- Search live products across all pages
- View product details (enriched metadata, embeddings, costs)

**Pages** (`/admin/pages`)
- Manage all pages (sellers)
- Create, edit, delete pages
- View page stats

## API Client (api.js)

All backend API calls are centralized in `src/api.js`:

```javascript
// Page owner endpoints
await fetchPageProducts(offset, limit)
await fetchPageUploads(offset, limit)
await createProductDraft(productData)
await editProductDraft(uploadId, productData)
await deleteProductUpload(uploadId)
await submitProductForReview(uploadId)
await bulkSubmitProductsForReview(uploadIds)

// Admin endpoints
await fetchPendingSubmissions(offset, limit)
await getUploadDetails(uploadId)
await approveUpload(uploadId, adminNotes)
await rejectUpload(uploadId, rejectionReason)
await bulkApproveUploads(uploadIds)

// Search
await searchProducts(query, page)
await searchPageProducts(pageId, query, page)

// Real-time job tracking (SSE)
streamPageJobProgress(jobId, onUpdate, onComplete, onError)
streamAdminJobProgress(jobId, onUpdate, onComplete, onError)
```

## Real-time Features (Server-Sent Events)

When you submit products or approve in bulk, you get live progress updates:

1. API returns `job_id`
2. Frontend opens EventSource connection to SSE endpoint
3. Backend streams progress events in real-time:
   ```json
   {
     "job_id": "...",
     "status": "processing",
     "progress_percent": 45,
     "processed_items": 9,
     "failed_items": 1,
     "items_progress": [
       { "id": "...", "status": "completed", "message": "Enriched & live" }
     ]
   }
   ```
4. Frontend updates UI in real-time without polling

## Styling with Tailwind CSS

Uses **Tailwind CSS v3** (not v4). All utility classes follow v3 convention:

```javascript
// Good ✓
className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"

// Bad ✗
className="p-1 size-4 @utility"  // v4 features not available
```

**Design Reference Template:**
- Path: `/Projects/Html/tailadmin-free-tailwind-dashboard-template-main/`
- Use this for UI patterns and component inspiration
- Extract exact Tailwind classes from template HTML files

## Development Workflow

### Git Flow
- Work on `feature/*` branches off `develop`
- Test locally: `npm run dev`
- Commit with meaningful messages
- Create PR to `develop` (merge with `--no-ff`)

### Adding New Pages
1. Create component in `src/pages/`
2. Add route in `src/App.jsx`
3. Use `<Layout>` wrapper for consistent sidebar/header
4. Use `usePageOwnerAuth()` or admin check for protected routes

### Adding API Calls
1. Add function to `src/api.js`
2. Use `fetch()` with proper headers:
   ```javascript
   const token = localStorage.getItem("admin_token") || localStorage.getItem("page_token");
   headers: { "Authorization": `Bearer ${token}` }
   ```
3. Use in components via `useQuery` or `useMutation` from TanStack Query

### Common Imports

```javascript
// Routing
import { useNavigate, useParams } from "react-router-dom";

// Data fetching
import { useQuery, useMutation } from "@tanstack/react-query";

// API
import { fetchSomething, createSomething } from "../api";

// Layout
import Layout from "../components/Layout";
```

## Environment

Frontend talks to backend API at `http://localhost:8000` by default.

If backend is on different host, update API calls in `src/api.js`:
```javascript
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000/api";
```

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Modern mobile browsers

## Troubleshooting

### Frontend not loading?

```bash
# Check if container is running
docker ps

# Check logs
docker compose logs -f frontend

# Restart
docker compose restart nuronixis-frontend
```

### API calls failing (CORS errors)?

```bash
# Verify backend is running
curl http://localhost:8000/docs

# Check frontend logs for error messages
docker compose logs nuronixis-frontend | grep ERROR
```

### Blank page?

```bash
# Clear browser cache
# Ctrl+Shift+Delete (Windows/Linux) or Cmd+Shift+Delete (Mac)

# Check console for JS errors
# Open DevTools: F12 → Console tab

# Check build output
npm run build
```

### Authentication token stuck?

```javascript
// In browser console:
localStorage.clear()
location.reload()
```

### Module not found?

```bash
# Rebuild Docker image
docker compose build --no-cache nuronixis-frontend

# Or reinstall locally
rm -rf node_modules package-lock.json
npm install
```

## Performance Tips

- Use `useQuery` for read operations (automatic caching & refetching)
- Use `useMutation` for write operations (POST, PATCH, DELETE)
- Lazy load components with `React.lazy()` for large pages
- Monitor network tab (DevTools) for slow API calls

## Debugging

**In Browser DevTools:**
1. **Console** (F12) — JS errors and warnings
2. **Network** tab — API call status and response
3. **Application** → LocalStorage — Check auth tokens
4. **React DevTools** — Component hierarchy and state

**Backend Logs:**
```bash
docker compose logs backend | grep ERROR
```

## Questions?

- Check `src/api.js` for all available API functions
- Browse `src/pages/` to see similar components
- Check React Router docs for routing patterns
- See backend README for API endpoints documentation

---

## Docker vs Local Development

| Task | Docker | Local |
|------|--------|-------|
| Quick testing | ✓ Easy: `docker compose up` | ✓ Fast: `npm run dev` |
| CI/CD | ✓ Consistent | ✗ Environment variance |
| Production | ✓ Recommended | ✗ Not recommended |
| Debugging | ✗ Logs only | ✓ Full IDE support |
| Team sync | ✓ Same environment | ✗ Setup burden |

**Recommendation:** Use Docker for testing/demos, local dev for coding.
