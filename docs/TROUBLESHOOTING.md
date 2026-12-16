# Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Email link says expired or goes to login | Template not using `/auth/confirm`, or the link was used twice | Check Auth > Email Templates ([DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)); request a new link |
| Stuck on "Waiting for approval" | Not approved yet | An administrator approves on the Administration page |
| "No manual (user) staging found" on upload | The `.rml` has only machine staging, or was not saved | Stage in G3, save, select the saved file |
| "does not match this study's length" | `.rml` from a different study | Use the study named on the exercise |
| Drill images do not show | Images not uploaded to this Supabase project | Run `pipeline/upload_images.py` |
| "This page couldn't load. A server error occurred" when submitting a quiz, lesson or practical | The server role has no permission on the tables (newer Supabase projects do not grant them automatically). Vercel > project > Logs shows `Could not save your attempt: permission denied for table ...` | Run `supabase/migrations/20261216000400_grant_service_role.sql` in Supabase SQL Editor |
| Any other server error page | See the exact message in Vercel > project > Logs (filter by the page path, level Error) | Match it against this table |
| Pages show "is not set (see .env.example)" | Missing environment variable | Add it in Vercel or `.env.local`, then redeploy |
