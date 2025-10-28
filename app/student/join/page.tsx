'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import Link from 'next/link';

export default function JoinClassPage() {
  const { profile } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const supabase = createClient();

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Find class by code
      const { data: classData, error: classError } = await supabase
        .from('classes')
        .select('*')
        .eq('code', code.toUpperCase())
        .single();

      if (classError || !classData) {
        throw new Error('Class not found. Please check the code and try again.');
      }

      // Check if already enrolled
      const { data: existing } = await supabase
        .from('class_members')
        .select('*')
        .eq('class_id', classData.id)
        .eq('user_id', profile?.id)
        .single();

      if (existing) {
        throw new Error('You are already enrolled in this class.');
      }

      // Enroll student
      const { error: enrollError } = await supabase.from('class_members').insert({
        class_id: classData.id,
        user_id: profile?.id,
        role_in_class: 'student',
      });

      if (enrollError) throw enrollError;

      router.push(`/student/classes/${classData.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to join class');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['student']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Link href="/student" className="text-blue-600 hover:text-blue-700">
              ← Back to Dashboard
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Join a Class</h1>

            {error && (
              <div className="mb-4 p-4 bg-red-50 text-red-800 rounded-md text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleJoinClass} className="space-y-6">
              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700">
                  Class Code
                </label>
                <input
                  type="text"
                  id="code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 font-mono text-lg text-center"
                  placeholder="Enter class code"
                  maxLength={10}
                />
                <p className="mt-2 text-sm text-gray-500">
                  Ask your teacher for the class code
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={loading || !code}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Joining...' : 'Join Class'}
                </button>
                <Link
                  href="/student"
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
