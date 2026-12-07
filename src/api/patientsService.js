import { apiFetch } from './client.js'

// GET /api/lab/patients -> una fila por cada persona que le escribió al
// laboratorio: { phone, name, dni, obraSocial, firstContactAt, lastContactAt,
// messageCount, lastTopic, openRequests }
export async function getPatients() {
  return apiFetch('/lab/patients')
}
