import { apiFetch } from './client.js'

// GET /api/lab/obras-sociales -> catálogo completo + cuáles acepta este laboratorio
export async function getObrasSociales() {
  return apiFetch('/lab/obras-sociales')
}

// PUT /api/lab/obras-sociales { habilitar: string[], deshabilitar: string[] }
// -> solo lo que cambió (no la lista entera: con dos pestañas abiertas, la
// lista vieja de una deshacía lo que se tocó en la otra).
// keepalive: el pedido sale aunque el usuario ya se haya ido de la pantalla.
export async function updateObrasSociales(habilitar, deshabilitar, { keepalive = false } = {}) {
  return apiFetch('/lab/obras-sociales', {
    method: 'PUT',
    body: JSON.stringify({ habilitar, deshabilitar }),
    keepalive,
  })
}

// PUT /api/lab/obras-sociales/{id}/texto { requisitosRegistro, requisitosEstudio, notas }
// -> texto propio de este laboratorio para esa obra social, en vez del genérico del catálogo
export async function updateObraSocialTexto(obraSocialId, texto) {
  return apiFetch(`/lab/obras-sociales/${obraSocialId}/texto`, {
    method: 'PUT',
    body: JSON.stringify(texto),
  })
}

// POST /api/lab/obras-sociales { nombre, requisitosRegistro, requisitosEstudio, notas }
// -> obra social propia de este laboratorio (no está en el catálogo)
export async function createObraSocial(obraSocial) {
  return apiFetch('/lab/obras-sociales', { method: 'POST', body: JSON.stringify(obraSocial) })
}

// DELETE /api/lab/obras-sociales/{id} -> propia: se borra; del catálogo: se oculta
export async function deleteObraSocial(obraSocialId) {
  return apiFetch(`/lab/obras-sociales/${obraSocialId}`, { method: 'DELETE' })
}

// POST /api/lab/obras-sociales/{id}/restore -> vuelve a mostrar una del catálogo que estaba oculta
export async function restoreObraSocial(obraSocialId) {
  return apiFetch(`/lab/obras-sociales/${obraSocialId}/restore`, { method: 'POST' })
}

// DELETE /api/lab/obras-sociales/{id}/texto -> vuelve a usar el texto del catálogo
// PUT /api/lab/obras-sociales/{id}/token { requiereToken: true | false | null }
// null = automático (sí, si los requisitos para autorizar mencionan "token").
export async function setObraSocialRequiereToken(obraSocialId, requiereToken) {
  return apiFetch(`/lab/obras-sociales/${obraSocialId}/token`, {
    method: 'PUT',
    body: JSON.stringify({ requiereToken }),
  })
}

export async function resetObraSocialTexto(obraSocialId) {
  return apiFetch(`/lab/obras-sociales/${obraSocialId}/texto`, { method: 'DELETE' })
}
