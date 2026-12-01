// Datos compartidos por la guía de conexión de WhatsApp (ConnectGuide /
// ConnectPanel / WhatsAppConnect). Separados para no romper Fast Refresh.

export const SUPPORT_MAILTO =
  'mailto:zeroautoapp@gmail.com?subject=Ayuda%20para%20conectar%20mi%20WhatsApp&body=Hola%2C%20quiero%20conectar%20el%20n%C3%BAmero%3A%20%5Btu%20n%C3%BAmero%20de%20WhatsApp%20ac%C3%A1%5D%0A%0AEsto%20es%20lo%20que%20pas%C3%B3%3A%20'

// Links directos de Meta para los dos puntos obligatorios. Si Meta cambia
// las rutas, actualizar acá.
export const META_LINKS = {
  twoFactor: 'https://accountscenter.facebook.com/password_and_security/two_factor',
  securityCenter: 'https://business.facebook.com/latest/settings/security_center',
  businessInfo: 'https://business.facebook.com/latest/settings/business_info',
}

export const PREFLIGHT_ITEMS = [
  {
    id: 'two-factor',
    required: true,
    title: 'Tu Facebook tiene activada la verificación en dos pasos',
    help: 'Meta desconfía de las cuentas sin esta protección y puede bloquearlas creyendo que son un robot. Entrá al link, iniciá sesión y activala (por SMS o con una app de códigos). Tarda 2 minutos.',
    link: META_LINKS.twoFactor,
    linkLabel: 'Activar verificación en dos pasos',
  },
  {
    id: 'verified',
    required: true,
    title: 'El negocio de tu laboratorio está verificado en Meta',
    help: 'Es lo que más protege tu cuenta: Meta bloquea las cuentas comerciales sin verificar que empiezan a enviar mensajes automáticos. Entrá al link, elegí la cuenta comercial de tu laboratorio y fijate el estado. Si no está verificado, tocá "Iniciar verificación" y cargá el nombre legal EXACTO de tu constancia de ARCA (ex AFIP), la dirección y el PDF de esa constancia.',
    link: META_LINKS.securityCenter,
    linkLabel: 'Ver o iniciar la verificación del negocio',
  },
  {
    id: 'business-app',
    title: 'El número está en la app WhatsApp Business (no en el WhatsApp común)',
    help: 'Es la app con una "B" en el ícono. Si tu número está en el WhatsApp común, primero instalá WhatsApp Business en el mismo celular: te ofrece usar el mismo número y pasar los chats.',
  },
  {
    id: 'updated',
    title: 'La app está actualizada',
    help: 'Entrá a Play Store (Android) o App Store (iPhone), buscá "WhatsApp Business" y tocá "Actualizar" si aparece.',
  },
  {
    id: 'in-use',
    title: 'El número ya se usa hace algunos días',
    help: 'Con mensajes reales con pacientes. Un número recién creado y sin uso puede quedar "en revisión" por WhatsApp durante la conexión.',
  },
  {
    id: 'phone-at-hand',
    title: 'Tenés el celular de ese número en la mano',
    help: 'Vas a tener que escanear un código QR desde la app de WhatsApp Business.',
  },
  {
    id: 'facebook',
    title: 'Tenés la cuenta de Facebook del dueño o encargado del laboratorio',
    help: 'Si tu laboratorio ya tiene una cuenta comercial de Meta (la que se usa para publicidad de Facebook o Instagram), conviene usar esa.',
  },
  {
    id: 'time',
    title: 'Tenés unos 15 minutos sin apuro y buena conexión a internet',
    help: 'No cierres la ventana de Facebook a la mitad: algunos pasos tardan un poco.',
  },
]
