import httpClient from './http';
import type { Guest, CreateGuestPayload } from '../types/guest';

export const getGuests = async (): Promise<Guest[]> => {
  const response = await httpClient.get('/guests/all');
  return response.data;
};

export const createGuest = async (payload: CreateGuestPayload): Promise<Guest> => {
  const response = await httpClient.post('/guests', payload);
  return response.data;
};
