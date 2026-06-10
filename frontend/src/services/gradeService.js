import axios from 'axios'

const API_URL = 'http://localhost:8082/api/student/grades'

export const getStudentGrades = async (studentId, token) => {
  const response = await axios.get(`${API_URL}/${studentId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}

export const updateStudentGrades = async (studentId, gradesData, token) => {
  const response = await axios.put(`${API_URL}/${studentId}`, gradesData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}

export const createStudentGrades = async (gradesData, token) => {
  const response = await axios.post(API_URL, gradesData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}
