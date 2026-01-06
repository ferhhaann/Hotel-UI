export interface Room {
  id: string;
  room_number: string;
  type: "DELUXE" | "PREMIUM" ;
  price_per_night: number;
  status: "AVAILABLE" | "OCCUPIED";
}

export interface CreateRoomPayload {
  room_number: string;
  type: "DELUXE" | "PREMIUM" ;
  price_per_night: number;
}
