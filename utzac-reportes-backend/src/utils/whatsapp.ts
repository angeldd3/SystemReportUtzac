// ============================================
// WHATSAPP.TS
//
// Envío de alertas por WhatsApp.
//
// Proveedores soportados (variable WHATSAPP_PROVIDER):
//
//   meta    → WhatsApp Cloud API de Meta
//             WHATSAPP_META_TOKEN
//             WHATSAPP_META_PHONE_NUMBER_ID
//             WHATSAPP_META_TEMPLATE        (opcional)
//             WHATSAPP_META_TEMPLATE_LANG   (opcional, es_MX)
//
//   twilio  → Twilio (sandbox o número aprobado)
//             TWILIO_ACCOUNT_SID
//             TWILIO_AUTH_TOKEN
//             TWILIO_WHATSAPP_FROM  (ej. +14155238886)
//
//   (vacío) → Las alertas no se envían; solo se
//             escriben en la consola de Strapi.
//
// Otras variables:
//   WHATSAPP_ADMIN_NUMBERS          números extra de administradores,
//                                   separados por coma
//   WHATSAPP_DEFAULT_COUNTRY_CODE   lada que se antepone a números
//                                   de 10 dígitos (por defecto 52)
//
// Los envíos nunca lanzan errores hacia el
// controlador: si WhatsApp falla, el reporte se
// guarda igual y el error queda en la consola.
// ============================================

const USER_UID = 'plugin::users-permissions.user';

type Provider = 'meta' | 'twilio' | 'disabled';

const provider = (): Provider => {
  const value = (process.env.WHATSAPP_PROVIDER || '').trim().toLowerCase();
  if (value === 'meta' || value === 'twilio') return value;
  return 'disabled';
};

// Deja solo dígitos y agrega la lada si el
// número tiene 10 dígitos (formato México).
export const normalizePhone = (raw?: string | null): string | null => {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) {
    const cc = (process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '52').replace(/\D/g, '');
    return cc + digits;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
};

async function sendMeta(to: string, body: string, templateParams: string[]): Promise<void> {
  const token = process.env.WHATSAPP_META_TOKEN;
  const phoneId = process.env.WHATSAPP_META_PHONE_NUMBER_ID;
  if (!token || !phoneId) {
    throw new Error('Faltan WHATSAPP_META_TOKEN o WHATSAPP_META_PHONE_NUMBER_ID en .env');
  }

  const template = process.env.WHATSAPP_META_TEMPLATE;
  const payload = template
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_META_TEMPLATE_LANG || 'es_MX' },
          components: [
            {
              type: 'body',
              parameters: templateParams.map((text) => ({ type: 'text', text })),
            },
          ],
        },
      }
    : {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { preview_url: false, body },
      };

  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Meta respondió ${res.status}: ${await res.text()}`);
  }
}

async function sendTwilio(to: string, body: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = normalizePhone(process.env.TWILIO_WHATSAPP_FROM);
  if (!sid || !authToken || !from) {
    throw new Error('Faltan TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN o TWILIO_WHATSAPP_FROM en .env');
  }

  const form = new URLSearchParams({
    From: `whatsapp:+${from}`,
    To: `whatsapp:+${to}`,
    Body: body,
  });

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(`${sid}:${authToken}`).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });

  if (!res.ok) {
    throw new Error(`Twilio respondió ${res.status}: ${await res.text()}`);
  }
}

// Envía un mensaje a una lista de números.
// templateParams solo se usa con plantillas de Meta.
export async function sendWhatsApp(
  phones: Array<string | null | undefined>,
  body: string,
  templateParams: string[] = [body]
): Promise<void> {
  const numbers = Array.from(
    new Set(phones.map(normalizePhone).filter((p): p is string => Boolean(p)))
  );

  if (numbers.length === 0) {
    strapi.log.warn('[WhatsApp] No hay números de destino registrados; alerta no enviada.');
    return;
  }

  const current = provider();

  for (const to of numbers) {
    if (current === 'disabled') {
      strapi.log.info(`[WhatsApp desactivado] Para +${to}:\n${body}`);
      continue;
    }
    try {
      if (current === 'meta') await sendMeta(to, body, templateParams);
      else await sendTwilio(to, body);
      strapi.log.info(`[WhatsApp] Alerta enviada a +${to}`);
    } catch (error) {
      strapi.log.error(`[WhatsApp] No se pudo enviar a +${to}: ${(error as Error).message}`);
    }
  }
}

// ── Destinatarios ────────────────────────────────────────────────

export async function getAdminPhones(): Promise<string[]> {
  const admins = await strapi.db.query(USER_UID).findMany({
    where: { role: { type: 'administrador' }, blocked: false },
    select: ['telefono'],
  });

  const extra = (process.env.WHATSAPP_ADMIN_NUMBERS || '')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean);

  return [...admins.map((a: any) => a.telefono).filter(Boolean), ...extra];
}

export async function getUserPhone(userId?: number | null): Promise<string | null> {
  if (!userId) return null;
  const user = await strapi.db.query(USER_UID).findOne({
    where: { id: userId },
    select: ['telefono'],
  });
  return user?.telefono ?? null;
}

// ── Mensajes ─────────────────────────────────────────────────────

const ubicacion = (r: any): string => {
  const edificio = r?.edificio?.nombre || r?.edificio?.clave || 'Sin edificio';
  const depto = r?.departamento?.nombre;
  return depto ? `${edificio} / ${depto}` : edificio;
};

const recortar = (text: string, max = 300): string =>
  text && text.length > max ? `${text.slice(0, max - 1)}…` : text || '';

const appUrl = (): string => (process.env.FRONTEND_URL ? `\n${process.env.FRONTEND_URL}` : '');

// Alerta al Administrador: nuevo reporte levantado.
export function notifyNewReport(report: any): void {
  void (async () => {
    try {
      const phones = await getAdminPhones();
      const body =
        `🔔 *Nuevo reporte de falla*\n` +
        `Folio: ${report.folio}\n` +
        `Ubicación: ${ubicacion(report)}\n` +
        `Tipo de activo: ${report.tipo_activo}\n` +
        `Reporta: ${report?.reportante?.username ?? 'N/D'}\n` +
        `Falla: ${recortar(report.descripcion_falla)}\n` +
        `Asigna un técnico desde el sistema.` +
        appUrl();
      await sendWhatsApp(phones, body, [
        report.folio,
        ubicacion(report),
        recortar(report.descripcion_falla, 120),
      ]);
    } catch (error) {
      strapi.log.error(`[WhatsApp] notifyNewReport: ${(error as Error).message}`);
    }
  })();
}

// Alerta al Técnico: se le asignó un reporte.
export function notifyAssignment(report: any): void {
  void (async () => {
    try {
      const phone = await getUserPhone(report?.tecnico_asignado?.id);
      const body =
        `🛠️ *Reporte asignado*\n` +
        `Folio: ${report.folio}\n` +
        `Ubicación: ${ubicacion(report)}\n` +
        `Tipo de activo: ${report.tipo_activo}\n` +
        `Falla: ${recortar(report.descripcion_falla)}\n` +
        `Consulta el detalle en "Mis reportes".` +
        appUrl();
      await sendWhatsApp([phone], body, [
        report.folio,
        ubicacion(report),
        recortar(report.descripcion_falla, 120),
      ]);
    } catch (error) {
      strapi.log.error(`[WhatsApp] notifyAssignment: ${(error as Error).message}`);
    }
  })();
}

// Alerta al Usuario: su reporte quedó resuelto y
// debe validar la conformidad.
export function notifyResolved(report: any): void {
  void (async () => {
    try {
      const phone = await getUserPhone(report?.reportante?.id);
      const body =
        `✅ *Reporte resuelto*\n` +
        `Folio: ${report.folio}\n` +
        `Ubicación: ${ubicacion(report)}\n` +
        `Entra al sistema para validar la conformidad del servicio.` +
        appUrl();
      await sendWhatsApp([phone], body, [report.folio, ubicacion(report), 'Resuelto']);
    } catch (error) {
      strapi.log.error(`[WhatsApp] notifyResolved: ${(error as Error).message}`);
    }
  })();
}
