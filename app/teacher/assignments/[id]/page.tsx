'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function TeacherAssignmentDetailPage() {
  const { id } = useParams();
  const [assignment, setAssignment] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (id) {
      fetchAssignmentData();
    }
  }, [id]);

  const fetchAssignmentData = async () => {
    try {
      // Fetch assignment details
      const { data: assignmentData, error: assignmentError } = await supabase
        .from('assignments')
        .select('*, classes(title, code)')
        .eq('id', id)
        .single();

      if (assignmentError) throw assignmentError;
      setAssignment(assignmentData);

      // Fetch submissions
      const { data: submissionsData } = await supabase
        .from('submissions')
        .select('*, profiles(name, email)')
        .eq('assignment_id', id)
        .order('submitted_at', { ascending: false });

      setSubmissions(submissionsData || []);

      // Fetch stats
      const { data: statsData } = await supabase
        .rpc('get_assignment_stats', { p_assignment_id: id });

      if (statsData && statsData.length > 0) {
        setStats(statsData[0]);
      }
    } catch (error) {
      console.error('Error fetching assignment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (submission: any) => {
    if (submission.status === 'graded') {
      return 'bg-green-100 text-green-800';
    } else if (submission.status === 'late') {
      return 'bg-orange-100 text-orange-800';
    } else if (submission.status === 'submitted') {
      return 'bg-blue-100 text-blue-800';
    }
    return 'bg-gray-100 text-gray-800';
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

  if (!assignment) {
    return (
      <ProtectedRoute allowedRoles={['teacher']}>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="max-w-7xl mx-auto px-4 py-8">
            <p className="text-red-600">Assignment not found</p>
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
            <Link href={`/teacher/classes/${assignment.class_id}`} className="text-blue-600 hover:text-blue-700">
              ← Back to Class
            </Link>
          </div>

          {/* Assignment Header */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{assignment.title}</h1>
                <p className="text-gray-600 mt-2">{assignment.description}</p>
                <div className="mt-4 flex gap-4 text-sm">
                  <span className="text-gray-500">
                    Class: {assignment.classes?.title}
                  </span>
                  <span className="text-gray-500">
                    Due: {new Date(assignment.due_at).toLocaleString()}
                  </span>
                  <span className="text-gray-500">
                    Max Score: {assignment.max_score}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm font-medium text-gray-500">Total Submissions</div>
                <div className="mt-2 text-3xl font-bold text-blue-600">{stats.total_submissions || 0}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm font-medium text-gray-500">Graded</div>
                <div className="mt-2 text-3xl font-bold text-green-600">{stats.graded_count || 0}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm font-medium text-gray-500">Pending</div>
                <div className="mt-2 text-3xl font-bold text-yellow-600">{stats.pending_count || 0}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm font-medium text-gray-500">Average Score</div>
                <div className="mt-2 text-3xl font-bold text-purple-600">
                  {stats.average_score ? `${stats.average_score}%` : 'N/A'}
                </div>
              </div>
            </div>
          )}

          {/* Submissions */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Submissions</h2>
            </div>
            <div className="p-6">
              {submissions.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">No submissions yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {submissions.map((submission) => (
                    <Link
                      key={submission.id}
                      href={`/teacher/submissions/${submission.id}`}
                      className="block p-4 border border-gray-200 rounded-lg hover:shadow-md transition"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{submission.profiles?.name}</h3>
                          <p className="text-sm text-gray-600">{submission.profiles?.email}</p>
                          <div className="mt-2 text-sm text-gray-500">
                            {submission.submitted_at ? (
                              <span>Submitted: {new Date(submission.submitted_at).toLocaleString()}</span>
                            ) : (
                              <span>Not submitted</span>
                            )}
                          </div>
                        </div>
                        <div className="ml-4 text-right">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(submission)}`}>
                            {submission.status}
                          </span>
                          {submission.status === 'graded' && submission.score !== null && (
                            <div className="mt-2">
                              <span className="text-lg font-bold text-blue-600">
                                {submission.score}/{assignment.max_score}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
