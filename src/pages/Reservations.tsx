import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import toast from 'react-hot-toast';
import { getReservations, createReservation, walkInCheckIn, checkIn, checkOut } from '../api/reservation.api';
import { getRooms } from '../api/room.api';
import { getGuests } from '../api/guest.api';
import type { Reservation, CreateReservationPayload, WalkInCheckInPayload } from '../types/reservation';
import type { Room } from '../types/room';
import type { Guest } from '../types/guest';
import Modal from '../components/Modal';
import SearchableSelect from '../components/SearchableSelect';

export default function Reservations() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReservationForm, setShowReservationForm] = useState(false);
  const [showWalkInForm, setShowWalkInForm] = useState(false);
  
  const [reservationFormData, setReservationFormData] = useState<CreateReservationPayload>({
    room_number: '',
    guest_name: '',
    phone_number: '',
    id_proof: '',
    check_in_date: '',
    check_out_date: '',
  });

  const [walkInFormData, setWalkInFormData] = useState({
    guest_id: '',
    room_id: '',
    check_in_date: new Date().toISOString().split('T')[0],
    check_out_date: '',
    price_per_night: 0,
    length_of_stay: 1,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
  try {
    setLoading(true);
    
    const reservationsData = await getReservations().catch(() => []);
    const roomsData = await getRooms().catch(() => []);
    const guestsData = await getGuests().catch(() => []);
    
    setReservations(reservationsData);
    setRooms(roomsData);
    setGuests(guestsData);
  } finally {
    setLoading(false);
  }
};

  const handleReservationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createReservation(reservationFormData);
      setReservationFormData({ 
        room_number: '', 
        guest_name: '', 
        phone_number: '', 
        id_proof: '', 
        check_in_date: '', 
        check_out_date: '' 
      });
      setShowReservationForm(false);
      await loadData();
      toast.success('Reservation created successfully!');
    } catch (error) {
      console.error('Failed to create reservation:', error);
      toast.error('Failed to create reservation');
    }
  };

  const handleWalkInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const payload: WalkInCheckInPayload = {
        guest: {
          guest_id: walkInFormData.guest_id,
        },
        room_id: walkInFormData.room_id,
        room_status: 'OCCUPIED',
        check_in_date: walkInFormData.check_in_date,
        check_out_date: walkInFormData.check_out_date,
        total_amount: walkInFormData.price_per_night * walkInFormData.length_of_stay,
        price_per_night: walkInFormData.price_per_night,
      };
      await walkInCheckIn(payload);
      setWalkInFormData({ 
        guest_id: '', 
        room_id: '', 
        check_in_date: new Date().toISOString().split('T')[0],
        check_out_date: '',
        price_per_night: 0,
        length_of_stay: 1,
      });
      setShowWalkInForm(false);
      await loadData();
      toast.success('Walk-in check-in successful!');
    } catch (error) {
      console.error('Failed to walk-in check-in:', error);
      toast.error('Failed to walk-in check-in');
    }
  };

  const handleCheckIn = async (reservationId: string) => {
    try {
      await checkIn(reservationId);
      await loadData();
      toast.success('Check-in successful!');
    } catch (error) {
      console.error('Failed to check in:', error);
      toast.error('Failed to check in');
    }
  };

  const handleCheckOut = async (reservationId: string) => {
    try {
      await checkOut(reservationId);
      await loadData();
      toast.success('Check-out successful!');
    } catch (error) {
      console.error('Failed to check out:', error);
      toast.error('Failed to check out');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 bg-primary rounded-full animate-pulse"></div>
          <div className="text-primary animate-pulse-slow">Loading reservations...</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 md:mb-8">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 mb-3 md:mb-4">
          Reservations
        </h1>
        <div className="flex flex-col sm:flex-row gap-2 md:gap-3">
          <button 
            className="w-full sm:w-auto px-4 py-2.5 md:px-5 bg-gray-900 text-white text-xs md:text-sm font-semibold rounded-lg hover:bg-gray-800 transition-colors"
            onClick={() => setShowReservationForm(true)}
          >
            + New Reservation
          </button>
          <button 
            className="w-full sm:w-auto px-4 py-2.5 md:px-5 bg-blue-600 text-white text-xs md:text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            onClick={() => setShowWalkInForm(true)}
          >
            Walk-In Check-In
          </button>
        </div>
      </div>

      {/* Reservation Modal */}
      <Modal 
        isOpen={showReservationForm} 
        onClose={() => setShowReservationForm(false)}
        title="Create Reservation"
      >
        <form onSubmit={handleReservationSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room Number
            </label>
            <SearchableSelect
              options={rooms
                .filter(r => r.status === 'AVAILABLE')
                .map((room) => ({
                  value: room.room_number,
                  label: `Room ${room.room_number} - ${room.type}`,
                }))}
              value={reservationFormData.room_number}
              onChange={(value) => setReservationFormData({ ...reservationFormData, room_number: value })}
              placeholder="Select Room"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Guest Name
            </label>
            <input
              type="text"
              value={reservationFormData.guest_name}
              onChange={(e) => setReservationFormData({ ...reservationFormData, guest_name: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all placeholder-gray-400"
              placeholder="Enter guest name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number
            </label>
            <input
              type="text"
              value={reservationFormData.phone_number}
              onChange={(e) => setReservationFormData({ ...reservationFormData, phone_number: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all placeholder-gray-400"
              placeholder="Enter phone number"
              required
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Check-In Date
              </label>
              <input
                type="date"
                value={reservationFormData.check_in_date}
                onChange={(e) => setReservationFormData({ ...reservationFormData, check_in_date: e.target.value })}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Check-Out Date
              </label>
              <input
                type="date"
                value={reservationFormData.check_out_date}
                onChange={(e) => setReservationFormData({ ...reservationFormData, check_out_date: e.target.value })}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ID Proof
            </label>
            <input
              type="text"
              value={reservationFormData.id_proof}
              onChange={(e) => setReservationFormData({ ...reservationFormData, id_proof: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all placeholder-gray-400"
              placeholder="e.g., Emirates ID"
              required
            />
          </div>
          <button 
            type="submit" 
            className="w-full px-5 py-3 bg-gray-900 text-white font-semibold rounded-lg hover:bg-gray-800 transition-colors"
          >
            Create Reservation
          </button>
        </form>
      </Modal>

      {/* Walk-In Modal */}
      <Modal 
        isOpen={showWalkInForm} 
        onClose={() => setShowWalkInForm(false)}
        title="Walk-In Check-In"
      >
        <form onSubmit={handleWalkInSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Guest
            </label>
            <SearchableSelect
              options={guests.map((guest) => ({
                value: guest.id,
                label: guest.name,
              }))}
              value={walkInFormData.guest_id}
              onChange={(value) => setWalkInFormData({ ...walkInFormData, guest_id: value })}
              placeholder="Select Guest"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Room
            </label>
            <SearchableSelect
              options={rooms
                .filter(r => r.status === 'AVAILABLE')
                .map((room) => ({
                  value: room.id,
                  label: `Room ${room.room_number} - ${room.type}`,
                }))}
              value={walkInFormData.room_id}
              onChange={(value) => setWalkInFormData({ ...walkInFormData, room_id: value })}
              placeholder="Select Room"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Length of Stay (nights)
            </label>
            <input
              type="number"
              min="1"
              value={walkInFormData.length_of_stay || ''}
              onChange={(e) => {
                const days = parseInt(e.target.value) || 0;
                const checkInDate = new Date();
                const checkOutDate = new Date(checkInDate);
                checkOutDate.setDate(checkOutDate.getDate() + days);
                setWalkInFormData({ 
                  ...walkInFormData, 
                  length_of_stay: days,
                  check_out_date: checkOutDate.toISOString().split('T')[0]
                });
              }}
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Price per Night
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={walkInFormData.price_per_night || ''}
              onChange={(e) => setWalkInFormData({ ...walkInFormData, price_per_night: parseFloat(e.target.value) || 0 })}
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
              placeholder="Enter price per night"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Check-Out Date
            </label>
            <input
              type="date"
              value={walkInFormData.check_out_date}
              readOnly
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none cursor-not-allowed"
            />
          </div>
          <button 
            type="submit" 
            className="w-full px-5 py-3 bg-secondary text-white font-semibold rounded-lg hover:bg-secondary-hover transition-colors"
          >
            Walk-In Check-In
          </button>
        </form>
      </Modal>

      {/* Desktop Reservations Table */}
      <div className="hidden md:block bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Guest ID
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Room room
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Check-In
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Check-Out
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {reservations.map((reservation) => (
              <tr key={reservation.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 text-sm text-gray-600">{reservation.guest_name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{reservation.room_number}</td>
                <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                  {new Date(reservation.check_in_date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                  {new Date(reservation.check_out_date).toLocaleDateString()}
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full border ${
                    reservation.status === 'BOOKED' 
                      ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                    reservation.status === 'CHECKED_IN' 
                      ? 'bg-green-50 text-green-700 border-green-200' :
                    'bg-gray-100 text-gray-700 border-gray-200'
                  }`}>
                    {reservation.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {reservation.status === 'BOOKED' && (
                    <button 
                      className="px-4 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 transition-colors"
                      onClick={() => handleCheckIn(reservation.id)}
                    >
                      Check In
                    </button>
                  )}
                  {reservation.status === 'CHECKED_IN' && (
                    <button 
                      className="px-4 py-2 bg-orange-600 text-white text-xs font-semibold rounded-lg hover:bg-orange-700 transition-colors"
                      onClick={() => handleCheckOut(reservation.id)}
                    >
                      Check Out
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Reservations Card View */}
      <div className="md:hidden space-y-3">
        {reservations.map((reservation) => (
          <div key={reservation.id} className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-gray-500 mb-1">Guest Name</div>
                <div className="font-semibold text-gray-900">{reservation.guest_name}</div>
              </div>
              <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full border ${
                reservation.status === 'BOOKED' 
                  ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                reservation.status === 'CHECKED_IN' 
                  ? 'bg-green-50 text-green-700 border-green-200' :
                'bg-gray-100 text-gray-700 border-gray-200'
              }`}>
                {reservation.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-gray-500 mb-1">Room Number</div>
                <div className="font-medium text-gray-900">{reservation.room_number}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Check-In</div>
                <div className="font-medium text-gray-900">
                  {new Date(reservation.check_in_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Check-Out</div>
                <div className="font-medium text-gray-900">
                  {new Date(reservation.check_out_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            </div>
            {reservation.status === 'BOOKED' && (
              <button 
                className="w-full px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors"
                onClick={() => handleCheckIn(reservation.id)}
              >
                Check In
              </button>
            )}
            {reservation.status === 'CHECKED_IN' && (
              <button 
                className="w-full px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 transition-colors"
                onClick={() => handleCheckOut(reservation.id)}
              >
                Check Out
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
