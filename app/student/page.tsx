'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/lib/hooks/useAuth';
import Link from 'next/link';

export default function StudentDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    if (profile) {
      fetchDashboardData();
    }
  }, [profile]);

  const fetchDashboardData = async () => {
    try {
      // Fetch student stats
      const { data: statsData } = await supabase
        .rpc('get_student_dashboard_stats', { p_student_id: profile?.id });

      if (statsData && statsData.length > 0) {
        setStats(statsData[0]);
      }

      // Fetch enrolled classes
      const { data: classesData } = await supabase
        .from('class_members')
        .select('*, classes(*)')
        .eq('user_id', profile?.id);

      setClasses(classesData?.map((cm: any) => cm.classes) || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['student']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Student Dashboard</h1>
            <Link
              href="/student/join"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Join Class
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Enrolled Classes</div>
                  <div className="mt-2 text-3xl font-bold text-blue-600">{stats?.total_classes || 0}</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Pending Assignments</div>
                  <div className="mt-2 text-3xl font-bold text-yellow-600">{stats?.pending_assignments || 0}</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Graded Assignments</div>
                  <div className="mt-2 text-3xl font-bold text-green-600">{stats?.graded_assignments || 0}</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Average Score</div>
                  <div className="mt-2 text-3xl font-bold text-purple-600">
                    {stats?.average_score ? `${stats.average_score}%` : 'N/A'}
                  </div>
                </div>
              </div>

              {/* My Classes */}
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">My Classes</h2>
                </div>
                <div className="p-6">
                  {classes.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-gray-500">You are not enrolled in any classes yet.</p>
                      <p className="text-sm text-gray-400 mt-2">Ask your teacher for a class code to join.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {classes.map((cls) => (
                        <Link
                          key={cls.id}
                          href={`/student/classes/${cls.id}`}
                          className="block p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg hover:shadow-md transition"
                        >
                          <h3 className="text-lg font-semibold text-gray-900 mb-2">{cls.title}</h3>
                          <p className="text-sm text-gray-600 mb-4">{cls.description || 'No description'}</p>
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-mono text-gray-500">Code: {cls.code}</span>
                            <span className="text-sm text-blue-600 font-medium">View →</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
