# Classroom Assignment Portal

A comprehensive classroom assignment management system built with Next.js and Supabase, featuring role-based access control for students, teachers, and administrators.

## Features

- **Role-Based Access Control**: Three roles (Student, Teacher, Admin) with appropriate permissions
- **Assignment Management**: Create, view, and manage assignments with deadlines
- **Submission System**: Support for link and file submissions
- **Grading System**: Teachers can grade submissions with scores and feedback
- **Comments**: Threaded comments on submissions for feedback loops
- **Analytics**: Grade distribution and performance metrics
- **Late Submission Tracking**: Automatic detection and flagging of late submissions
- **Class Management**: Create and manage classes with enrollment codes

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Authentication, Storage)
- **Authentication**: Supabase Auth with JWT
- **Database**: PostgreSQL with Row Level Security
- **Validation**: Zod

## Prerequisites

- Node.js 18+
- A Supabase account and project

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd classroom-portal
npm install
```

### 2. Set Up Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be fully set up

### 3. Run Database Migrations

In your Supabase project dashboard:

1. Go to the **SQL Editor**
2. Run the following SQL files in order:
   - First: `supabase/schema.sql` (creates tables and basic functions)
   - Second: `supabase/rls-policies.sql` (sets up Row Level Security)
   - Third: `supabase/analytics-functions.sql` (adds analytics functions)

### 4. Configure Environment Variables

1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```

2. Fill in your Supabase credentials in `.env.local`:
   - Find your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Supabase Dashboard > Settings > API
   - Find your `SUPABASE_SERVICE_ROLE_KEY` in the same location (keep this secret!)

### 5. Set Up Storage (Optional)

If you want file upload functionality:

1. Go to Supabase Dashboard > Storage
2. Create a new bucket called `submissions`
3. Set the bucket to **public** or configure appropriate policies

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
classroom-portal/
├── app/                      # Next.js app directory
│   ├── (auth)/              # Auth routes (login, register)
│   ├── (dashboard)/         # Protected dashboard routes
│   │   ├── student/         # Student pages
│   │   ├── teacher/         # Teacher pages
│   │   └── admin/           # Admin pages
│   ├── api/                 # API routes
│   └── layout.tsx           # Root layout
├── components/              # React components
├── lib/
│   ├── supabase/           # Supabase client utilities
│   ├── types/              # TypeScript types
│   └── utils/              # Helper functions
├── supabase/               # Database schema and migrations
└── public/                 # Static assets
```

## User Roles

### Student
- View enrolled classes
- View and submit assignments
- Track submission status and grades
- Comment on submissions

### Teacher
- Create and manage classes
- Create and manage assignments
- Grade student submissions
- View class analytics and grade distributions
- Add students to classes via enrollment codes

### Admin
- Manage all users (view, update roles)
- Manage all classes
- View system-wide analytics
- Override permissions

## Key Features Implementation

### Authentication
- Email/password authentication via Supabase Auth
- Automatic profile creation on signup
- JWT-based sessions
- Protected routes with middleware

### Authorization
- Row Level Security (RLS) policies enforce access control
- Students can only access their own submissions
- Teachers can only manage their own classes
- Admins have global access

### Submissions
- Support for URL links or file uploads
- Automatic late detection based on due dates
- Resubmission support before grading
- Status tracking (draft, submitted, late, graded)

### Analytics
- Grade distribution by class
- Assignment statistics (average score, submission count)
- Dashboard metrics for each role
- Performance tracking

## Development

### Build for Production

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the repository in Vercel
3. Add your environment variables
4. Deploy

### Environment Variables for Production

Make sure to set these in your deployment platform:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `NEXT_PUBLIC_APP_URL` (your production URL)

## Security Considerations

- All sensitive operations are protected by RLS policies
- Service role key should never be exposed to the client
- File uploads are validated server-side
- CORS and rate limiting should be configured in production
- All inputs are validated with Zod schemas

## Future Enhancements

- Email notifications for assignment updates
- Mobile responsive design improvements
- Bulk grading interface
- Assignment templates
- Grade export functionality
- Real-time collaboration features
- Advanced analytics and reporting

## License

ISC

## Support

For issues and questions, please create an issue in the repository.
