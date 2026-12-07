# LabLend

LabLend is an equipment borrowing system for a college Institute of Computing. It helps students find and request lab equipment, while lab administrators manage inventory and borrowing requests.

## Users and features

- **Students** can sign up, browse and search equipment, filter by category, request available items, view their borrowing history, edit pending requests, and cancel pending requests.
- **Administrators** can manage equipment and categories, review and approve or reject requests, mark approved items as returned, and view borrowing summaries.
- Both roles sign in with Supabase Auth. New accounts are assigned the `student` role by default.

## Data model

The database has four main tables:

- **`profiles`** stores each user's name and role. Its `id` references `auth.users.id`.
- **`categories`** stores equipment categories. A category can have many equipment items.
- **`equipment`** stores inventory and its status. `category_id` references `categories.id`.
- **`borrow_requests`** stores borrowing history and request details. `student_id` references `profiles.id`, and `equipment_id` references `equipment.id`. A student and an equipment item can each be associated with many requests over time.

The `supabase/schema.sql` script creates these tables, relationships, signup profile trigger, Data API grants, row-level security policies, and sample inventory. For an existing project with these tables but permission errors, run `supabase/data_api_grants.sql` once; RLS continues to control which rows and actions are allowed.

## Run locally

### Requirements

- Node.js and npm
- A Supabase project

### Setup

1. In the Supabase SQL Editor, run `supabase/schema.sql` once for a new project. For an existing database, use the applicable `supabase/step*.sql` migrations instead of rerunning the base schema.
2. Copy `.env.local.example` to `.env.local` in the project root. If `.env.local` already exists, keep it and update its values rather than overwriting it.
3. Set the required environment variables in `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   ```

   Get these values from your Supabase project. The key can be the **publishable** key or the legacy **anon** key. Never use a `service_role` or secret key in this app.
4. Install dependencies and start the development server:

   ```powershell
   npm install
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

Run the checks before deploying:

```powershell
npm run lint
npm run build
```

### Make a user an administrator

New users are students. Register the account you control through `/signup`, confirm its email if requested, then run `supabase/create_admin_profile.sql` once in the Supabase SQL Editor. That script promotes `admin@gmail.com` to admin and stops with an error if that account has not registered. Only use this address if you control its inbox; otherwise update the email in the script to your own account.

The script does not create an Auth account or set its password. Use a unique, strong password during signup, and never let users choose or update their own role from the app.

## Push changes to GitHub

This repository already has an `origin` remote and uses the `main` branch. From the project root in the VS Code terminal:

1. Check what will be committed:

   ```powershell
   git status
   ```

2. Stage the changes, then check the staged files. `.env.local` is ignored by Git and must not be committed:

   ```powershell
   git add .
   git status
   ```

3. Commit and push:

   ```powershell
   git commit -m "Improve UI and add admin setup"
   git push origin main
   ```

If GitHub asks you to authenticate, follow the sign-in prompt in your browser or VS Code.

## Deploy on Vercel

**Live production site:** [https://it-415-lablend-hf8n.vercel.app](https://it-415-lablend-hf8n.vercel.app)

1. Push the project to GitHub using the steps above.
2. Sign in to [Vercel](https://vercel.com), choose **Add New → Project**, and import the `JOHNRAYABOGADOR/IT415-LABLEND` GitHub repository.
3. Keep the detected **Next.js** framework and the repository root as the project root, then open the project's environment-variable settings before deploying.
4. Add these variables using the same values as `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   Add them for the environments you use (at least **Production**; also add **Preview** and **Development** if needed). Use only the Supabase publishable or anon key, never a secret or `service_role` key.
5. Deploy the project. After changing environment variables later, redeploy so the new values are applied.
6. In Supabase, open **Authentication → URL Configuration**. Set the **Site URL** to your Vercel deployment URL and add the Vercel URL to the allowed redirect URLs. Keep `http://localhost:3000/**` allowed for local testing.
7. Open the deployed site and test signup, email confirmation (if enabled), login, and the equipment page.

The Supabase database schema and policies must be installed in the same Supabase project whose URL and key are configured in Vercel.
