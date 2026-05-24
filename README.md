# ZF Commerce AI Interior Studio

> **AI-powered e-commerce interior visualization platform** — Upload a room photo, select products from your Zoho Commerce catalog, and generate photorealistic AI-rendered room previews with Pollinations AI.

---

## ✨ Features

- **Zoho Commerce Integration** — OAuth 2.0 product catalog sync with graceful mock fallback
- **AI Room Rendering** — Photorealistic interior visualizations via Pollinations AI (Flux model)
- **Smart Furniture Placement** — Heuristic coordinate solver per furniture category
- **Background Removal** — Canvas-based white pixel extraction from product images
- **Room Analysis** — Real pixel-level brightness/lighting analysis using Sharp
- **Before/After Slider** — Draggable vanilla-JS comparison wipe
- **Real-time Logs** — Step-by-step pipeline monitoring streamed to the browser
- **Local Storage** — All uploads, renders, and temp files stored on local filesystem
- **Zoho Media Upload** — Push completed renders back into your Zoho product inventory

---

## 🖥 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5, Vanilla JS |
| Backend | Node.js 20+, Express 4, ES Modules |
| AI | Pollinations AI (Flux image model) |
| Image Processing | Sharp, node-canvas |
| File Upload | Multer |
| Configuration | dotenv |
| Storage | Local filesystem |

---

## 📁 Project Structure

```
/
├── server.js                    # Express app bootstrap
├── server-configs.js            # Environment & path configuration
├── package.json
├── .env.example
│
├── public/
│   ├── css/styles.css           # Glassmorphism dark theme
│   ├── js/
│   │   ├── app.js              # Shared toast / nav utilities
│   │   ├── dashboard.js        # Dashboard page controller
│   │   ├── ai-studio.js        # AI Studio interaction engine
│   │   └── image-compare.js    # Before/after slider component
│   └── pages/
│       ├── dashboard.html      # Main admin dashboard
│       └── ai-studio.html      # AI generation workspace
│
├── routes/
│   ├── upload-routes.js        # POST /api/upload-room
│   ├── zoho-routes.js          # GET|POST /api/zoho/*
│   └── ai-routes.js            # POST /api/ai/generate-room, /regenerate
│
├── services/
│   ├── zoho/
│   │   ├── auth-service.js     # OAuth token management
│   │   ├── products-service.js # Catalog fetching + canvas asset generation
│   │   └── media-service.js    # Upload renders to Zoho
│   ├── ai/
│   │   ├── pollinations-client.js   # AI image generation API client
│   │   ├── prompt-builder.js        # Style-aware prompt templates
│   │   ├── room-analyzer.js         # Pixel-level room geometry analysis
│   │   ├── furniture-extractor.js   # Background removal (white keying)
│   │   ├── placement-engine.js      # Heuristic furniture coordinates
│   │   └── render-orchestrator.js   # Full pipeline controller
│   └── image/
│       ├── preprocess.js            # Resize / optimize images
│       ├── mask-generator.js        # Silhouette mask creation
│       ├── perspective-engine.js    # 2D canvas perspective transforms
│       ├── shadow-engine.js         # Ambient + contact shadow rendering
│       └── composition-engine.js   # Multi-layer final composite
│
├── utils/
│   ├── logger.js               # Console + in-memory pipeline logger
│   ├── file-utils.js           # Directory setup, unique filenames, cleanup
│   └── api-response.js         # Standardized JSON response wrappers
│
├── storage/
│   ├── uploads/                # Uploaded room images
│   ├── generated/              # Final AI renders
│   └── temp/                   # Intermediate processing files
│
└── tests/
    ├── prompt-builder.test.js  # Prompt generation unit tests
    └── ai-generation.test.js   # Placement, analyzer, and pipeline tests
```

---

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js 20+** ([download](https://nodejs.org))
- Internet access (for Pollinations AI image generation)

### 2. Clone / Download

```bash
cd /path/to/project
```

### 3. Install Dependencies

```bash
npm install
```

> ⚠️ `canvas` requires system-level dependencies. See **Troubleshooting** section below if it fails.

### 4. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` — at minimum the server will run immediately without any changes (mock Zoho mode is auto-enabled when credentials are empty).

### 5. Start the Server

```bash
npm start          # Production
npm run dev        # Development (auto-restarts on file change)
```

### 6. Open in Browser

```
http://localhost:3000
```

The app auto-redirects to the Dashboard page.

---

## 🔐 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `ZOHO_CLIENT_ID` | Zoho OAuth App Client ID | *(empty — mock mode)* |
| `ZOHO_CLIENT_SECRET` | Zoho OAuth App Client Secret | *(empty — mock mode)* |
| `ZOHO_REDIRECT_URI` | OAuth callback URL | `http://localhost:3000/api/zoho/callback` |
| `ZOHO_ACCOUNTS_URL` | Zoho Accounts base URL | `https://accounts.zoho.com` |
| `ZOHO_API_URL` | Zoho Commerce API URL | `https://commerce.zoho.com/api/v1` |
| `POLLINATIONS_API_URL` | Pollinations AI base URL | `https://image.pollinations.ai` |
| `DEFAULT_STYLE` | Default interior design style | `Scandinavian` |
| `DEFAULT_ROOM_TYPE` | Default room type | `Living Room` |

> **Note:** If `ZOHO_CLIENT_ID` and `ZOHO_CLIENT_SECRET` are empty, the app automatically enters **Mock Mode** — serving a beautiful built-in product catalog and simulating all Zoho API responses.

---

## 🏛 Zoho Commerce OAuth Setup

1. Log in to the [Zoho Developer Console](https://api-console.zoho.com/)
2. Create a **Self Client** or **Web App** OAuth application
3. Add the following **Scopes**:
   ```
   ZohoCommerce.products.READ
   ZohoCommerce.products.UPDATE
   ZohoCommerce.settings.READ
   ```
4. Set the **Redirect URI** to:
   ```
   http://localhost:3000/api/zoho/callback
   ```
5. Copy your **Client ID** and **Client Secret** into `.env`
6. Click **Connect Zoho** on the Dashboard to authorize

---

## 🤖 Pollinations AI Setup

**No API key required.** Pollinations AI is completely free and open to use.

The app calls:
```
https://image.pollinations.ai/p/{encoded-prompt}?width=1024&height=768&model=flux&nologo=true
```

The **Flux** model is used by default for its superior interior rendering quality, realistic lighting, and photographic detail.

---

## 🔌 API Endpoints

### Uploads
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/upload-room` | Upload a room background image |

### Zoho Commerce
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/zoho/connect` | Initiate OAuth authorization flow |
| `GET` | `/api/zoho/callback` | OAuth redirect callback handler |
| `GET` | `/api/zoho/status` | Check connection status + org details |
| `POST` | `/api/zoho/disconnect` | Revoke stored tokens |
| `GET` | `/api/zoho/products` | Fetch product catalog |
| `POST` | `/api/zoho/upload-render` | Push a render to a Zoho product |

### AI Generation
| Method | Path | Description |
|---|---|---|
| `POST` | `/api/ai/generate-room` | Initiate new AI render pipeline |
| `POST` | `/api/ai/regenerate` | Generate a variation with new seed |
| `GET` | `/api/ai/logs/:sessionId` | Poll real-time pipeline step logs |

---

## 🎨 AI Generation Pipeline

Each render passes through 7 sequential stages:

```
PREPROCESSING  →  Resize uploaded room to 1024×768
EXTRACTION     →  Remove white/light background from product image
ANALYSIS       →  Pixel-level room brightness + perspective geometry
PLACEMENT      →  Calculate furniture x/y/scale for floor plane
PROMPTING      →  Assemble photorealistic interior style prompt
GENERATION     →  Call Pollinations AI (Flux model) for scene backdrop
COMPOSITING    →  Layer: background + shadows + furniture (perspective-aligned)
FINALIZATION   →  Save PNG to /storage/generated/, return URL
```

Progress is streamed live to the **AI Generation Logs** panel in the studio.

---

## 🧪 Running Tests

```bash
npm test
```

Tests use Node.js's built-in native test runner (`node:test`) — no extra test libraries required.

**Test coverage includes:**
- Prompt generation across all 5 interior styles
- Fallback behavior for unknown styles / missing data
- Placement engine for all furniture categories
- Room analyzer graceful error handling
- Pollinations client retry + failure behavior
- Filesystem write permissions for all storage directories

---

## 🛠 Troubleshooting

### `canvas` native build fails on macOS

```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
npm install canvas
```

### `canvas` native build fails on Ubuntu/Debian

```bash
sudo apt-get install -y build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
npm install canvas
```

### `sharp` build issues

```bash
npm rebuild sharp
```

### Port already in use

Change `PORT` in `.env`:
```
PORT=3001
```

### Pollinations AI returns empty image

- Check internet connectivity
- Pollinations may have brief rate limits — the client auto-retries 3 times with exponential backoff
- Try regenerating with a different seed

### Zoho OAuth Redirect Mismatch

Ensure the redirect URI in your Zoho Developer Console **exactly matches**:
```
http://localhost:3000/api/zoho/callback
```

---

## 📸 Supported Interior Styles

| Style | Description |
|---|---|
| **Scandinavian** | Light oak, linen, hygge minimalism, bright natural light |
| **Modern** | Clean lines, polished stone, recessed lighting, open-plan |
| **Industrial** | Exposed brick, matte black, concrete floors, warehouse aesthetic |
| **Bohemian** | Rattan, earth tones, plants, woven rugs, layered textiles |
| **Traditional** | Mahogany, brass, crown moldings, fireplace warmth |

---

## 📐 Supported Room Types

- Living Room
- Bedroom
- Dining Room
- Office Space

---

## 🗂 Local File Storage

All files are stored locally — no cloud dependencies:

| Path | Contents |
|---|---|
| `/storage/uploads/` | Uploaded room images |
| `/storage/generated/` | Final AI composite renders |
| `/storage/temp/` | Intermediate processing files (auto-cleaned after 2h) |
| `/storage/zoho-tokens.json` | Encrypted OAuth tokens |
| `/public/assets/products/` | Auto-generated transparent catalog PNG assets |

---

## 📄 License

MIT License — free to use and modify.

---

*Built with ❤ using Node.js, Express, Pollinations AI, Sharp, and Canvas*
