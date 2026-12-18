import { apiFetch, mockDelay } from './client.js'
import { mockFlowTree } from '../lib/mockData.js'

const USE_MOCKS = false // flip to false once the /api/lab/flow endpoints exist

let flowState = JSON.parse(JSON.stringify(mockFlowTree))

// GET /api/lab/flow -> { tree } con el árbol de conversación completo del
// laboratorio (se guarda como JSON en Postgres y arma el System Prompt
// dinámico de Gemini). Se desempaqueta acá: el resto de la app trabaja
// siempre con el nodo raíz directamente, nunca con el wrapper.
//
// version: cuándo se guardó por última vez. Se manda de vuelta al guardar
// (baseVersion) para que una pestaña vieja no pise el flujo con una copia
// desactualizada (el backend responde 409).
export async function getFlow() {
  if (USE_MOCKS) return mockDelay({ tree: JSON.parse(JSON.stringify(flowState)), version: null })
  const { tree, version } = await apiFetch('/lab/flow')
  return { tree, version: version ?? null }
}

// PUT /api/lab/flow { tree } -> reemplaza el árbol completo, devuelve { tree }
// baseVersion null = guardar igual, aunque haya cambiado en otro lado.
export async function saveFlow(tree, baseVersion = null, { keepalive = false } = {}) {
  if (USE_MOCKS) {
    flowState = JSON.parse(JSON.stringify(tree))
    return mockDelay({ tree: JSON.parse(JSON.stringify(flowState)), version: null }, 600)
  }
  const body = JSON.stringify({ tree, baseVersion })
  // keepalive (para guardar al cerrar la pestaña) solo acepta cuerpos chicos.
  const result = await apiFetch('/lab/flow', { method: 'PUT', body, keepalive: keepalive && body.length < 60000 })
  return { tree: result.tree, version: result.version ?? null }
}

// POST /api/lab/flow/nodes/{nodeId}/image (multipart, campo "file")
export async function uploadNodeImage(file) {
  if (USE_MOCKS) {
    return mockDelay({ url: URL.createObjectURL(file), name: file.name }, 500)
  }
  const formData = new FormData()
  formData.append('file', file)
  return apiFetch('/lab/flow/image', { method: 'POST', body: formData, headers: {} })
}
