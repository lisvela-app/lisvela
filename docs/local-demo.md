# Local demo

Run `npm ci` and `npm run dev`, then open http://localhost:5173/demo.html.

1. Import the sample To Do list.
2. Create an invitation and open it in a second tab.
3. Accept as the second demo account and update a task in either tab.

This demo uses local PostgreSQL with simulated accounts. It does not connect to Microsoft or Supabase, and its data resets when the server stops. The standalone `/showcase/` demo uses browser storage and simulates sharing.

Run `npm run verify:db` to verify local RLS, invitations, repeated imports and version checks.
