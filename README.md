# PathoPredict — Full-Stack AI Disease Decision-Support Platform

> [!WARNING]
> **Medical Disclaimer**: This platform is an educational decision-support project and does not constitute a medical diagnostic tool. Do not use this application for actual clinical self-diagnosis or medical decision-making.

PathoPredict is a full-stack, enterprise-grade AI Disease Decision-Support platform. The system integrates a dynamic React frontend, a secure Express backend, a high-performance Python FastAPI machine learning microservice, and a PostgreSQL database. It evaluates clinical symptom profiles against multiple machine learning classifiers, calculates Explainable AI (XAI) feature contributions, and exposes administrative telemetry control dashboards.

---

## 🚀 Live Deployments (Portfolio Links)

*   **Production Application**: [https://pathopredict.vercel.app](https://pathopredict.vercel.app)
*   **Backend API Service**: [https://pathopredict-backend.onrender.com](https://pathopredict-backend.onrender.com)
*   **FastAPI ML Engine**: [https://pathopredict-ml.onrender.com](https://pathopredict-ml.onrender.com)

---

## 🛠 Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Shadcn UI, Recharts, jsPDF, Axios, React Router |
| **Backend** | Node.js, Express, TypeScript, Passport.js, JWT (Access/Refresh), Bcrypt, Express Rate Limiter, Helmet |
| **Database** | PostgreSQL, Prisma ORM (pooled connections) |
| **ML Engine** | Python 3.12, FastAPI, Scikit-learn, Pandas, Joblib, Uvicorn |
| **Integrations**| Resend API (verification/reset emails), Google Cloud Console OAuth 2.0 |
| **DevOps** | Docker, Docker Compose, Nginx (client routing proxy), GitHub Actions CI, Neon DB |

---

## 💡 Key Architectural Features

### 🧠 Multi-Model Classifier Engine
*   Trains **4 classifiers** synchronously: Random Forest, Decision Tree, Support Vector Machine (SVM), and Naive Bayes.
*   Enforces 100% reproducible results across separate training builds using locked random seeds on synthetic dataset vectors (4,000 samples).
*   Dynamically evaluates Accuracy, F1-Score, Precision, Recall, Confusion Matrices, and micro-averaged ROC Curves.

### 🔍 Explainable AI (XAI)
*   Calculates local feature contribution percentages for symptom profiles utilizing probability perturbation.
*   Evaluates active symptom weights by toggling values to zero and analyzing output probability drops, preventing heavy explainability wrapper overhead.

### 🔄 Dynamic Model Retraining
*   Synchronously extracts fresh symptom-disease connection matrices from PostgreSQL, transmits them in the body of a secure REST payload to the FastAPI container, trains new `.joblib` models on the fly, and logs the metrics inside the database `ModelMetrics` table.

### 🛡 Hardened Security
*   **CSRF Protection**: Employs strict, cookie-based session parameters (`httpOnly: true`) with automated `sameSite` policies. Uses `sameSite: 'strict'` locally to block CSRF exploits, and upgrades to `sameSite: 'none'` and `secure: true` in production for cross-domain Vercel-to-Render session transfers.
*   **Google OAuth 2.0**: Implements passport-based redirect flows to map Google logins to local user credentials, with dev mock fallbacks.
*   **Resend Mail Service**: Generates email verification logs and forgot/reset password links using actual API dispatch actions.

---

## 📦 System Directory Architecture

```
/ai-disease-prediction
├── README.md
├── render.yaml (Infrastructure-as-Code Blueprint spec for Render)
├── docker-compose.yml (Local database & services orchestrator)
├── .github/workflows/ci-cd.yml (Typecheck & test build action workflow)
├── /prisma
│   ├── schema.prisma (User, Symptom, Disease, Prediction, ModelMetrics models)
│   └── seed.ts (18 diseases, 31 symptoms, and environment-driven Admin seed)
├── /ml-service
│   ├── Dockerfile
│   ├── train.py (locked-seed training, metric calculations, and ROC coordinates)
│   └── main.py (FastAPI inference engine and dynamic retrain listener)
├── /backend
│   ├── Dockerfile
│   ├── src/controllers (auth, prediction, and admin controller modules)
│   ├── src/utils/passport.ts (Google OAuth passport strategy)
│   └── src/utils/jwt.ts (secure Access/Refresh cookie options)
└── /frontend
    ├── Dockerfile
    ├── nginx.conf (static production Nginx routing)
    └── src/pages (Dashboard, AdminPanel charts, and History tables)
```

---

## 🛠 Setup & Running Locally

Refer to the individual service folders for setup details, or run the entire stack locally using Docker Compose:
```bash
docker-compose up --build
```
*Access frontend at `http://localhost:8080`, backend at `http://localhost:5000`, and ML engine at `http://localhost:8000`.*
