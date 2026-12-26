# zero-frontend — contexto para retomar sesiones

Ver también `../CLAUDE.md` (mapa de los 3 repos).

## Stack y estructura

React + Vite, Tailwind (variables de tema `var(--accent)`, `var(--bg)`, etc. — soporta claro/oscuro), `react-router-dom`. Rutas en `src/App.jsx`, nav lateral en `src/config/nav.js`. Servicios de API en `src/api/*.js`, todos con un flag `USE_MOCKS` (actualmente `false` en todos — el backend real ya está andando, no hay que reactivar mocks salvo pedido explícito).

Auth: JWT en `sessionStorage` (NO localStorage) — a propósito, así pestañas distintas del navegador pueden tener sesiones de laboratorios distintos sin pisarse (ver comentario largo en `src/api/client.js`). `RequireAuth.jsx` es el gate central de rutas (rol, `mustChangePassword`, `onboardingCompleted`, en ese orden).

## Cosas agregadas en la sesión del 28 sep 2026 (no reinventar)

- **WhatsAppConnect.jsx**: ya no tiene selector Manual/Coexistence — el panel solo ofrece Coexistence. El tutorial (`WhatsappTutorial`, exportado y reusado en `LabTutorials.jsx`) está reescrito para ese flujo únicamente.
- **Obras sociales → pantalla propia `LabObrasSociales.jsx` (/dashboard/obras-sociales, en el menú debajo de Flujo)** desde nov 2026 (antes era una sección de Configuración, el dueño la encontraba tediosa): tarjetas con interruptor que **se guardan solas** (debounce de 700 ms → `PUT /lab/obras-sociales`), filtros Todas/Activas/Inactivas/Personalizadas, buscador, activar/desactivar lo filtrado y "Editar requisitos" que abre `components/settings/ObraSocialEditModal.jsx` (con "Mejorar con IA"). El atajo del Flujo (`FLOW_LINK_TARGETS`) apunta a esa pantalla.
- **Flow Builder (`components/flow/`)**: soporta opciones "atajo" que no abren un nodo sino que navegan a otra pantalla del panel — `option.linkTo` + `FLOW_LINK_TARGETS` en `flowTree.js`. Se ven con ícono de enlace y color distinto en `FlowMap`, `FlowNodeEditor` y `FlowNodePreview`. Usado hoy solo para "Ver todas las obras sociales" dentro del nodo de autorización de estudios.
- **Modal.jsx**: ahora acepta `size="lg"` (por defecto sigue siendo el tamaño chico de siempre) y tiene scroll interno con `max-h-[85vh]` — usarlo en vez de agrandar un modal a mano si hace falta más espacio.

## Embedded Signup (~4 oct 2026)

`WhatsAppConnect.jsx` tiene un botón "Conectar con Facebook" (arriba del formulario manual, que se mantiene como fallback) que dispara `src/lib/metaEmbeddedSignup.js`: carga el SDK de Facebook, llama `FB.login()` con un `config_id` de WhatsApp Embedded Signup, y combina el `code` (viene del callback de login) con `waba_id`/`phone_number_id` (vienen aparte, por `postMessage` del popup de Meta — pueden llegar en cualquier orden). El resultado se manda a `POST /api/lab/whatsapp/embedded-signup`.

El botón se **oculta solo** (`EMBEDDED_SIGNUP_AVAILABLE`) si faltan `VITE_META_APP_ID` / `VITE_META_WHATSAPP_CONFIG_ID` en el `.env`.

Desde el 12 oct 2026 el formulario manual de credenciales (Phone Number ID / WABA ID / Access Token / Verify Token) **se sacó de la UI** — la única forma de conectar desde el panel es "Conectar con Facebook". El endpoint `PUT /api/lab/whatsapp` del backend sigue existiendo (las conexiones manuales viejas siguen funcionando), solo que el frontend ya no lo llama.

**Gotcha — CSP en `vercel.json`:** la Content-Security-Policy es estricta (`script-src 'self'`, etc.). Cualquier script/iframe/API externo nuevo que se agregue al frontend hay que habilitarlo ahí también, o falla en silencio en producción (funciona en `npm run dev` porque Vite no aplica esos headers). Así se rompió el SDK de Facebook la primera vez ("No se pudo cargar el SDK de Facebook"): hoy está habilitado `connect.facebook.net` en script-src y `*.facebook.com` en frame-src/connect-src/img-src.

**Estado (4 oct 2026): ya configurado y pusheado.** `VITE_META_APP_ID`/`VITE_META_WHATSAPP_CONFIG_ID` están cargadas en Vercel (Production). Si el botón no aparece en producción, lo primero a chequear es si hubo un **redeploy** después de cargar esas variables — Vite las compila adentro del bundle en build time, cargarlas en el dashboard no alcanza si no se re-buildea. Configuration ID de Embedded Signup en uso: `1108009258296748` (creada después de ser Tech Provider; la vieja `1453899306638942` no ofrecía Coexistence). Ver `Zero/CLAUDE.md` para el resto (webhook central, gotcha de nombres de env vars en Render). Falta probar el flujo completo con un número real — todavía nadie conectó un WhatsApp por este camino, solo se verificó que el webhook responde.

## Piezas compartidas de UX (nov 2026, no reinventar)

- **Avisos**: `useToast()` (`lib/toastContext.js`, provider en `components/ui/Toast.jsx`, montado en `main.jsx`) → `toast.success(msg)` / `toast.error(msg)`. Usarlo en cualquier guardado/acción en vez de estados inline o `alert()`.
- **Confirmaciones**: `components/ui/ConfirmDialog.jsx` (sobre `Modal`) en lugar de `window.confirm`.
- **Errores de carga**: `components/ui/ErrorState.jsx` con botón "Reintentar". Patrón de pantalla: `fetchX()` sin setState síncrono para el `useEffect` inicial + `retryX()` que resetea `loading/error` y vuelve a pedir (así no salta el lint `set-state-in-effect`).
- **Refresco automático**: `lib/useVisiblePolling.js` (solo con la pestaña visible). `LabLayout` lo usa para el contador de "Atención humana" (45 s) y lo muestra en el título de la pestaña.
- **Accesibilidad**: cada `<label>` de un campo lleva `htmlFor` + `id` en el campo (ver `Login.jsx`); `Modal` tiene `role="dialog"` y cierra con Esc; `index.css` define `:focus-visible` global para teclado. Textos mínimos `text-xs` (13px), no usar `text-[11px]`.
- **Carga por pantalla**: `App.jsx` usa `React.lazy` + `Suspense` para todas las páginas salvo `Landing` y `Login` (el bundle inicial bajó de ~912 KB a ~207 KB). Una pantalla nueva debería seguir ese patrón.
- **Animaciones/carga** (nov 2026): `components/ui/PageLoader.jsx` (puntos + bloques "fantasma") en lugar de "Cargando…" suelto; `DashboardLayout` envuelve el contenido en `.content-stagger` (las secciones entran escalonadas) y hay clases `card-enter`, `success-pop`, `skeleton` en `index.css` (todas se apagan con prefers-reduced-motion).
- **Pantalla "Mensajes" eliminada** (nov 2026, a pedido del dueño: con Coexistence las charlas se ven en el celular). El backend de `message_logs` NO se borra: es la memoria de la IA (historial que se manda a Gemini), el anti-duplicados del webhook y la fuente de las métricas/preguntas frecuentes. `/dashboard/mensajes` redirige al panel.
- El encabezado muestra el **nombre del laboratorio** (cacheado por labId en `LabLayout`), no el id interno.

## Guía de conexión de WhatsApp (nov 2026)

`components/whatsapp/ConnectPanel.jsx` (lista previa + botón + errores claros) y `ConnectGuide.jsx` (paso a paso con "pantallas" dibujadas — NO son capturas reales de Meta, son esquemas — y "Si algo sale mal"). Se usan en `WhatsAppConnect.jsx`, en su modal de ayuda / `LabTutorials` (`WhatsappTutorial`) y como **paso 4 del onboarding** (`LabOnboarding.jsx`: la config se guarda al pasar del paso 3 al 4, así "Lo hago después" no pierde nada). Textos y datos en `lib/whatsappConnectInfo.js`; traducción de errores de Meta a lenguaje simple en `lib/whatsappConnectErrors.js`. Todo sale de conexiones reales: si Meta cambia el flujo, actualizar los pasos ahí.

Dic 2026: la lista previa arranca con un bloque **obligatorio** (verificación en dos pasos del Facebook + negocio verificado en Meta, con links directos en `META_LINKS` y un ejemplo de cómo se ve "Verificado"): sin eso Meta bloqueó un portfolio de prueba. El paso a paso está en 3 partes plegadas con "Ya lo hice" por paso; `ConnectPanel` muestra progreso en vivo con `startEmbeddedSignup(onProgress)` — Meta solo avisa al abrir y al terminar (y `current_step` al cancelar), no paso por paso. "Atención humana" muestra el tema concreto del pedido (`topic`, etiqueta INTENT de la IA) salvo que sea genérico.

## Dic 2026 — pantallas nuevas

- **Autorizaciones** (`LabAuthorizations.jsx`, /dashboard/autorizaciones, debajo de Atención humana, con contador en el menú y en el título de la pestaña): pedidos que arma la IA con los datos del paciente. Por cargar → Cargadas → Autorizadas (visibles 7 días). "Copiar datos" y link a wa.me.
- **Indicaciones analíticas** (`LabIndicaciones.jsx`, /dashboard/indicaciones, debajo de Obras sociales): CRUD con interruptor. Atajo de flujo `indicaciones-analiticas` en `FLOW_LINK_TARGETS`.
- **Obras sociales**: "Agregar obra social" (`ObraSocialCreateModal`), tacho para borrar (propias se eliminan, las del catálogo se ocultan → filtro "Borradas" con Restaurar). `EditableField` se exporta desde `ObraSocialEditModal.jsx`.
- **Enums del backend en MAYÚSCULAS** (`RESULTS_REQUEST`, `PENDING`, `CLAIMED`, `RESOLVED`): comparar contra eso, no contra el nombre C#.
- **Mantener sesión iniciada** (Login, activado por defecto): copia de la sesión en `localStorage` (`zero_saved_session`) que `restoreSavedSession()` (main.jsx) usa solo para arrancar una pestaña nueva; cada pestaña sigue con su sessionStorage propio.
- Animaciones extra (dic 2026, pedido del dueño): `.modal-backdrop`/`.modal-pop` en `Modal`, `.toast-in` en los avisos, `.press` en `Button` (se hunde al tocar), menú lateral escalonado solo la primera vez por sesión (`navAlreadyAnimated` en `Sidebar.jsx`, porque cada pantalla vuelve a montar el menú). Todas respetan prefers-reduced-motion.
- **Pacientes** (`LabPatients.jsx`, /dashboard/pacientes, debajo de Autorizaciones): `GET /lab/patients` arma una fila por conversación con lo que ya se guarda (message_logs + handoff_tickets: nombre completo y DNI de los pedidos, si no el nombre de perfil). Búsqueda por nombre/DNI/teléfono, filtro de obra social y fechas (último contacto), descarga CSV para Excel. No hay entidad Paciente propia.
- Panel: la tarjeta de estado se apila en el celular (antes el texto quedaba en una columna de una palabra).
- **9 dic 2026**: Configuración tiene "Horarios, feriados e información importante" (`informacionImportante`, va al prompt con prioridad). Autorizaciones muestra nacimiento/mail/teléfono y el modal "Avisar al paciente" (se abre solo al marcar Autorizada): texto editable con las indicaciones previas; "Enviar por WhatsApp" si el paciente escribió en las últimas 24 h, si no "Abrir en WhatsApp" (wa.me con el texto).
- **Tokens** (`LabTokens.jsx`, /dashboard/tokens, entre Autorizaciones y Pacientes; contador = las que ya tienen token y falta terminarlas): órdenes cargadas de coberturas que piden token. "Ya la cargué" en Autorizaciones abre el aviso (pide token o manda indicaciones) y, si corresponde, la orden pasa acá. "Pedir token", campo para el token (la IA lo completa sola si el paciente lo manda), "Autorizada" (abre el aviso con indicaciones) y "No necesita token". En Obras sociales cada tarjeta tiene el botón "Pide token / No pide token". `NotifyModal`, `AuthField` y `lib/timeAgo.js` son compartidos entre las dos pantallas.
- **16 dic 2026**: menú reordenado (trabajo del día arriba; Configuración al final, arriba de Centro de Ayuda). "Tomar conversación" abre wa.me del paciente (se abre antes del await para que no lo bloqueen como popup). **Aviso de tokens**: `components/authorizations/TokenAlerts.jsx` (montado en `LabLayout`, polling 15 s) muestra arriba a la derecha "X te envió el token, quedan m:ss" — ventana de 5 min desde `tokenRecibidoAt` (`lib/tokenTimer.js`, `TOKEN_WINDOW_MS`); se puede cerrar (sessionStorage) y no aparece en /dashboard/tokens. Tokens ordena por urgencia, con cuenta regresiva y botón Copiar.
- **Landing** reescrita (16 dic 2026): capturas reales en `public/landing/*.webp` con datos de prueba reemplazados (no subir capturas con datos reales: es pública), planes leídos de `lib/pricing.js`.

- **18 dic 2026 (auditoría pre-beta)**: Atención humana ya no saca las tomadas: quedan en "Tomadas" con "Abrir WhatsApp" y "Listo"; el DNI se ve grande con botón Copiar; refresco cada 30 s. `getHandoffQueue()` devuelve solo pendientes salvo `{ includeClaimed: true }` (el contador del menú y el Panel cuentan pendientes). `apiFetch`: sin red reintenta los GET una vez y muestra mensajes en castellano (nada de "Failed to fetch"); 502-504 → "el servidor se está reiniciando".
- **Varias pestañas / cambiar de pantalla** (18 dic 2026): los errores de `apiFetch` traen `.status` (para distinguir 409). Autorizaciones/Tokens mandan `fromStatus` y descartan lecturas del polling que salieron antes del último cambio (`lastChangeAt`; si no, la orden "volvía" unos segundos). Obras sociales y Flujo guardan al salir de la pantalla/cerrar la pestaña (antes se perdía lo hecho en los últimos 0,7/1,5 s) y mandan solo lo cambiado / la versión; el Flujo muestra "se cambió desde otra pestaña" con "Cargar la versión nueva" / "Guardar la mía igual". Configuración manda solo los campos cambiados, avisa al cerrar la pestaña y muestra una barra fija "Tenés cambios sin guardar".

- **Cupo del asistente** (18 dic 2026): al 100% el asistente se pausa (backend). `components/billing/QuotaBanner.jsx` (en `LabLayout`, todas las pantallas): aviso desde el 80% (se puede cerrar) y al 100% (no se cierra) con fecha de vuelta (`tokensResetAt`) y recomendación del plan siguiente (`nextPlanName`, `quotaState` en `lib/pricing.js`). Se habla de "interacciones", no "tokens" (se confunde con los tokens de obras sociales). Se sacaron del panel/ayuda/precios los textos de "se cobra excedente".

- **Planes** (18 dic 2026): 40/100/150 por pacientes por día (Básico hasta 20, Profesional 20-50, Premium 50-150; `patientsLabel`, `teamLabel` en `lib/pricing.js`) + cuarta tarjeta "A medida" (más de 150, `components/billing/CustomPlanCard.jsx`, mailto a `CONTACT_EMAIL`) en Landing, Precios y Facturación. Desde Premium, `nextPlanName` recomienda "A medida".
- **Equipo y roles** (18 dic 2026): pantalla `LabTeam.jsx` (/dashboard/equipo, solo Admin) para invitar personas con rol (Admin / Profesional / Recepción) por link; el link se muestra una sola vez (Copiar / Enviar por WhatsApp; "Nuevo link" si se pierde). La persona lo abre en `/unirme` (`JoinTeam.jsx`, pública) y elige email y contraseña. El rol viene en el login (`labRole`, sessionStorage `zero_lab_role`) y se refresca con `/lab/me` (`myRole`) en `LabLayout`. El menú se filtra con `minRole` de `config/nav.js` (`hasLabRole` en `lib/labRoles.js`) y una URL directa a algo no permitido redirige al Panel. **Mantener `minRole` igual que `RequireLabRole` del backend.** Recepción no ve el interruptor del asistente; Profesional y Recepción no consultan la conexión de WhatsApp en el Panel ni ven el botón de Facturación del aviso de cupo.

## Celular (26 dic 2026)

Por debajo de 1024 px (`useIsMobile()`, mismo corte que el menú lateral) el panel usa **vistas propias** en `components/mobile/`; la compu no cambia. No meter clases `sm:` para "arreglar el celular" en el JSX de la compu: tocar la vista `Mobile*`.

- **Patrón**: la página conserva estado y handlers y, después de todos los hooks, `if (isMobile) return <MobileX …/>`. `LabLayout` recibe `mobileTitle` y `mobileDetail={{ key, title, actions, onBack, content }}` y dibuja `MobileShell` (encabezado de un renglón + barra de abajo `MOBILE_TABS`: Inicio, Atención, Órdenes, Tokens, Más). "Más" es `LabMore.jsx` (/dashboard/mas). "Autorizaciones" se llama "Órdenes" en el celular.
- **Lista → detalle → hojas viven en la URL** (`?ver=`, `?hoja=`, `?seccion=`, `?rama=`, `?metricas`) con `useScreenParams()`, así "Atrás" del teléfono los cierra. `swap` = cambiar sin sumar paso; `closeAll` después de una acción que saca el ítem; `useCloseWhenMissing` si el ítem desaparece.
- **Botones fijos abajo**: `<MobileFooter>` (portal: usar `onClick`, no `type="submit"`). En la compu queda en su lugar con `className`.
- Piezas: `ui.jsx` (`Row`, `Tabs`, `DataRow`, `SearchBar`, `IconButton`…). `Modal` es una hoja desde abajo en el celular. Clases `m-flat` / `m-hide`: tarjeta sin marco / texto oculto dentro de un detalle de celular.
- Después de tomar/cargar/autorizar llamar `notifyPendingChanged()` para refrescar los numeritos de la barra.
- Criterio: un dato por renglón, explicaciones detrás de "?", nada tocable de menos de 44 px, casi todo en una pantalla.

## UX / diseño

Se hizo una revisión completa contra investigación de UX actual (Nielsen Norman, comparativas de ManyChat/Landbot/Typebot/Gallabox, guías de dashboards SaaS) el 28 sep 2026: la conclusión fue que la app **ya sigue bien la mayoría de las buenas prácticas** (semáforo de estado con CTA accionable en el Panel, ayuda progresiva detrás de botones "?", estados vacíos en todos los gráficos, un solo color de acento, grillas responsive). No hacer un rediseño visual grande sin que el dueño dé una dirección concreta (paleta, layout, qué pantalla puntual) — no hay pedido pendiente de eso, ya se le avisó y no pidió más por ahora.

Gaps puntuales que sí se arreglaron: checklist de Obras Sociales (arriba) y un ejemplo desactualizado en `FlowTutorial` (`FlowBuilder.jsx`) que mencionaba ramas de PAMI/OSDE/DAMSU que ya no existen.
