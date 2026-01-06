import http from "./http";

export const login = async (email: string, password: string) => {
  const res = await http.post("/auth/login", {
    email,
    password,
  });
  return res.data; // { access_token, token_type }
};
