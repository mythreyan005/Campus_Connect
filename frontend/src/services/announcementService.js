import axios from 'axios'

const API_URL = 'http://localhost:8082/api/faculty/announcements'

export const getAnnouncements = async (token) => {
  const response = await axios.get(API_URL, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const getAnnouncementById = async (id, token) => {
  const response = await axios.get(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const createAnnouncement = async (announcement, token) => {
  const response = await axios.post(API_URL, announcement, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const updateAnnouncement = async (id, announcement, token) => {
  const response = await axios.put(`${API_URL}/${id}`, announcement, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}

export const deleteAnnouncement = async (id, token) => {
  const response = await axios.delete(`${API_URL}/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}
