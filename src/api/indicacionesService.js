import { apiFetch } from './client.js'

// GET /api/lab/indicaciones -> indicaciones analíticas del laboratorio
// (la primera vez el backend carga las de por defecto: ayuno, urocultivo, etc.)
export async function getIndicaciones() {
  return apiFetch('/lab/indicaciones')
}

// POST /api/lab/indicaciones { nombre, indicaciones, notas, habilitada }
export async function createIndicacion(indicacion) {
  return apiFetch('/lab/indicaciones', { method: 'POST', body: JSON.stringify(indicacion) })
}

// PUT /api/lab/indicaciones/{id} { nombre, indicaciones, notas, habilitada }
export async function updateIndicacion(id, indicacion) {
  return apiFetch(`/lab/indicaciones/${id}`, { method: 'PUT', body: JSON.stringify(indicacion) })
}

// DELETE /api/lab/indicaciones/{id}
export async function deleteIndicacion(id) {
  return apiFetch(`/lab/indicaciones/${id}`, { method: 'DELETE' })
}
