import axios from 'axios'

const API_URL = 'http://localhost:8082/api/faculty/materials'
const PUBLIC_API_URL = 'http://localhost:8082/api/materials'

export const uploadMaterial = async (formData, token) => {
  const response = await axios.post(API_URL, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

export const getMaterialsByCourse = async (courseCode, token) => {
  const response = await axios.get(`${PUBLIC_API_URL}/course/${courseCode}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}

export const deleteMaterial = async (id, token) => {
  const response = await axios.delete(`${API_URL}/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}

export const getFacultyMaterials = async (token) => {
  const response = await axios.get(API_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}

