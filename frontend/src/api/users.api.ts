import { User } from '../types';
import { http } from './http';

export const usersApi = {
  async getMe(): Promise<User> {
    const { data } = await http.get<User>('/users/me');
    return data;
  },

  async linkSteam(steamInput: string): Promise<User> {
    const { data } = await http.patch<User>('/users/me/steam', { steamInput });
    return data;
  },

  async unlinkSteam(): Promise<User> {
    const { data } = await http.delete<User>('/users/me/steam');
    return data;
  },
};
