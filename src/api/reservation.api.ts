import httpClient from './http';
import type { Reservation, CreateReservationPayload, WalkInCheckInPayload } from '../types/reservation';

export const createReservation = async (payload: CreateReservationPayload): Promise<Reservation> => {
  const response = await httpClient.post('/reservations/', payload);
  return response.data;
};

export const walkInCheckIn = async (payload: WalkInCheckInPayload): Promise<Reservation> => {
  const response = await httpClient.post('/reservations/walk-in', payload);
  return response.data;
};

export const checkIn = async (reservationId: string): Promise<Reservation> => {
  const response = await httpClient.post(`/reservations/${reservationId}/check-in`);
  return response.data;
};

export const checkOut = async (reservationId: string): Promise<Reservation> => {
  const response = await httpClient.post(`/reservations/${reservationId}/check-out`);
  return response.data;
};

export const getReservations = async (): Promise<Reservation[]> => {
  const response = await httpClient.get('/reservations/all');
  return response.data;
};

export const getReservationByRoom = async (roomId: string): Promise<any> => {
  const response = await httpClient.get(`/reservations/room/${roomId}/current`);
  return response.data;
};
