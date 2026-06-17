# ExperimentHub — Growth Experiment Tracker

ExperimentHub is a polished, modern web application built for growth architects, performance marketers, and content creators. It enables teams to design, track, and analyze growth experiments (A/B tests) for creatives, hooks, captions, and audience segments. 

The application is integrated with **NVIDIA NIM Llama 3.1 70B** to generate high-converting copy variants and compile qualitative growth audit reports directly from your test records.

---

## 🚀 Key Features

### 1. Growth Dashboard
* **Dynamic Stat Cards**: Calculates Total, Active, and Completed tests, along with the Average Conversion Uplift.
* **Uplift Trend Chart**: An interactive bar chart displaying conversion rate margins across completed experiments using Recharts.
* **Best Performer Spotlight**: Automatically highlights the completed experiment that yielded the highest relative variant conversion rate uplift.

### 2. Interactive Timeline & Variant Analysis
* **Timeline Feed**: A scrollable history feed of all experiments with live search and filter controls (by status and experiment type).
* **Performance Marketing Stats**: Tracks **Spend**, **Cost Per Click (CPC)**, and **Cost Per Acquisition (CPA)** for each variant.
* **Rigorous A/B Testing Mathematics**: Employs a Z-test utilizing the **Abramowitz & Stegun approximation** to determine statistical confidence and significance percentage rather than simple rule-of-thumb thresholds.
* **Live Metric Editor**: Update variant impressions, clicks, conversions, and spend on the fly. Calculations for CTR, Conversion Rates, Relative Uplift, CPC, CPA, Winner, and Statistical Confidence adjust in real-time.
* **Administrative Controls**: Duplicate experiments with one click, export all records to a Sheets-compatible CSV, or delete experiments.

### 3. NVIDIA NIM Llama 3.1 AI Copilot
* **AI Copy Suggestions**: Input an experiment hypothesis, click **Suggest Variants**, and Llama 3.1 will suggest optimized A/B creative/hook variant names. Click any suggestion to instantly auto-populate the form.
* **AI Strategic Audit**: Packages database records (impressions, CTRs, conversion rates, spend, CPC, CPA, relative uplifts, and category breakdowns) and prompts Llama 3.1 70B to generate a professional performance marketing audit report.

### 4. Automated Insights
* **Win Rates & Confidence Trends**: Aggregates general statistics regarding Variant B win rates and statistical confidence distribution.
* **Category Breakdown Table**: Groups experiments by type (Hook, Thumbnail, Caption, Audience) and shows their average conversion rates and uplift metrics.

---

## 🛠️ Tech Stack

* **Framework**: Next.js 15 (App Router, Server Actions, React 19)
* **Language**: TypeScript
* **Database**: SQLite (utilizing Node 24's native `node:sqlite` `DatabaseSync` for compilation-free build safety and maximum performance)
* **Database Optimization**: Concurrency protected using **WAL (Write-Ahead Logging)** mode and configured busy timeouts to avoid parallel build locks.
* **Styling**: TailwindCSS v4 with shadcn/ui components
* **Charts**: Recharts
* **AI Services**: NVIDIA NIM API (`meta/llama-3.1-70b-instruct`)

---

## ⚙️ Getting Started

### Prerequisites
* **Node.js**: Version 24+ (required for native `node:sqlite`)
* **NVIDIA API Key**: Obtain a NIM API key from [build.nvidia.com](https://build.nvidia.com/).

### Installation
1. **Clone the repository**:
   ```bash
   git clone https://github.com/armano11/Experimenthub.git
   cd Experimenthub
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env.local` file in the root directory:
   ```env
   NVIDIA_API_KEY=your_nvidia_api_key_here
   ```

4. **Run the Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) to view the app. The database will automatically initialize and seed with 10 demo experiments on initial startup.

5. **Build for Production**:
   ```bash
   npm run build
   ```

---

## 📁 Project Structure

```text
├── app/
│   ├── api/
│   │   ├── ai/
│   │   │   ├── analyze-experiments/route.ts  # Generates Llama 3.1 marketing audit
│   │   │   └── generate-variants/route.ts    # Generates variant name suggestions
│   │   ├── dashboard/route.ts               # Fetches aggregated statistics
│   ├── experiments/
│   │   ├── ExperimentsClient.tsx            # Main interactive timeline Client view
│   │   └── page.tsx                         # Timeline entrypoint (forces dynamic)
│   ├── insights/page.tsx                    # Insights dashboard and AI Copilot Audit
│   ├── globals.css                          # Global styles with Tailwind v4 theme
│   └── layout.tsx                           # Global layout and navigation header
├── components/
│   ├── ui/                                  # Styled design system primitives
│   └── navbar.tsx                           # Top navigation component
├── lib/
│   ├── ai.ts                                # NVIDIA NIM Llama 3.1 fetch client
│   ├── db.ts                                # SQLite database connection configuration
│   ├── queries.ts                           # Database queries and auto-seeding logic
│   ├── types.ts                             # Shared TypeScript typings
│   └── utils.ts                             # Styling helper classes
├── .gitignore                               # Secure exclusions (env, db, cache)
├── package.json
└── tailwind.config.ts
```

---

## 🔒 Security Note
* Local database files (`experiments.db`, `experiments.db-wal`, `experiments.db-shm`) and environment files (`.env`, `.env.local`) are excluded from Git tracking via `.gitignore` to prevent data leakage and keep your private key secure.
