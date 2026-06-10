import axios from 'axios'

const API_URL = 'http://localhost:8082/api/faculty/schedules'

export const getSchedules = async (token) => {
  const response = await axios.get(API_URL, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const getScheduleById = async (id, token) => {
  const response = await axios.get(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const createSchedule = async (schedule, token) => {
  const response = await axios.post(API_URL, schedule, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateSchedule = async (id, schedule, token) => {
  const response = await axios.put(`${API_URL}/${id}`, schedule, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const deleteSchedule = async (id, token) => {
  const response = await axios.delete(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}
