export interface Guest {
  id: string;
  name: string;
  email: string;
  phone: string;
  id_proof: string;
}

export interface CreateGuestPayload {
  name: string;
  email: string;
  phone: string;
  id_proof: string;
}
