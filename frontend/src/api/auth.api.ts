import { AuthResponse } from '../types';
import { http } from './http';

export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await http.post<AuthResponse>('/auth/login', {
      email,
      password,
    });
    return data;
  },

  async register(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> {
    const { data } = await http.post<AuthResponse>('/auth/register', {
      name,
      email,
      password,
    });
    return data;
  },
};
