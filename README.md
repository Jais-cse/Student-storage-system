# Student File Storage System

A full-stack cloud-native app to learn AWS fundamentals:
**Compute · Storage · Database · IAM · Networking · Monitoring**

## Project layout

```
student-file-storage/
├── frontend/               # HTML + CSS + Vanilla JS (open index.html in browser)
│   ├── index.html          # Login page
│   ├── dashboard.html      # File manager UI
│   ├── css/styles.css
│   └── js/
│       ├── auth.js         # Token helpers + API fetch wrapper
│       └── dashboard.js    # Upload / download / delete logic
│
├── backend/                # Node.js + Express API server
│   ├── server.js           # Entry point
│   ├── config/aws.js       # AWS SDK clients
│   ├── routes/
│   │   ├── files.js        # /api/files CRUD
│   │   └── auth.js         # /api/auth/me
│   ├── services/
│   │   ├── s3Service.js    # S3 upload / presigned URL / delete
│   │   └── dynamoService.js# DynamoDB put / query / delete
│   ├── middleware/
│   │   ├── verifyToken.js  # Cognito JWT verification
│   │   └── errorHandler.js
│   ├── .env.example        # Copy to .env and fill in values
│   └── package.json
│
└── infrastructure/
    └── cloudformation.yaml # One-click AWS stack (S3 + DynamoDB + Cognito + IAM)
```

---

## Quick start (local development)

### 1. Prerequisites
- Node.js 18+ (`node -v`)
- An AWS account with credentials configured (`aws configure`)
- AWS CLI installed (optional but helpful)

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your real values:

```
AWS_REGION=us-east-1
S3_BUCKET_NAME=student-files-yourname-123
DYNAMO_TABLE_NAME=student-files
COGNITO_USER_POOL_ID=us-east-1_XXXXXXXX
COGNITO_CLIENT_ID=your_app_client_id
ALLOWED_ORIGIN=http://localhost:8080
PORT=3000
```

### 4. Deploy AWS infrastructure (first time only)

```bash
aws cloudformation deploy \
  --template-file ../infrastructure/cloudformation.yaml \
  --stack-name student-file-storage \
  --capabilities CAPABILITY_NAMED_IAM
```

This creates your S3 bucket, DynamoDB table, Cognito User Pool, and IAM role in one command.
Copy the **Outputs** (BucketName, TableName, UserPoolId, UserPoolClientId) into your `.env`.

### 5. Start the backend

```bash
npm run dev      # uses nodemon for auto-reload
# or
npm start
```

Server runs at **http://localhost:3000**

### 6. Open the frontend

Open `frontend/index.html` in your browser, or serve it with any static server:

```bash
npx serve ../frontend -p 8080
# then open http://localhost:8080
```

---

## Wiring up Cognito auth

The auth stubs in `frontend/index.html` show where to add Cognito calls.
Choose one of these approaches:

### Option A — Cognito Hosted UI (simplest)
Redirect users to Cognito's managed login page:
```js
window.location.href =
  `https://YOUR_DOMAIN.auth.us-east-1.amazoncognito.com/login` +
  `?client_id=${CLIENT_ID}&response_type=token&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
```
Cognito returns the `id_token` in the URL hash on redirect. Parse it with:
```js
const token = new URLSearchParams(window.location.hash.slice(1)).get("id_token");
saveToken(token);
```

### Option B — Direct API (USER_PASSWORD_AUTH)
Call Cognito's `InitiateAuth` endpoint directly from the browser:
```js
const res = await fetch("https://cognito-idp.us-east-1.amazonaws.com/", {
  method: "POST",
  headers: {
    "Content-Type": "application/x-amz-json-1.1",
    "X-Amz-Target": "AWSCognitoIdentityProviderService.InitiateAuth"
  },
  body: JSON.stringify({
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: "YOUR_CLIENT_ID",
    AuthParameters: { USERNAME: email, PASSWORD: password }
  })
});
const data = await res.json();
saveToken(data.AuthenticationResult.IdToken);
```

### Option C — Amplify JS (recommended for production)
```bash
npm install aws-amplify
```
```js
import { Amplify, Auth } from "aws-amplify";
Amplify.configure({ Auth: { region: "us-east-1", userPoolId: "...", userPoolWebClientId: "..." } });
const user = await Auth.signIn(email, password);
const token = user.signInUserSession.idToken.jwtToken;
saveToken(token);
```

---

## API endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET  | /health | — | Health check |
| GET  | /api/auth/me | ✅ | Current user info |
| GET  | /api/files | ✅ | List your files |
| POST | /api/files/upload | ✅ | Upload a file (multipart/form-data, field: `file`) |
| GET  | /api/files/download/:fileId | ✅ | Get presigned download URL |
| DELETE | /api/files/:fileId | ✅ | Delete file from S3 + DynamoDB |

Pass the Cognito `id_token` as: `Authorization: Bearer <token>`

---

## Deploying to AWS EC2

```bash
# On your EC2 instance (Amazon Linux 2023):
sudo yum install -y nodejs git
git clone https://github.com/YOU/student-file-storage.git
cd student-file-storage/backend
npm install
cp .env.example .env   # edit with prod values; AWS keys NOT needed — use IAM role
npm start

# Or run as a system service with PM2:
npm install -g pm2
pm2 start server.js --name student-files
pm2 startup && pm2 save
```

---

## AWS Cloud concepts covered

| Concept | Service | Where used |
|---------|---------|------------|
| Compute | EC2 | Hosts Node.js backend |
| Object storage | S3 | File uploads, presigned downloads |
| NoSQL database | DynamoDB | File metadata |
| Identity & auth | Cognito + IAM | User login, EC2 service role |
| Networking | VPC + ALB + CloudFront | Routing, HTTPS, CDN |
| Monitoring | CloudWatch | Logs, metrics, alarms |
