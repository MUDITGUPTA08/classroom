# Quick Start Guide - Fix CSS & Database

## ✅ FIXES APPLIED

### 1. CSS Fixed
- ✅ Installed `@tailwindcss/postcss` package
- ✅ Updated `postcss.config.mjs` to use new plugin
- ✅ Updated `globals.css` to use Tailwind CSS 4 syntax (`@import "tailwindcss"`)

### 2. Database Setup Ready
- ✅ Created `SETUP_ALL.sql` - Single file with complete database setup

---

## 🚀 STEPS TO GET RUNNING

### Step 1: Setup Database (2 minutes)

1. Go to your Supabase Dashboard:
   **https://supabase.com/dashboard/project/jjyxxxojwyhotnabijep**

2. Click on **"SQL Editor"** in the left sidebar

3. Click **"New Query"**

4. Copy the ENTIRE contents of this file:
   ```
   supabase/SETUP_ALL.sql
   ```

5. Paste it into the SQL Editor

6. Click **"Run"** (or press Ctrl+Enter)

7. Wait for "Success. No rows returned" message

**✅ Database is now ready!**

---

### Step 2: Start the App

```bash
cd classroom-portal
npm run dev
```

---

### Step 3: Test It!

1. **Open browser:** http://localhost:3000

2. **Register a Teacher:**
   - Click "Register"
   - Name: "John Teacher"
   - Email: "teacher@test.com"
   - Password: "password123"
   - Role: Teacher
   - Click "Create account"

3. **Create a Class:**
   - Click "Create Class"
   - Title: "Computer Science 101"
   - Click "Generate" for class code (e.g., "ABC123")
   - Description: "Intro to programming"
   - Click "Create Class"
   - **📝 COPY THE CLASS CODE!**

4. **Create an Assignment:**
   - Click on your class
   - Click "Create Assignment"
   - Title: "Homework 1"
   - Description: "Write a hello world program"
   - Due Date: Tomorrow
   - Max Score: 100
   - Click "Create Assignment"

5. **Register a Student (open incognito/new browser):**
   - Go to http://localhost:3000
   - Click "Register"
   - Name: "Jane Student"
   - Email: "student@test.com"
   - Password: "password123"
   - Role: Student
   - Click "Create account"

6. **Join the Class:**
   - Click "Join Class"
   - Enter the class code from step 3
   - Click "Join Class"

7. **Submit Assignment:**
   - Click on "Computer Science 101"
   - Click on "Homework 1"
   - Enter a link: "https://github.com/student/homework1"
   - Click "Submit Assignment"

8. **Grade the Assignment (back to teacher account):**
   - Click on the class
   - Click on "Homework 1"
   - Click on student's submission
   - Score: 95
   - Feedback: "Great work!"
   - Click "Save Grade"

9. **Check Grade (student account):**
   - Refresh student dashboard
   - See the grade!

---

## 🎉 SUCCESS!

You now have:
- ✅ Working CSS with Tailwind
- ✅ Complete database with all tables
- ✅ Working authentication
- ✅ Role-based dashboards
- ✅ Full assignment workflow

---

## 🐛 Troubleshooting

### CSS not loading?
```bash
# Clear Next.js cache
cd classroom-portal
rm -rf .next
npm run dev
```

### Database errors?
- Make sure you ran the ENTIRE `SETUP_ALL.sql` file
- Check Supabase SQL Editor for error messages
- Verify you're connected to the correct project

### Can't register?
- Check browser console for errors (F12)
- Verify `.env.local` has correct Supabase URL and key

### Port already in use?
```bash
# Kill process on port 3000 (Windows)
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Then restart
npm run dev
```

---

## 📚 What's Next?

- ✅ System is fully functional
- Add admin user management pages
- Add file upload support
- Add pagination for large lists
- Add search functionality

Check `IMPLEMENTATION_COMPLETE.md` for full feature list!

---

**Need Help?**
- Check `README.md` for detailed setup
- Check `PROJECT_STATUS.md` for development roadmap
- All SQL is in `supabase/` folder
