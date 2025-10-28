'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navbar from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch admin stats
      const { data: statsData } = await supabase.rpc('get_admin_dashboard_stats');

      if (statsData && statsData.length > 0) {
        setStats(statsData[0]);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : (
            <>
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Total Users</div>
                  <div className="mt-2 text-3xl font-bold text-blue-600">{stats?.total_users || 0}</div>
                  <div className="mt-2 text-xs text-gray-500">
                    {stats?.total_students || 0} Students, {stats?.total_teachers || 0} Teachers
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Total Classes</div>
                  <div className="mt-2 text-3xl font-bold text-green-600">{stats?.total_classes || 0}</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Total Assignments</div>
                  <div className="mt-2 text-3xl font-bold text-purple-600">{stats?.total_assignments || 0}</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="text-sm font-medium text-gray-500">Total Submissions</div>
                  <div className="mt-2 text-3xl font-bold text-yellow-600">{stats?.total_submissions || 0}</div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Management</h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Link
                      href="/admin/users"
                      className="block p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg hover:shadow-md transition"
                    >
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Manage Users</h3>
                      <p className="text-sm text-gray-600">
                        View, edit, and manage all users in the system
                      </p>
                    </Link>
                    <Link
                      href="/admin/classes"
                      className="block p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg hover:shadow-md transition"
                    >
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Manage Classes</h3>
                      <p className="text-sm text-gray-600">
                        View and manage all classes across the platform
                      </p>
                    </Link>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
