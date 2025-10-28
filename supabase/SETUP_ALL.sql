-- ============================================
-- CLASSROOM PORTAL - COMPLETE DATABASE SETUP
-- This file is IDEMPOTENT - Safe to run multiple times
-- It will overwrite any previous setup completely
-- ============================================

-- Step 1: Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Step 2: Drop existing policies first (to avoid conflicts)
DROP POLICY IF EXISTS "Anyone can view profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their classes" ON classes;
DROP POLICY IF EXISTS "Teachers and admins can create classes" ON classes;
DROP POLICY IF EXISTS "Teachers can update own classes" ON classes;
DROP POLICY IF EXISTS "Teachers can delete own classes" ON classes;
DROP POLICY IF EXISTS "Users can view class members" ON class_members;
DROP POLICY IF EXISTS "Teachers can add class members" ON class_members;
DROP POLICY IF EXISTS "Teachers can remove class members" ON class_members;
DROP POLICY IF EXISTS "Users can view class assignments" ON assignments;
DROP POLICY IF EXISTS "Teachers can create assignments" ON assignments;
DROP POLICY IF EXISTS "Teachers can update assignments" ON assignments;
DROP POLICY IF EXISTS "Teachers can delete assignments" ON assignments;
DROP POLICY IF EXISTS "Users can view relevant submissions" ON submissions;
DROP POLICY IF EXISTS "Students can create submissions" ON submissions;
DROP POLICY IF EXISTS "Students can update own submissions" ON submissions;
DROP POLICY IF EXISTS "Teachers can grade submissions" ON submissions;
DROP POLICY IF EXISTS "Users can view relevant comments" ON comments;
DROP POLICY IF EXISTS "Users can create comments" ON comments;
DROP POLICY IF EXISTS "Users can update own comments" ON comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON comments;

-- Step 3: Create custom types (only if they don't exist)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('student', 'teacher', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE submission_status AS ENUM ('draft', 'submitted', 'graded', 'late');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Step 4: Create tables (IF NOT EXISTS to avoid errors)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role user_role DEFAULT 'student' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  teacher_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role_in_class user_role NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_id, user_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  due_at TIMESTAMPTZ NOT NULL,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  attachments JSONB,
  max_score INTEGER DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  link_url TEXT,
  files JSONB,
  submitted_at TIMESTAMPTZ,
  status submission_status DEFAULT 'draft' NOT NULL,
  is_late BOOLEAN DEFAULT FALSE,
  score INTEGER,
  feedback TEXT,
  graded_at TIMESTAMPTZ,
  graded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(assignment_id, student_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 5: Create indexes (IF NOT EXISTS to avoid errors)
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_class_members_class ON class_members(class_id);
CREATE INDEX IF NOT EXISTS idx_class_members_user ON class_members(user_id);
CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due ON assignments(due_at);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_comments_submission ON comments(submission_id);

-- Step 6: Drop existing triggers (to allow recreation)
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_classes_updated_at ON classes;
DROP TRIGGER IF EXISTS update_assignments_updated_at ON assignments;
DROP TRIGGER IF EXISTS update_submissions_updated_at ON submissions;
DROP TRIGGER IF EXISTS update_comments_updated_at ON comments;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS check_late_submission ON submissions;

-- Step 7: Create/Replace trigger functions
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 8: Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON assignments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON submissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Step 9: Create/Replace profile creation function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'student')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Step 10: Create/Replace late submission detection function
CREATE OR REPLACE FUNCTION check_submission_late()
RETURNS TRIGGER AS $$
DECLARE
  assignment_due_date TIMESTAMPTZ;
BEGIN
  IF NEW.submitted_at IS NOT NULL THEN
    SELECT due_at INTO assignment_due_date
    FROM assignments
    WHERE id = NEW.assignment_id;

    IF NEW.submitted_at > assignment_due_date THEN
      NEW.is_late = TRUE;
      IF NEW.status = 'draft' THEN
        NEW.status = 'late';
      END IF;
    ELSIF NEW.status = 'draft' THEN
      NEW.status = 'submitted';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_late_submission BEFORE INSERT OR UPDATE ON submissions
  FOR EACH ROW EXECUTE FUNCTION check_submission_late();

-- Step 11: Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- Step 12: RLS Policies for PROFILES
CREATE POLICY "Anyone can view profiles"
  ON profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Step 13: RLS Policies for CLASSES
CREATE POLICY "Users can view their classes"
  ON classes FOR SELECT
  USING (
    auth.uid() = teacher_id OR
    EXISTS (
      SELECT 1 FROM class_members
      WHERE class_members.class_id = classes.id
      AND class_members.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers and admins can create classes"
  ON classes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role IN ('teacher', 'admin')
    )
  );

CREATE POLICY "Teachers can update own classes"
  ON classes FOR UPDATE
  USING (
    auth.uid() = teacher_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers can delete own classes"
  ON classes FOR DELETE
  USING (
    auth.uid() = teacher_id OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Step 14: RLS Policies for CLASS_MEMBERS
CREATE POLICY "Users can view class members"
  ON class_members FOR SELECT
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = class_members.class_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM class_members cm
      WHERE cm.class_id = class_members.class_id
      AND cm.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers can add class members"
  ON class_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = class_members.class_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers can remove class members"
  ON class_members FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = class_members.class_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Step 15: RLS Policies for ASSIGNMENTS
CREATE POLICY "Users can view class assignments"
  ON assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = assignments.class_id
      AND (
        classes.teacher_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM class_members
          WHERE class_members.class_id = classes.id
          AND class_members.user_id = auth.uid()
        )
      )
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers can create assignments"
  ON assignments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = assignments.class_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers can update assignments"
  ON assignments FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = assignments.class_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Teachers can delete assignments"
  ON assignments FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM classes
      WHERE classes.id = assignments.class_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Step 16: RLS Policies for SUBMISSIONS
CREATE POLICY "Users can view relevant submissions"
  ON submissions FOR SELECT
  USING (
    student_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM assignments
      JOIN classes ON classes.id = assignments.class_id
      WHERE assignments.id = submissions.assignment_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Students can create submissions"
  ON submissions FOR INSERT
  WITH CHECK (
    student_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM assignments
      JOIN classes ON classes.id = assignments.class_id
      JOIN class_members ON class_members.class_id = classes.id
      WHERE assignments.id = submissions.assignment_id
      AND class_members.user_id = auth.uid()
    )
  );

CREATE POLICY "Students can update own submissions"
  ON submissions FOR UPDATE
  USING (
    student_id = auth.uid() AND status IN ('draft', 'submitted')
  );

CREATE POLICY "Teachers can grade submissions"
  ON submissions FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM assignments
      JOIN classes ON classes.id = assignments.class_id
      WHERE assignments.id = submissions.assignment_id
      AND classes.teacher_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Step 17: RLS Policies for COMMENTS
CREATE POLICY "Users can view relevant comments"
  ON comments FOR SELECT
  USING (
    author_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM submissions
      WHERE submissions.id = comments.submission_id
      AND (
        submissions.student_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM assignments
          JOIN classes ON classes.id = assignments.class_id
          WHERE assignments.id = submissions.assignment_id
          AND classes.teacher_id = auth.uid()
        )
      )
    ) OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can create comments"
  ON comments FOR INSERT
  WITH CHECK (
    author_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM submissions
      WHERE submissions.id = comments.submission_id
      AND (
        submissions.student_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM assignments
          JOIN classes ON classes.id = assignments.class_id
          WHERE assignments.id = submissions.assignment_id
          AND classes.teacher_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE
  USING (author_id = auth.uid());

CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE
  USING (author_id = auth.uid());

-- Step 18: Create/Replace Analytics Functions
CREATE OR REPLACE FUNCTION get_class_grade_distribution(p_class_id UUID)
RETURNS TABLE (grade_range TEXT, count BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT
    CASE
      WHEN s.score >= 90 THEN 'A (90-100)'
      WHEN s.score >= 80 THEN 'B (80-89)'
      WHEN s.score >= 70 THEN 'C (70-79)'
      WHEN s.score >= 60 THEN 'D (60-69)'
      ELSE 'F (0-59)'
    END as grade_range,
    COUNT(*)::BIGINT as count
  FROM submissions s
  JOIN assignments a ON a.id = s.assignment_id
  WHERE a.class_id = p_class_id
    AND s.status = 'graded'
    AND s.score IS NOT NULL
  GROUP BY grade_range
  ORDER BY grade_range;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_assignment_stats(p_assignment_id UUID)
RETURNS TABLE (
  total_submissions BIGINT,
  graded_count BIGINT,
  pending_count BIGINT,
  average_score NUMERIC,
  late_submissions BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_submissions,
    COUNT(*) FILTER (WHERE status = 'graded')::BIGINT as graded_count,
    COUNT(*) FILTER (WHERE status IN ('submitted', 'late'))::BIGINT as pending_count,
    ROUND(AVG(score) FILTER (WHERE score IS NOT NULL), 2) as average_score,
    COUNT(*) FILTER (WHERE is_late = true)::BIGINT as late_submissions
  FROM submissions
  WHERE assignment_id = p_assignment_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_teacher_dashboard_stats(p_teacher_id UUID)
RETURNS TABLE (
  total_classes BIGINT,
  total_assignments BIGINT,
  pending_submissions BIGINT,
  total_students BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::BIGINT FROM classes WHERE teacher_id = p_teacher_id) as total_classes,
    (SELECT COUNT(*)::BIGINT FROM assignments a
     JOIN classes c ON c.id = a.class_id
     WHERE c.teacher_id = p_teacher_id) as total_assignments,
    (SELECT COUNT(*)::BIGINT FROM submissions s
     JOIN assignments a ON a.id = s.assignment_id
     JOIN classes c ON c.id = a.class_id
     WHERE c.teacher_id = p_teacher_id
     AND s.status IN ('submitted', 'late')) as pending_submissions,
    (SELECT COUNT(DISTINCT cm.user_id)::BIGINT FROM class_members cm
     JOIN classes c ON c.id = cm.class_id
     WHERE c.teacher_id = p_teacher_id
     AND cm.role_in_class = 'student') as total_students;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_student_dashboard_stats(p_student_id UUID)
RETURNS TABLE (
  total_classes BIGINT,
  pending_assignments BIGINT,
  submitted_assignments BIGINT,
  graded_assignments BIGINT,
  average_score NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::BIGINT FROM class_members
     WHERE user_id = p_student_id
     AND role_in_class = 'student') as total_classes,
    (SELECT COUNT(*)::BIGINT FROM assignments a
     JOIN class_members cm ON cm.class_id = a.class_id
     LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = p_student_id
     WHERE cm.user_id = p_student_id
     AND (s.id IS NULL OR s.status = 'draft')
     AND a.due_at > NOW()) as pending_assignments,
    (SELECT COUNT(*)::BIGINT FROM submissions
     WHERE student_id = p_student_id
     AND status IN ('submitted', 'late')) as submitted_assignments,
    (SELECT COUNT(*)::BIGINT FROM submissions
     WHERE student_id = p_student_id
     AND status = 'graded') as graded_assignments,
    (SELECT ROUND(AVG(score) FILTER (WHERE score IS NOT NULL), 2)
     FROM submissions
     WHERE student_id = p_student_id
     AND status = 'graded') as average_score;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_admin_dashboard_stats()
RETURNS TABLE (
  total_users BIGINT,
  total_students BIGINT,
  total_teachers BIGINT,
  total_classes BIGINT,
  total_assignments BIGINT,
  total_submissions BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::BIGINT FROM profiles) as total_users,
    (SELECT COUNT(*)::BIGINT FROM profiles WHERE role = 'student') as total_students,
    (SELECT COUNT(*)::BIGINT FROM profiles WHERE role = 'teacher') as total_teachers,
    (SELECT COUNT(*)::BIGINT FROM classes) as total_classes,
    (SELECT COUNT(*)::BIGINT FROM assignments) as total_assignments,
    (SELECT COUNT(*)::BIGINT FROM submissions) as total_submissions;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SETUP COMPLETE! ✅
-- ============================================
-- This script is IDEMPOTENT - you can run it multiple times
-- It will cleanly overwrite any previous setup
--
-- Your database now has:
-- ✅ All tables created
-- ✅ All indexes optimized
-- ✅ All triggers active
-- ✅ All RLS policies enforced
-- ✅ All analytics functions ready
--
-- You can now use the application!
-- Test by registering a teacher and student.
-- ============================================
