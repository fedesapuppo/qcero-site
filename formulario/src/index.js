import { Buffer } from "node:buffer";

const MAXIMO = 10 * 1024 * 1024;
const OBLIGATORIOS = ["Nombre", "Celular", "Zona"];

const escapar = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const redirigir = (url) => new Response(null, { status: 303, headers: { Location: url } });

function aviso(status, mensaje, env) {
  const texto = encodeURIComponent("Hola, quiero pedir un presupuesto.");
  const html = `<!doctype html>
<html lang="es-AR">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>No pudimos enviar tu pedido | Qcero</title>
<body style="font:18px/1.5 system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1rem">
<h1>No pudimos enviar tu pedido</h1>
<p>${mensaje}</p>
<p><a href="https://wa.me/${env.WHATSAPP}?text=${texto}">Escribinos por WhatsApp</a></p>
<p><a href="${env.SITIO}/presupuesto/">Volver al formulario</a></p>
</body>
</html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function armarMail(campos, env) {
  const { Nombre, Zona } = Object.fromEntries(campos);
  const filas = campos
    .map(([nombre, valor]) =>
      `<tr><th align="left" valign="top" style="padding:8px 16px 8px 0">${escapar(nombre)}</th>` +
      `<td style="padding:8px 0;white-space:pre-wrap">${escapar(valor)}</td></tr>`)
    .join("");
  return {
    from: env.REMITENTE,
    to: [env.DESTINO],
    subject: `Pedido de presupuesto: ${Nombre}, ${Zona}`.replace(/\s+/g, " ").slice(0, 200),
    text: campos.map(([nombre, valor]) => `${nombre}: ${valor}`).join("\n"),
    html: `<table style="font:16px/1.4 sans-serif;border-collapse:collapse">${filas}</table>`,
  };
}

async function armarCuerpo(mail, archivo) {
  if (!archivo) return JSON.stringify(mail);
  const contenido = Buffer.from(await archivo.arrayBuffer()).toString("base64");
  const inicio = JSON.stringify(mail).slice(0, -1);
  const nombre = JSON.stringify(archivo.name || "planilla");
  return new Blob([inicio, `,"attachments":[{"filename":${nombre},"content":"`, contenido, '"}]}']);
}

async function mandar(cuerpo, env) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: cuerpo,
    });
    if (!res.ok) console.error("Resend", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("Resend", error.message);
    return false;
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return redirigir(`${env.SITIO}/presupuesto/`);
    if (request.headers.get("Origin") !== env.SITIO) return new Response(null, { status: 403 });

    const form = await request.formData();
    if (form.get("_honey")) return redirigir(`${env.SITIO}/gracias/`);

    const campos = [...form]
      .filter(([nombre, valor]) => !nombre.startsWith("_") && typeof valor === "string" && valor.trim())
      .map(([nombre, valor]) => [nombre, valor.trim().replace(/\r\n/g, "\n")]);
    const presentes = new Set(campos.map(([nombre]) => nombre));
    if (!OBLIGATORIOS.every((nombre) => presentes.has(nombre))) {
      return aviso(400, "Faltan tu nombre, tu celular o la zona de instalación.", env);
    }

    const planilla = form.get("Planilla");
    const archivo = planilla instanceof File && planilla.size > 0 ? planilla : null;
    if (archivo && archivo.size > MAXIMO) {
      return aviso(413, "La planilla supera los 10 MB. Probá con un archivo más chico o mandala por WhatsApp.", env);
    }

    const enviado = await mandar(await armarCuerpo(armarMail(campos, env), archivo), env);
    if (!enviado) return aviso(502, "Hubo un problema de nuestro lado. Escribinos por WhatsApp y te cotizamos igual.", env);
    return redirigir(`${env.SITIO}/gracias/`);
  },
};
