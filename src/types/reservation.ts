export interface Reservation {
  id: string;
  guest_id: string;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  guest_id_proof: string;
  room_id: string;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  total_amount: number;
  price_per_night: number;
  status: "BOOKED" | "CHECKED_IN" | "CHECKED_OUT";
}

export interface CreateReservationPayload {
  room_number: string;
  guest_name: string;
  phone_number: string;
  id_proof: string;
  check_in_date: string;
  check_out_date: string;
}

export interface WalkInCheckInPayload {
  guest?: {
    guest_id?: string;
    name?: string;
    phone?: string;
    id_proof?: string;
  };
  room_id: string;
  room_status: string;
  check_in_date: string;
  check_out_date: string;
  total_amount: number;
  price_per_night: number;
}
