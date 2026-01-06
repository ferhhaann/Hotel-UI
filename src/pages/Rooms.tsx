import { useEffect, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { getRooms, createRoom, updateRoomStatus } from '../api/room.api';
import type { Room, CreateRoomPayload } from '../types/room';
import { walkInCheckIn, checkOut as apiCheckOut, getReservations, getReservationByRoom } from '../api/reservation.api';
import { getGuests } from '../api/guest.api';
import type { Guest } from '../types/guest';
import type { Reservation, WalkInCheckInPayload } from '../types/reservation';
import SearchableSelect from '../components/SearchableSelect';
import Modal from '../components/Modal';

export default function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [checkRole, setCheckRole] = useState<any>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const [formData, setFormData] = useState<CreateRoomPayload>({
    room_number: '',
    type: 'DELUXE',
    price_per_night: 0,
  });

  // Check-in modal states
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [checkInData, setCheckInData] = useState({
    guest_id: '',
    guest_name: '',
    guest_phone: '',
    guest_id_proof: '',
    length_of_stay: 1,
    check_out_date: '',
    custom_price: 0,
    createNewGuest: false,
  });

  // Check-out modal states
  const [showCheckOutModal, setShowCheckOutModal] = useState(false);
  const [checkOutInfo, setCheckOutInfo] = useState<{
    reservation: Reservation;
    room: Room;
    lengthOfStay: number;
    totalAmount: number;
  } | null>(null);
  const [editablePricePerNight, setEditablePricePerNight] = useState<number>(0);

  useEffect(() => {
    loadRooms();
    checkRoleFromToken();
    loadGuests();
    loadReservations();
  }, []);

  const loadRooms = async () => {
    try {
      setLoading(true);
      const data = await getRooms();
      setRooms(data);
    } catch (error) {
      console.error('Failed to load rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGuests = async () => {
    try {
      const data = await getGuests();
      setGuests(data);
    } catch (error) {
      console.error('Failed to load guests:', error);
    }
  };

  const loadReservations = async () => {
    try {
      const data = await getReservations();
      setReservations(data);
    } catch (error) {
      console.error('Failed to load reservations:', error);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createRoom(formData);
      setFormData({ room_number: '', type: 'DELUXE', price_per_night: 0 });
      setShowForm(false);
      await loadRooms();
    } catch (error) {
      console.error('Failed to create room:', error);
    }
  };
  const checkRoleFromToken = () => {
    const token = localStorage.getItem('access_token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setCheckRole(payload.role);
    }
  }

  const handleUpdateStatus = async (roomId: string, status: string) => {
    try {
      await updateRoomStatus(roomId, status);
      await loadRooms();
      setEditingRoom(null);
      setShowMenu(null);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleCancelEdit = () => {
    setEditingRoom(null);
  };

  const toggleMenu = (roomId: string) => {
    setShowMenu(showMenu === roomId ? null : roomId);
  };

  const handleRoomClick = async (room: Room) => {
    if (room.status === 'AVAILABLE') {
      setSelectedRoom(room);
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      setCheckInData({
        guest_id: '',
        guest_name: '',
        guest_phone: '',
        guest_id_proof: '',
        length_of_stay: 1,
        check_out_date: tomorrow.toISOString().split('T')[0],
        custom_price: 0,
        createNewGuest: false,
      });
      setShowCheckInModal(true);
    } else if (room.status === 'OCCUPIED') {
      try {
        // Fetch reservation by room ID
        const response = await getReservationByRoom(room.id);
        
        // The API returns an array directly: [{...}]
        if (!response ) {
          toast.error(`No active reservation found for Room ${room.room_number}`);
          return;
        }
        
        // Extract the first reservation from the array
        const reservation = response as Reservation;
        
        // Calculate actual length of stay from check-in to today
        const checkInDate = new Date(reservation.check_in_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        checkInDate.setHours(0, 0, 0, 0);
        const lengthOfStay = Math.max(1, Math.ceil((today.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)));
        const totalAmount = Number((lengthOfStay * reservation.price_per_night).toFixed(2));
        
        const checkoutData = {
          reservation,
          room,
          lengthOfStay,
          totalAmount,
        };
        
        console.log('Final checkoutData:', checkoutData);
        setCheckOutInfo(checkoutData);
        setEditablePricePerNight(reservation.price_per_night);
        setShowCheckOutModal(true);
      } catch (error) {
        console.error('Failed to load checkout info:', error);
        toast.error('Failed to load checkout information. Please try again.');
      }
    }
  };

  const handleCheckIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;

    try {
      const payload: WalkInCheckInPayload = {
        room_id: selectedRoom.id,
        room_status: 'OCCUPIED',
        check_in_date: new Date().toISOString().split('T')[0],
        check_out_date: checkInData.check_out_date,
        total_amount: checkInData.custom_price * checkInData.length_of_stay,
        price_per_night: checkInData.custom_price,
      };

      if (checkInData.createNewGuest) {
        // New guest - send guest details
        payload.guest = {
          name: checkInData.guest_name,
          phone: checkInData.guest_phone,
          id_proof: checkInData.guest_id_proof,
        };
      } else {
        // Existing guest - send guest_id
        payload.guest = {
          guest_id: checkInData.guest_id,
        };
      }

      await walkInCheckIn(payload);

      setShowCheckInModal(false);
      setSelectedRoom(null);
      await loadRooms();
      await loadReservations();
      toast.success('Check-in successful!');
    } catch (error: any) {
      console.error('Failed to check in:', error);
      toast.error(error.response?.data?.detail || 'Failed to check in');
    }
  };

  const handleCheckOut = async () => {
    if (!checkOutInfo?.reservation) return;

    try {
      await apiCheckOut(checkOutInfo.reservation.id);
      setShowCheckOutModal(false);
      setCheckOutInfo(null);
      await loadRooms();
      await loadReservations();
      toast.success('Check-out successful!');
    } catch (error: any) {
      console.error('Failed to check out:', error);
      toast.error(error.response?.data?.detail || 'Failed to check out');
    }
  };

  const calculateCheckOutDate = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-gray-600">Loading rooms...</div>
      </div>
    );
  }

  return (
    <div>
      {/* Check-in Modal */}
      <Modal
        isOpen={showCheckInModal}
        onClose={() => {
          setShowCheckInModal(false);
          setSelectedRoom(null);
        }}
        title={`Check In - Room ${selectedRoom?.room_number}`}
      >
        <form onSubmit={handleCheckIn} className="p-3 md:p-6 space-y-3 md:space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4">
            <div className="flex justify-between items-center mb-1.5 md:mb-2">
              <span className="text-xs md:text-sm font-medium text-gray-700">Room Type:</span>
              <span className="text-xs md:text-sm font-bold text-gray-900">{selectedRoom?.type}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs md:text-sm font-medium text-gray-700">Price per Night:</span>
              <span className="text-base md:text-lg font-bold text-gray-900">₹{selectedRoom?.price_per_night}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 md:gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={!checkInData.createNewGuest}
                onChange={() => setCheckInData({ ...checkInData, createNewGuest: false, guest_id: '' })}
                className="w-4 h-4 text-blue-900 border-gray-300 rounded focus:ring-blue-900"
              />
              <span className="text-xs md:text-sm font-medium text-gray-700">Existing Guest</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={checkInData.createNewGuest}
                onChange={() => setCheckInData({ ...checkInData, createNewGuest: true })}
                className="w-4 h-4 text-blue-900 border-gray-300 rounded focus:ring-blue-900"
              />
              <span className="text-xs md:text-sm font-medium text-gray-700">New Guest</span>
            </label>
          </div>

          {!checkInData.createNewGuest ? (
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5 md:mb-2">
                Select Guest *
              </label>
              <div className="text-sm md:text-base">
                <SearchableSelect
                  options={guests.map(g => ({ value: g.id, label: `${g.name} - ${g.phone}` }))}
                  value={checkInData.guest_id}
                  onChange={(value) => setCheckInData({ ...checkInData, guest_id: value })}
                  placeholder="Select a guest"
                />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5 md:mb-2">
                  Guest Name *
                </label>
                <input
                  type="text"
                  value={checkInData.guest_name}
                  onChange={(e) => setCheckInData({ ...checkInData, guest_name: e.target.value })}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 text-sm md:text-base bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  required
                  placeholder="Enter guest name"
                />
              </div>
              <div>
                <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5 md:mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={checkInData.guest_phone}
                  onChange={(e) => setCheckInData({ ...checkInData, guest_phone: e.target.value })}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 text-sm md:text-base bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  required
                  placeholder="+1 (555) 000-0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ID Proof *
                </label>
                <input
                  type="text"
                  value={checkInData.guest_id_proof}
                  onChange={(e) => setCheckInData({ ...checkInData, guest_id_proof: e.target.value })}
                  className="w-full px-3 py-2 md:px-4 md:py-2.5 text-sm md:text-base bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                  required
                  placeholder="Passport / Driver's License"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5 md:mb-2">
              Length of Stay (days) *
            </label>
            <input
              type="number"
              min="1"
              value={checkInData.length_of_stay || ''}
              onChange={(e) => {
                const days = e.target.value === '' ? 0 : Number(e.target.value);
                setCheckInData({ 
                  ...checkInData, 
                  length_of_stay: days,
                  check_out_date: days > 0 ? calculateCheckOutDate(days) : ''
                });
              }}
              className="w-full px-3 py-2 md:px-4 md:py-2.5 text-sm md:text-base bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              required
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Check-out: {checkInData.check_out_date ? new Date(checkInData.check_out_date).toLocaleDateString() : 'N/A'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Price per Night *
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={checkInData.custom_price || ''}
              onChange={(e) => setCheckInData({ ...checkInData, custom_price: e.target.value === '' ? 0 : Number(e.target.value) })}
              className="w-full px-3 py-2 md:px-4 md:py-2.5 text-sm md:text-base bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
              required
              placeholder="Enter price per night"
            />
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 md:p-4">
            <div className="flex justify-between items-center mb-1.5 md:mb-2">
              <span className="text-xs md:text-sm text-gray-600">Price per Night:</span>
              <span className="text-xs md:text-sm font-semibold text-gray-900">₹{checkInData.custom_price}</span>
            </div>
            <div className="flex justify-between items-center mb-1.5 md:mb-2">
              <span className="text-xs md:text-sm text-gray-600">Length of Stay:</span>
              <span className="text-xs md:text-sm font-semibold text-gray-900">{checkInData.length_of_stay} night(s)</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-300">
              <span className="text-xs md:text-sm font-medium text-gray-700">Total Amount:</span>
              <span className="text-xl md:text-2xl font-bold text-gray-900">
                ₹{checkInData.custom_price * checkInData.length_of_stay}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 md:gap-3 pt-3 md:pt-4">
            <button
              type="button"
              onClick={() => {
                setShowCheckInModal(false);
                setSelectedRoom(null);
              }}
              className="flex-1 px-4 md:px-5 py-2 md:py-2.5 bg-gray-100 border border-gray-300 text-gray-700 text-xs md:text-sm font-semibold rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 md:px-5 py-2 md:py-2.5 bg-blue-900 text-white text-xs md:text-sm font-semibold rounded-lg hover:bg-blue-800 transition-colors"
            >
              Check In
            </button>
          </div>
        </form>
      </Modal>

      {/* Check-out Modal */}
      <Modal
        isOpen={showCheckOutModal}
        onClose={() => {
          setShowCheckOutModal(false);
          setCheckOutInfo(null);
          setEditablePricePerNight(0);
        }}
        title={`Check Out - Room ${checkOutInfo?.room?.room_number}`}
      >
        <div className="p-3 md:p-6 space-y-3 md:space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4">
            <h3 className="text-sm md:text-base font-semibold text-gray-900 mb-2 md:mb-3">Room Details</h3>
            <div className="space-y-1.5 md:space-y-2">
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Room Number:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">{checkOutInfo?.room?.room_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Room Type:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">{checkOutInfo?.room?.type}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs md:text-sm text-gray-600">Price per Night:</span>
                <div className="flex items-center gap-1">
                  <span className="text-xs md:text-sm font-semibold">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editablePricePerNight || ''}
                    onChange={(e) => setEditablePricePerNight(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-24 px-2 py-1 text-xs md:text-sm font-semibold text-gray-900 bg-white border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-3 md:p-4">
            <h3 className="text-sm md:text-base font-semibold text-gray-900 mb-2 md:mb-3">Guest Information</h3>
            <div className="space-y-1.5 md:space-y-2">
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Name:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">{checkOutInfo?.reservation?.guest_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Phone:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">{checkOutInfo?.reservation?.guest_phone}</span>
              </div>
              {checkOutInfo?.reservation?.guest_email && (
                <div className="flex justify-between">
                  <span className="text-xs md:text-sm text-gray-600">Email:</span>
                  <span className="text-xs md:text-sm font-semibold text-gray-900 break-all">{checkOutInfo.reservation.guest_email}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">ID Proof:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">{checkOutInfo?.reservation?.guest_id_proof}</span>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 md:p-4">
            <h3 className="text-sm md:text-base font-semibold text-gray-900 mb-2 md:mb-3">Stay Details</h3>
            <div className="space-y-1.5 md:space-y-2">
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Check-in Date:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">
                  {checkOutInfo?.reservation?.check_in_date ? new Date(checkOutInfo.reservation.check_in_date).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Check-out Date:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">
                  {new Date().toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Expected Check-out:</span>
                <span className="text-xs md:text-sm text-gray-500">
                  {checkOutInfo?.reservation?.check_out_date ? new Date(checkOutInfo.reservation.check_out_date).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs md:text-sm text-gray-600">Length of Stay:</span>
                <span className="text-xs md:text-sm font-semibold text-gray-900">{checkOutInfo?.lengthOfStay} night(s)</span>
              </div>
            </div>
          </div>

          <div className="bg-gray-900 text-white rounded-lg p-3 md:p-4">
            <div className="flex justify-between items-center">
              <span className="text-sm md:text-lg font-semibold">Total Amount:</span>
              <span className="text-2xl md:text-3xl font-bold">
                ₹{checkOutInfo ? Number((checkOutInfo.lengthOfStay * editablePricePerNight).toFixed(2)) : 0}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 md:gap-3 pt-3 md:pt-4">
            <button
              type="button"
              onClick={() => {
                setShowCheckOutModal(false);
                setCheckOutInfo(null);
                setEditablePricePerNight(0);
              }}
              className="flex-1 px-4 md:px-5 py-2 md:py-2.5 bg-gray-100 border border-gray-300 text-gray-700 text-xs md:text-sm font-semibold rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleCheckOut}
              className="flex-1 px-4 md:px-5 py-2 md:py-2.5 bg-red-600 text-white text-xs md:text-sm font-semibold rounded-lg hover:bg-red-700 transition-colors"
            >
              Complete Check Out
            </button>
          </div>
        </div>
      </Modal>

      <div className="flex items-center justify-between mb-4 md:mb-8">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900">Rooms</h1>
        {checkRole === 'ADMIN' && (
          <button 
            className="px-3 py-2 md:px-5 md:py-2.5 bg-gray-900 text-white text-xs md:text-sm font-semibold rounded-lg hover:bg-gray-800 transition-colors"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? 'Cancel' : '+ Add'}
          </button>
        )}
      </div>

      <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4">
        <p className="text-xs md:text-sm text-blue-800">
          💡 <span className="font-semibold">Tip:</span> Click on <span className="font-semibold text-green-700">Available</span> rooms to check in guests, or <span className="font-semibold text-blue-700">Occupied</span> rooms to check out.
        </p>
      </div>

      {showForm && checkRole === 'ADMIN' && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 md:p-6 mb-4 md:mb-8">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-4 md:mb-6">Add New Room</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Room Number
                </label>
                <input
                  type="text"
                  placeholder='Room number'
                  value={formData.room_number}
                  onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type
                </label>
                <SearchableSelect
                  options={[
                    { value: 'DELUXE', label: 'Deluxe' },
                    { value: 'PREMIUM', label: 'Premium' },
                  ]}
                  value={formData.type}
                  onChange={(value) => setFormData({ ...formData, type: value as any })}
                  placeholder="Select room type"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Price per Night
                </label>
                <input
                  type="number"
                  value={formData.price_per_night}
                  onChange={(e) => setFormData({ ...formData, price_per_night: Number(e.target.value) })}
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>
            <button 
              type="submit" 
              className="w-full md:w-auto px-5 py-2.5 bg-blue-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 transition-colors"
            >
              Create Room
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
        {rooms.map((room) => (
          <div 
            key={room.id} 
            onClick={() => {
              if (!editingRoom && (room.status === 'AVAILABLE' || room.status === 'OCCUPIED')) {
                handleRoomClick(room);
              }
            }}
            className={`rounded-lg border shadow-sm hover:shadow-md transition-all p-4 md:p-6 ${
              room.status === 'AVAILABLE' 
                ? 'bg-green-50 border-green-200 cursor-pointer hover:scale-[1.02]' 
                : room.status === 'OCCUPIED'
                ? 'bg-blue-50 border-blue-200 cursor-pointer hover:scale-[1.02]'
                : room.status === 'CLEANING'
                ? 'bg-yellow-50 border-yellow-200'
                : room.status === 'MAINTENANCE'
                ? 'bg-red-100 border-red-300'
                : 'bg-white border-gray-200'
            }`}
          >
            {editingRoom?.id === room.id ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Room Number
                  </label>
                  <input
                    type="text"
                    disabled
                    value={room.room_number}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg text-gray-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <SearchableSelect
                    options={[
                      { value: 'AVAILABLE', label: 'Available' },
                      { value: 'OCCUPIED', label: 'Occupied' },
                    ]}
                    value={room.status}
                    onChange={(value) => handleUpdateStatus(room.id, value)}
                    placeholder="Select status"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelEdit}
                    className="px-4 py-2 bg-gray-100 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between mb-3 md:mb-4">
                  <div>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
                      Room {room.room_number}
                    </h3>
                    <p className="text-xs md:text-sm font-medium text-gray-600">{room.type}</p>
                  </div>
                  <div className="flex items-center gap-1.5 md:gap-2">
                    <span
                      className={`inline-flex px-2 py-1 md:px-3 md:py-1.5 text-xs font-semibold rounded-full border ${
                        room.status === 'AVAILABLE' 
                          ? 'bg-green-50 text-green-700 border-green-200' 
                          : room.status === 'OCCUPIED'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : room.status === 'CLEANING'
                          ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                          : room.status === 'MAINTENANCE'
                          ? 'bg-red-200 text-red-900 border-red-400'
                          : 'bg-gray-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      {room.status}
                    </span>
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMenu(room.id);
                        }}
                        className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                      >
                        <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-600" fill="currentColor" viewBox="0 0 16 16">
                          <circle cx="8" cy="3" r="1.5"/>
                          <circle cx="8" cy="8" r="1.5"/>
                          <circle cx="8" cy="13" r="1.5"/>
                        </svg>
                      </button>
                      {showMenu === room.id && (
                        <div 
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10"
                        >
                          <button
                            onClick={() => handleUpdateStatus(room.id, 'AVAILABLE')}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            Available
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(room.id, 'OCCUPIED')}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            Occupied
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(room.id, 'CLEANING')}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            Cleaning
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(room.id, 'MAINTENANCE')}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            Maintenance
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
