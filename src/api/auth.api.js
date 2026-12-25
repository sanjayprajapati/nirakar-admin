import axiosClient from './axiosClient';

const LOGIN_PATH = import.meta.env.VITE_AUTH_LOGIN_PATH || '/user/signin';
const REGISTER_PATH = import.meta.env.VITE_AUTH_REGISTER_PATH || '/user/signup';
const ME_PATH = import.meta.env.VITE_AUTH_ME_PATH || '/admin/session';

export const authApi = {
  login: (payload) => axiosClient.post(LOGIN_PATH, payload),
  register: (payload) => axiosClient.post(REGISTER_PATH, payload),
  getMe: () => axiosClient.get(ME_PATH),
};
