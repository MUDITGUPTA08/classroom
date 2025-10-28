'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import Link from 'next/link';

export default function TeacherGradeSubmissionPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [submission, setSubmission] = useState<any>(null);
  const [assignment, setAssignment] = useState<any>(null);
  const [score, setScore] = useState<number>(0);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    if (id) {
      fetchSubmissionData();
    }
  }, [id]);

  const fetchSubmissionData = async () => {
    try {
      // Fetch submission with student and assignment details
      const { data: submissionData, error: submissionError } = await supabase
        .from('submissions')
        .select(`
          *,
          profiles(name, email),
          assignments(*, classes(title))
        `)
        .eq('id', id)
        .single();

      if (submissionError) throw submissionError;
      setSubmission(submissionData);
      setAssignment(submissionData.assignments);
      setScore(submissionData.score || 0);
      setFeedback(submissionData.feedback || '');
    } catch (error) {
      console.error('Error fetching submission data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      if (score < 0 || score > assignment.max_score) {
        throw new Error(`Score must be between 0 and ${assignment.max_score}`);
      }

      const { error } = await supabase
        .from('submissions')
        .update({
          score,
          feedback,
          status: 'graded',
          graded_at: new Date().toISOString(),
          graded_by: profile?.id,
        })
        .eq('id', id);

      if (error) throw error;

      setSuccess('Grade saved successfully!');
      setTimeout(() => {
        router.push(`/teacher/assignments/${assignment.id}`);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to save grade');
    } finally {
      setSaving(false);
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

  if (!submission || !assignment) {
    return (
      <ProtectedRoute allowedRoles={['teacher']}>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="max-w-7xl mx-auto px-4 py-8">
            <p className="text-red-600">Submission not found</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['teacher']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Link
              href={`/teacher/assignments/${assignment.id}`}
              className="text-blue-600 hover:text-blue-700"
            >
              ← Back to Assignment
            </Link>
          </div>

          {/* Student & Assignment Info */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Grade Submission</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-700">Student:</span>
                <span className="ml-2 text-gray-900">{submission.profiles?.name}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Email:</span>
                <span className="ml-2 text-gray-900">{submission.profiles?.email}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Assignment:</span>
                <span className="ml-2 text-gray-900">{assignment.title}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Class:</span>
                <span className="ml-2 text-gray-900">{assignment.classes?.title}</span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Submitted:</span>
                <span className="ml-2 text-gray-900">
                  {submission.submitted_at
                    ? new Date(submission.submitted_at).toLocaleString()
                    : 'Not submitted'}
                </span>
              </div>
              <div>
                <span className="font-medium text-gray-700">Status:</span>
                <span
                  className={`ml-2 px-2 py-1 rounded text-xs font-medium ${
                    submission.status === 'graded'
                      ? 'bg-green-100 text-green-800'
                      : submission.status === 'late'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {submission.status}
                </span>
              </div>
            </div>
          </div>

          {/* Submission Content */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Submission</h2>
            {submission.link_url ? (
              <div>
                <p className="text-sm text-gray-700 mb-2">Submission Link:</p>
                <a
                  href={submission.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 underline break-all"
                >
                  {submission.link_url}
                </a>
              </div>
            ) : (
              <p className="text-gray-500">No submission content</p>
            )}
          </div>

          {/* Grading Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Grade</h2>

            {error && (
              <div className="mb-4 p-4 bg-red-50 text-red-800 rounded-md text-sm">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 p-4 bg-green-50 text-green-800 rounded-md text-sm">
                {success}
              </div>
            )}

            <form onSubmit={handleGrade} className="space-y-6">
              <div>
                <label htmlFor="score" className="block text-sm font-medium text-gray-700">
                  Score (out of {assignment.max_score})
                </label>
                <input
                  type="number"
                  id="score"
                  required
                  min="0"
                  max={assignment.max_score}
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label htmlFor="feedback" className="block text-sm font-medium text-gray-700">
                  Feedback
                </label>
                <textarea
                  id="feedback"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={6}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Provide feedback for the student..."
                />
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving...' : 'Save Grade'}
                </button>
                <Link
                  href={`/teacher/assignments/${assignment.id}`}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition"
                >
                  Cancel
                </Link>
              </div>
            </form>

            {submission.status === 'graded' && submission.graded_at && (
              <div className="mt-4 text-sm text-gray-600">
                Last graded: {new Date(submission.graded_at).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
