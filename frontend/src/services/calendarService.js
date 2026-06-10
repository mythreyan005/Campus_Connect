import axios from 'axios'

const API_URL = 'http://localhost:8082/api/faculty/calendar'

export const getCalendarEvents = async (token) => {
  const response = await axios.get(API_URL, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const getCalendarEventById = async (id, token) => {
  const response = await axios.get(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const createCalendarEvent = async (event, token) => {
  const response = await axios.post(API_URL, event, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateCalendarEvent = async (id, event, token) => {
  const response = await axios.put(`${API_URL}/${id}`, event, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const deleteCalendarEvent = async (id, token) => {
  const response = await axios.delete(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}
