# Career Guidance & Employment Integration Platform — Full Prototype (Client-only)

This is a working client-only prototype using Firebase (Authentication, Firestore, Storage).
It implements:
- User roles: admin, institute, student, company
- Email-password registration with email verification (Firebase Auth)
- Institution/faculty/course management (Admin + Institute)
- Student course application with rules (max 2 per institution; qualification check)
- Admission process (Admin/Institute can publish admissions; single selection enforced)
- Job posting by companies and automatic job matching based on student's profile

IMPORTANT (security & production notes):
- This prototype performs logic on the client. In production, move admission/job matching logic to Cloud Functions or server-side to prevent abuse.
- Add appropriate Firestore Security Rules before deploying to Firebase.

## Quick run (local)

1. Install dependencies:
```bash
npm install
```

2. Start the app:
```bash
npm start
```

3. Firebase setup:
- The repository already includes `src/firebase.js` with your provided config.
- You must enable Email/Password sign-in in Firebase Auth and create Firestore database (in test mode for quick start).
- For file uploads (transcripts), enable Firebase Storage and set appropriate rules.

## Folder structure (src)
- components/   -> shared UI components (Navbar, PrivateRoute)
- pages/        -> Admin, Institute, Student, Company pages and auth pages
- services/     -> Firebase wrappers and business logic (apply, admit, match)

## Notes for submission
- Push this repo to GitHub (public) and host the app (Vercel/Netlify/Firebase Hosting).
- Provide a demo account for Admin/Institute/Company/Student when submitting.

