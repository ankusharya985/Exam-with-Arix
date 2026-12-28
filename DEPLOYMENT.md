# Exam with Arix — deployment

## Website
Enable GitHub Pages: repository Settings → Pages → Deploy from a branch → main → /(root).
Website: https://ankusharya985.github.io/Exam-with-Arix/
Admin: https://ankusharya985.github.io/Exam-with-Arix/admin.html

## Firebase one-time deployment
The student UI and secure scoring function are in this repository. Firebase Functions must be deployed once from a computer with Node.js 20+ and Firebase CLI installed.

1. In Firebase Console, select project exam-with-arix. Cloud Functions deployment requires the project to be on the Blaze plan (billing enabled). Review Google's current pricing and set budget alerts before enabling billing.
2. Install Firebase CLI: npm install -g firebase-tools
3. In the repository folder run:
   firebase login
   firebase use exam-with-arix
   firebase deploy --only functions,firestore:rules
4. In Firebase Console → Firestore → Rules, confirm the rules from firestore.rules are published if you do not deploy rules from CLI.
5. Ensure Authentication → Sign-in method → Email/Password is enabled.

## Admin workflow
Open /admin.html, sign in with the admin account, create a test, add questions/options/correct choices, then publish. Do not share the admin login.

## Student workflow
Create a student account, open a published test, answer MCQs, and submit before the timer ends. The callable function grades answers on the server; answer keys are never sent to student browsers. Scores appear in the public leaderboard.

## Notes
- Do not put service-account keys or private credentials in this repository.
- Firestore rules identify the admin UID configured for this project.
- The Firebase callable function must be deployed before quiz submission works.
- GitHub Pages hosting is static; Firebase provides authentication, database, and scoring.
