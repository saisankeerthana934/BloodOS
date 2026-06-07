const API_URL = "http://localhost:5000/api";

export const getDashboard = async () => {
  const res = await fetch(`${API_URL}/dashboard`);
  return await res.json();
};

export const getRequests = async () => {
  const res = await fetch(`${API_URL}/requests`);
  return await res.json();
};

export const getDonors = async () => {
  const res = await fetch(`${API_URL}/donors`);
  return await res.json();
};