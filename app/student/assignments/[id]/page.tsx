'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import Link from 'next/link';

export default function StudentAssignmentDetailPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [assignment, setAssignment] = useState<any>(null);
  const [submission, setSubmission] = useState<any>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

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

      // Fetch student's submission
      const { data: submissionData } = await supabase
        .from('submissions')
        .select('*')
        .eq('assignment_id', id)
        .eq('student_id', profile?.id)
        .single();

      if (submissionData) {
        setSubmission(submissionData);
        setLinkUrl(submissionData.link_url || '');
      }
    } catch (error) {
      console.error('Error fetching assignment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      // Check if assignment is past due
      const now = new Date();
      const dueDate = new Date(assignment.due_at);
      const isLate = now > dueDate;

      if (submission) {
        // Update existing submission
        const { error } = await supabase
          .from('submissions')
          .update({
            link_url: linkUrl,
            submitted_at: new Date().toISOString(),
            is_late: isLate,
            status: isLate ? 'late' : 'submitted',
          })
          .eq('id', submission.id);

        if (error) throw error;
      } else {
        // Create new submission
        const { error } = await supabase.from('submissions').insert({
          assignment_id: id,
          student_id: profile?.id,
          link_url: linkUrl,
          submitted_at: new Date().toISOString(),
          is_late: isLate,
          status: isLate ? 'late' : 'submitted',
        });

        if (error) throw error;
      }

      setSuccess('Submission saved successfully!');
      setTimeout(() => {
        router.push(`/student/classes/${assignment.class_id}`);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to submit assignment');
    } finally {
      setSubmitting(false);
    }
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

  if (!assignment) {
    return (
      <ProtectedRoute allowedRoles={['student']}>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <div className="max-w-7xl mx-auto px-4 py-8">
            <p className="text-red-600">Assignment not found</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const now = new Date();
  const dueDate = new Date(assignment.due_at);
  const isPastDue = now > dueDate;
  const canSubmit = submission?.status !== 'graded';

  return (
    <ProtectedRoute allowedRoles={['student']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Link
              href={`/student/classes/${assignment.class_id}`}
              className="text-blue-600 hover:text-blue-700"
            >
              ← Back to Class
            </Link>
          </div>

          {/* Assignment Details */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-900">{assignment.title}</h1>
            <div className="mt-4 flex gap-4 text-sm">
              <span className="text-gray-500">Class: {assignment.classes?.title}</span>
              <span className={`font-medium ${isPastDue ? 'text-red-600' : 'text-gray-500'}`}>
                Due: {dueDate.toLocaleString()}
              </span>
              <span className="text-gray-500">Max Score: {assignment.max_score}</span>
            </div>
            {isPastDue && (
              <div className="mt-4 p-3 bg-red-50 text-red-800 rounded-md text-sm">
                This assignment is past due. Late submissions may be penalized.
              </div>
            )}
          </div>

          {/* Assignment Description */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Description</h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-wrap">{assignment.description}</p>
            </div>
          </div>

          {/* Graded Submission View */}
          {submission?.status === 'graded' && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Grade</h2>
              <div className="flex items-center gap-4">
                <div className="text-4xl font-bold text-blue-600">
                  {submission.score}/{assignment.max_score}
                </div>
                <div className="text-gray-600">
                  ({Math.round((submission.score / assignment.max_score) * 100)}%)
                </div>
              </div>
              {submission.feedback && (
                <div className="mt-4">
                  <h3 className="font-medium text-gray-900 mb-2">Feedback:</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{submission.feedback}</p>
                </div>
              )}
            </div>
          )}

          {/* Submission Form */}
          {canSubmit && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                {submission ? 'Update Submission' : 'Submit Assignment'}
              </h2>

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

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="linkUrl" className="block text-sm font-medium text-gray-700">
                    Submission Link (GitHub, Google Drive, etc.)
                  </label>
                  <input
                    type="url"
                    id="linkUrl"
                    required
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="https://..."
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Provide a link to your submission (GitHub repository, Google Drive, etc.)
                  </p>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? 'Submitting...' : submission ? 'Update Submission' : 'Submit Assignment'}
                  </button>
                  <Link
                    href={`/student/classes/${assignment.class_id}`}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition"
                  >
                    Cancel
                  </Link>
                </div>
              </form>

              {submission && submission.submitted_at && (
                <div className="mt-4 text-sm text-gray-600">
                  Last submitted: {new Date(submission.submitted_at).toLocaleString()}
                </div>
              )}
            </div>
          )}

          {/* View Only (Already Graded) */}
          {!canSubmit && submission?.link_url && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Submission</h2>
              <div className="space-y-2">
                <div>
                  <span className="text-sm font-medium text-gray-700">Submission Link:</span>
                  <a
                    href={submission.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 text-blue-600 hover:text-blue-700 underline"
                  >
                    {submission.link_url}
                  </a>
                </div>
                <div className="text-sm text-gray-600">
                  Submitted: {new Date(submission.submitted_at).toLocaleString()}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
