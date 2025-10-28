-- Function to get grade distribution for a class
CREATE OR REPLACE FUNCTION get_class_grade_distribution(
  p_class_id UUID
)
RETURNS TABLE (
  grade_range TEXT,
  count BIGINT
) AS $$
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

-- Function to get assignment statistics
CREATE OR REPLACE FUNCTION get_assignment_stats(
  p_assignment_id UUID
)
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

-- Function to get teacher dashboard stats
CREATE OR REPLACE FUNCTION get_teacher_dashboard_stats(
  p_teacher_id UUID
)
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

-- Function to get student dashboard stats
CREATE OR REPLACE FUNCTION get_student_dashboard_stats(
  p_student_id UUID
)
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

-- Function to get admin dashboard stats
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
