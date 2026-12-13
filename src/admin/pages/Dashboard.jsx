import { useState, useEffect } from 'react';
import {
  Calendar,
  DollarSign,
  Dumbbell,
  MessageSquare,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatsCard } from '../components/StatsCard';

export const Dashboard = ({ showToast }) => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeMembers: 0,
    totalBookings: 0,
    totalRevenue: 0,
    pendingInquiries: 0,
    totalTrainers: 0,
    totalClasses: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

const loadStats = async () => {
  try {
    const { data, error } = await supabase.rpc('admin_dashboard_stats');
    if (error) throw error;

    setStats({
      totalUsers: Number(data.total_users) || 0,
      activeMembers: Number(data.active_members) || 0,
      totalBookings: Number(data.total_bookings) || 0,
      totalRevenue: Number(data.total_revenue) || 0,
      pendingInquiries: Number(data.pending_inquiries) || 0,
      totalTrainers: Number(data.total_trainers) || 0,
      totalClasses: Number(data.total_classes) || 0,
    });
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
};

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          icon={Users}
          title="Total Members"
          value={stats.activeMembers}
         
          color="blue"
        />
        <StatsCard
          icon={Calendar}
          title="Total Bookings"
          value={stats.totalBookings}
          subtitle="Classes & Sessions"
          color="purple"
        />
        <StatsCard
          icon={DollarSign}
          title="Total Revenue"
          value={`MWK ${stats.totalRevenue.toLocaleString()}`}
          subtitle="From payments"
          color="red"
        />
        <StatsCard
          icon={MessageSquare}
          title="Pending Inquiries"
          value={stats.pendingInquiries}
          subtitle="Awaiting response"
          color="orange"
        />
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
  <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
    <UserCheck className="w-6 h-6 mr-3 text-green-500" />
    Active Members
  </h3>
  <p className="text-4xl font-black text-green-500">{stats.activeMembers}</p>
  <p className="text-sm text-gray-400 mt-2">Out of {stats.totalUsers} total users</p>
</div>

        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
            <Dumbbell className="w-6 h-6 mr-3 text-blue-500" />
            Classes
          </h3>
          <p className="text-4xl font-black text-blue-500">{stats.totalClasses}</p>
          <p className="text-sm text-gray-400 mt-2">Available classes</p>
        </div>

        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
            <UserCheck className="w-6 h-6 mr-3 text-purple-500" />
            Trainers
          </h3>
          <p className="text-4xl font-black text-purple-500">{stats.totalTrainers}</p>
          <p className="text-sm text-gray-400 mt-2">Professional trainers</p>
        </div>
      </div>

      <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
        <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
          <TrendingUp className="w-6 h-6 mr-3 text-green-500" />
          Analytics
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Conversion Rate</p>
            <p className="text-2xl font-black text-white">
              {stats.totalUsers > 0 ? Math.round((stats.activeMembers / stats.totalUsers) * 100) : 0}%
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Avg Revenue/Member</p>
            <p className="text-2xl font-black text-white">
              MWK {stats.activeMembers > 0 ? Math.round(stats.totalRevenue / stats.activeMembers).toLocaleString() : 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Bookings/Member</p>
            <p className="text-2xl font-black text-white">
              {stats.totalUsers > 0 ? (stats.totalBookings / stats.totalUsers).toFixed(1) : 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Response Needed</p>
            <p className="text-2xl font-black text-red-500">{stats.pendingInquiries}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
