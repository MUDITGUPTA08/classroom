'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import Link from 'next/link';

export default function TeacherClassDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [classData, setClassData] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    if (id) {
      fetchClassData();
    }
  }, [id]);

  const fetchClassData = async () => {
    try {
      // Fetch class details
      const { data: cls, error: classError } = await supabase
        .from('classes')
        .select('*')
        .eq('id', id)
        .single();

      if (classError) throw classError;
      setClassData(cls);

      // Fetch assignments
      const { data: assignmentsData } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', id)
        .order('due_at', { ascending: true });

      setAssignments(assignmentsData || []);

      // Fetch enrolled students
      const { data: membersData } = await supabase
        .from('class_members')
        .select('*, profiles(*)')
        .eq('class_id', id)
        .eq('role_in_class', 'student');

      setStudents(membersData?.map((m: any) => m.profiles) || []);
    } catch (error) {
      console.error('Error fetching class data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async () => {
    if (!confirm('Are you sure you want to delete this class? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase.from('classes').delete().eq('id', id);
      if (error) throw error;
      router.push('/teacher');
    } catch (error) {
      console.error('Error deleting class:', error);
      alert('Failed to delete class');
    }
  };

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={['teacher']}>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!classData) {
    return (
      <ProtectedRoute allowedRoles={['teacher']}>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="max-w-7xl mx-auto px-4 py-8">
            <p className="text-red-600">Class not found</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Link href="/teacher" className="text-blue-600 hover:text-blue-700">
              ← Back to Dashboard
            </Link>
          </div>

          {/* Class Header */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{classData.title}</h1>
                <p className="text-gray-600 mt-2">{classData.description}</p>
                <div className="mt-4 flex gap-4">
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-mono">
                    Code: {classData.code}
                  </span>
                  <span className="text-sm text-gray-500">
                    {students.length} {students.length === 1 ? 'Student' : 'Students'}
                  </span>
                </div>
              </div>
              <button
                onClick={handleDeleteClass}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition"
              >
                Delete Class
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Assignments Section */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                  <h2 className="text-xl font-semibold text-gray-900">Assignments</h2>
                  <Link
                    href={`/teacher/classes/${id}/assignments/create`}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition text-sm"
                  >
                    Create Assignment
                  </Link>
                </div>
                <div className="p-6">
                  {assignments.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-gray-500">No assignments yet</p>
                      <Link
                        href={`/teacher/classes/${id}/assignments/create`}
                        className="inline-block mt-4 text-blue-600 hover:text-blue-700"
                      >
                        Create your first assignment
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {assignments.map((assignment) => (
                        <Link
                          key={assignment.id}
                          href={`/teacher/assignments/${assignment.id}`}
                          className="block p-4 border border-gray-200 rounded-lg hover:shadow-md transition"
                        >
                          <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                            {assignment.description}
                          </p>
                          <div className="mt-2 flex justify-between items-center text-sm">
                            <span className="text-gray-500">
                              Due: {new Date(assignment.due_at).toLocaleDateString()}
                            </span>
                            <span className="text-blue-600">View →</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Students Section */}
            <div>
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Students</h2>
                </div>
                <div className="p-6">
                  {students.length === 0 ? (
                    <p className="text-gray-500 text-sm">No students enrolled yet</p>
                  ) : (
                    <ul className="space-y-3">
                      {students.map((student) => (
                        <li key={student.id} className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-medium text-sm">
                              {student.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{student.name}</p>
                            <p className="text-xs text-gray-500">{student.email}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
