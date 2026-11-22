# Findora — Campus Lost and Found Portal

**Student:** [Name / roll number]  
**Course:** Web Technology and Internet Programming  
**Institution:** Sai University  
**Submission deadline:** 30 November 2026

> **Important:** This is a content draft, NOT the official Sai University prescribed report layout. Transfer it into the supplied university template before submission.

## 1. Objectives
Create a responsive full-stack portal for lost/found reports, searching, claims, recovery tracking and administration.

## 2. System design
Browser (HTML/CSS/ES6 modules) → Fetch API → Express routes/middleware → Mongoose → MongoDB. JWT bearer authentication; roles: user and admin.

## 3. Database design
User: name, email, hashed password, role. Item: name, category, description, location, date, type, image, status, owner. Claim: item, claimant, message, status. Claims have a unique compound index on item + claimant.

## 4. Implementation
Home lists recent reports with filters; users register/login and create, update or remove their own listings; other users submit claims; listing owner or admin reviews claims; approved claims mark items resolved. Admin sees counts and can manage listings. Custom feature: date sorting, newest/oldest.

## 5. Screenshots (insert real screenshots)
- [ ] Home and mobile layout
- [ ] Registration/login
- [ ] Report form
- [ ] Search and date sort
- [ ] My dashboard
- [ ] Claim submission and owner approval/rejection
- [ ] Admin dashboard
- [ ] Deployed URL in browser

## 6. Testing
Attach Postman request/response screenshots and test results for at least 8 cases: registration, login, create, list, retrieve, update, invalid create, unauthorized access. Also demonstrate claim creation/approval/rejection with two different accounts. Record actual results, not assumed results.

## 7. Deployment
Hosting platform: [fill in]. Deployment URL: [fill in]. Database provider: [fill in]. Deployment verification: [fill in]. GitHub repository: [fill in].

## 8. Results
[After running the application, document actual working features and any unresolved issues.]

## 9. Conclusion
The project demonstrates full-stack CRUD, authentication, role-based access, MongoDB integration, API testing and a user-facing claims workflow. Describe observed outcomes after testing.

## 10. References
Node.js documentation; Express documentation; MongoDB/Mongoose documentation; MDN Web Docs; Postman documentation.

## 11. AI assistance disclosure
AI was used to draft initial code, documentation, API test collection and report outline. I reviewed, tested and modified the work as required by course policy. [Adjust to reflect actual student work.]
