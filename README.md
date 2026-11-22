# Findora — Campus Lost and Found Portal

Individual full-stack web technology project. HTML5/CSS3/ES6 frontend, Express REST API, MongoDB/Mongoose, JWT authentication, role-based authorization, claim workflow, optional photo upload, responsive dashboards, keyword/category/location/type filters and **custom feature: date sorting**.

## Setup (Node.js 20+ and MongoDB required)

1. `npm install`
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (12+ characters).
3. Start MongoDB locally or use MongoDB Atlas. For Atlas use the full Atlas connection string in `MONGODB_URI` and configure network access.
4. `npm run seed` (inserts 12 example items and optional admin account; demo student is seeded for sample ownership)
5. `npm start` then visit http://localhost:5000
6. `npm test` runs 9 lightweight API tests; these are not a substitute for integration testing against MongoDB.

Demo seed user: `demo.student@example.edu` / `DemoPassword123!` (development only; change/remove before public deployment). Never deploy with known sample credentials or publish `.env`.

## Main API endpoints

| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/me | User |
| GET | /api/items | Public |
| GET | /api/items/:id | Public |
| POST | /api/items | User (multipart form) |
| PUT | /api/items/:id | Owner/admin |
| PATCH | /api/items/:id/status | Owner/admin |
| DELETE | /api/items/:id | Owner/admin |
| POST | /api/claims | User, not owner |
| GET | /api/claims | Related user/admin |
| PATCH | /api/claims/:id | Listing owner/admin |
| GET | /api/dashboard | User |
| GET | /api/admin/stats | Admin |

Claim approval resolves the item and rejects competing pending claims. The owner cannot claim their own item. Image files: PNG/JPEG/WEBP, max 2 MB.

## Postman
Import `postman/Findora.postman_collection.json`. Set `baseUrl` if deployed. Execute sequentially; register test account once, or change its email on repeat runs. Collection checks HTTP statuses; capture screenshots of requests and responses as evidence. To test actual claim submission/approval, create a second account, log in, submit a claim on another user's item, then log in as owner and approve/reject it. Save evidence.

## Deployment
Deploy Node web service on an approved platform (e.g. Render) with build command `npm install`, start command `npm start`, environment variables `MONGODB_URI` and `JWT_SECRET`, and `PORT` provided by host. Use MongoDB Atlas for persistence. **Important:** local disk uploads are ephemeral on many cloud platforms; configure durable object storage for production images or disable uploads. This starter stores uploaded files locally. Use HTTPS and remove demo credentials. Deployment is not completed by this archive.

## Security and limitations
JWT tokens expire after 12 hours; frontend keeps token in sessionStorage (logout clears it). Passwords hashed with bcrypt. Routes enforce ownership/admin checks; basic auth rate limiting, request validation and helmet headers are included. This is an academic baseline, not a production security audit. For production add stronger upload content inspection, persistent rate-limit store, audit logs, password reset/email verification, CSRF strategy if switching to cookies, and durable image storage. Public item API is capped at 100 records; add pagination for larger datasets. Approval/status transitions are not transactional under concurrent requests.

## Submission checklist
- [ ] Push repository to GitHub and verify history
- [ ] Deploy app and verify live MongoDB persistence
- [ ] Capture home, register/login, item report, search, dashboard, admin, claims screenshots
- [ ] Run Postman cases, save evidence including claim approval and unauthorized requests
- [ ] Transfer report draft into official Sai University report template
- [ ] Include GitHub URL, live URL, screenshots, testing evidence and AI-use disclosure
- [ ] Prepare to explain and modify your own code in viva

## AI-use disclosure
Initial source code, documentation, test collection and report draft were generated with AI assistance. Student must review, test, adapt and disclose assistance according to course policy.
