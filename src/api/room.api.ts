import httpClient from './http';
import type { Room, CreateRoomPayload } from '../types/room';

export const getRooms = async (): Promise<Room[]> => {
  const response = await httpClient.get('/rooms/');
  return response.data;
};

export const createRoom = async (payload: CreateRoomPayload): Promise<Room> => {
  const response = await httpClient.post('/rooms', payload);
  return response.data;
};

export const updateRoomStatus = async (roomId: string, status: string): Promise<Room> => {
  const response = await httpClient.put(`/rooms/${roomId}/status?status=${status}`);
  return response.data;
};