import { useEffect, useState } from 'react';
import { getRooms } from '../api/room.api';
import { getReservations } from '../api/reservation.api';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalRooms: 0,
    availableRooms: 0,
    checkedInReservations: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const [rooms, reservations] = await Promise.all([
        getRooms(),
        getReservations(),
      ]);

      const availableRooms = rooms.filter(room => room.status === 'AVAILABLE').length;
      const checkedInReservations = reservations.filter(
        res => res.status === 'CHECKED_IN'
      ).length;

      setStats({
        totalRooms: rooms.length,
        availableRooms,
        checkedInReservations,
      });
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl md:text-2xl font-semibold text-gray-900 mb-4 md:mb-8">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white rounded-lg md:rounded-xl p-5 md:p-6 border border-gray-200">
          <p className="text-xs md:text-sm font-medium text-gray-600 mb-2">Total Rooms</p>
          <p className="text-2xl md:text-3xl font-semibold text-gray-900">{stats.totalRooms}</p>
        </div>
        
        <div className="bg-white rounded-lg md:rounded-xl p-5 md:p-6 border border-gray-200">
          <p className="text-xs md:text-sm font-medium text-gray-600 mb-2">Available Rooms</p>
          <p className="text-2xl md:text-3xl font-semibold text-gray-900">{stats.availableRooms}</p>
        </div>
        
        <div className="bg-white rounded-lg md:rounded-xl p-5 md:p-6 border border-gray-200">
          <p className="text-xs md:text-sm font-medium text-gray-600 mb-2">Checked-In</p>
          <p className="text-2xl md:text-3xl font-semibold text-gray-900">{stats.checkedInReservations}</p>
        </div>
      </div>
    </div>
  );
}
