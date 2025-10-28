'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import Link from 'next/link';

export default function StudentClassDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [classData, setClassData] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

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
        .select('*, profiles!classes_teacher_id_fkey(name)')
        .eq('id', id)
        .single();

      if (classError) throw classError;
      setClassData(cls);

      // Fetch assignments with submission status
      const { data: assignmentsData } = await supabase
        .from('assignments')
        .select(`
          *,
          submissions(id, status, score, submitted_at)
        `)
        .eq('class_id', id)
        .order('due_at', { ascending: true });

      // Filter to only include student's own submissions
      const assignmentsWithStatus = assignmentsData?.map((assignment) => ({
        ...assignment,
        mySubmission: assignment.submissions?.find(
          (sub: any) => sub.student_id === profile?.id
        ) || null,
      }));

      setAssignments(assignmentsWithStatus || []);
    } catch (error) {
      console.error('Error fetching class data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAssignmentStatus = (assignment: any) => {
    const now = new Date();
    const dueDate = new Date(assignment.due_at);
    const submission = assignment.mySubmission;

    if (submission) {
      if (submission.status === 'graded') {
        return { label: 'Graded', color: 'bg-green-100 text-green-800' };
      }
      if (submission.status === 'late') {
        return { label: 'Late', color: 'bg-orange-100 text-orange-800' };
      }
      return { label: 'Submitted', color: 'bg-blue-100 text-blue-800' };
    }

    if (now > dueDate) {
      return { label: 'Overdue', color: 'bg-red-100 text-red-800' };
    }

    return { label: 'Pending', color: 'bg-yellow-100 text-yellow-800' };
  };

  if (loading) {
    return (
      <ProtectedRoute allowedRoles={['student']}>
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
      <ProtectedRoute allowedRoles={['student']}>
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
    <ProtectedRoute allowedRoles={['student']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Link href="/student" className="text-blue-600 hover:text-blue-700">
              ← Back to My Classes
            </Link>
          </div>

          {/* Class Header */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-900">{classData.title}</h1>
            <p className="text-gray-600 mt-2">{classData.description}</p>
            <div className="mt-4 flex gap-4 text-sm">
              <span className="text-gray-500">
                Teacher: {classData.profiles?.name}
              </span>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-mono">
                {classData.code}
              </span>
            </div>
          </div>

          {/* Assignments */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Assignments</h2>
            </div>
            <div className="p-6">
              {assignments.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">No assignments yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {assignments.map((assignment) => {
                    const status = getAssignmentStatus(assignment);
                    return (
                      <Link
                        key={assignment.id}
                        href={`/student/assignments/${assignment.id}`}
                        className="block p-4 border border-gray-200 rounded-lg hover:shadow-md transition"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                              {assignment.description}
                            </p>
                            <div className="mt-2 flex gap-4 text-sm text-gray-500">
                              <span>Due: {new Date(assignment.due_at).toLocaleDateString()}</span>
                              <span>Max Score: {assignment.max_score}</span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${status.color}`}>
                              {status.label}
                            </span>
                            {assignment.mySubmission?.status === 'graded' && (
                              <div className="mt-2 text-right">
                                <span className="text-lg font-bold text-blue-600">
                                  {assignment.mySubmission.score}/{assignment.max_score}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
