import axios from 'axios'

const API_URL = 'http://localhost:8082/api/faculty'

export const getDashboardData = async (token) => {
  const response = await axios.get(`${API_URL}/dashboard`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}
