import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = {
  SITIO: "https://www.qcero.com.ar",
  DESTINO: "info@qcero.com.ar",
  REMITENTE: "Web Qcero <web@envios.qcero.com.ar>",
  WHATSAPP: "5493547512299",
  RESEND_API_KEY: "clave",
};

const datos = { Nombre: "Ana Pérez", Celular: "3547 123456", Zona: "Alta Gracia" };

function pedido(campos, { origen = env.SITIO, method = "POST" } = {}) {
  const body = new FormData();
  for (const [nombre, valor] of Object.entries(campos)) body.append(nombre, valor);
  return new Request("https://formulario.qcero.com.ar/", {
    method,
    headers: { Origin: origen },
    body: method === "POST" ? body : undefined,
  });
}

async function enviar(request, respuesta = () => Response.json({ id: "1" })) {
  const original = globalThis.fetch;
  const envios = [];
  globalThis.fetch = async (url, opciones) => {
    envios.push({ url, headers: opciones.headers, mail: await new Response(opciones.body).json() });
    return respuesta();
  };
  try {
    return { res: await worker.fetch(request, env), envios };
  } finally {
    globalThis.fetch = original;
  }
}

test("sends the request by mail and redirects to the thank-you page", async () => {
  const { res, envios } = await enviar(pedido({ ...datos, Color: "", Comentarios: "Dos\nventanas" }));

  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "https://www.qcero.com.ar/gracias/");
  assert.equal(envios.length, 1);
  assert.equal(envios[0].url, "https://api.resend.com/emails");
  assert.equal(envios[0].headers.Authorization, "Bearer clave");
  const { mail } = envios[0];
  assert.deepEqual(mail.to, ["info@qcero.com.ar"]);
  assert.equal(mail.subject, "Pedido de presupuesto: Ana Pérez, Alta Gracia");
  assert.match(mail.text, /Celular: 3547 123456/);
  assert.match(mail.text, /Comentarios: Dos\nventanas/);
  assert.doesNotMatch(mail.text, /Color/);
  assert.equal(mail.attachments, undefined);
});

test("attaches the uploaded file unchanged", async () => {
  const bytes = Uint8Array.from({ length: 1000 }, (_, i) => i % 256);

  const { res, envios } = await enviar(pedido({ ...datos, Planilla: new File([bytes], 'obra "1".pdf') }));

  assert.equal(res.status, 303);
  const [adjunto] = envios[0].mail.attachments;
  assert.equal(adjunto.filename, 'obra "1".pdf');
  assert.deepEqual(new Uint8Array(Buffer.from(adjunto.content, "base64")), bytes);
});

test("ignores an empty file field", async () => {
  const { envios } = await enviar(pedido({ ...datos, Planilla: new File([], "") }));

  assert.equal(envios[0].mail.attachments, undefined);
});

test("escapes HTML and keeps the subject on one line", async () => {
  const { envios } = await enviar(pedido({ ...datos, Nombre: "<b>Ana</b>\r\nBcc: x" }));

  assert.match(envios[0].mail.html, /&lt;b&gt;Ana&lt;\/b&gt;/);
  assert.doesNotMatch(envios[0].mail.html, /<b>/);
  assert.doesNotMatch(envios[0].mail.subject, /[\r\n]/);
});

test("drops bots that fill the honeypot", async () => {
  const { res, envios } = await enviar(pedido({ ...datos, _honey: "x" }));

  assert.equal(res.status, 303);
  assert.equal(envios.length, 0);
});

test("rejects missing required fields", async () => {
  const { res, envios } = await enviar(pedido({ ...datos, Celular: " " }));

  assert.equal(res.status, 400);
  assert.equal(envios.length, 0);
});

test("rejects files over 10 MB", async () => {
  const grande = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "obra.pdf");

  const { res, envios } = await enviar(pedido({ ...datos, Planilla: grande }));

  assert.equal(res.status, 413);
  assert.equal(envios.length, 0);
});

test("rejects posts from other sites", async () => {
  const { res, envios } = await enviar(pedido(datos, { origen: "https://otro.com" }));

  assert.equal(res.status, 403);
  assert.equal(envios.length, 0);
});

test("sends a plain visit to the form page", async () => {
  const { res } = await enviar(pedido({}, { method: "GET" }));

  assert.equal(res.headers.get("Location"), "https://www.qcero.com.ar/presupuesto/");
});

test("offers WhatsApp when the mail fails", async () => {
  const { res } = await enviar(pedido(datos), () => new Response("no", { status: 500 }));

  assert.equal(res.status, 502);
  assert.match(await res.text(), /wa\.me\/5493547512299/);
});

test("offers WhatsApp when the mail provider is unreachable", async () => {
  const { res } = await enviar(pedido(datos), () => { throw new Error("red"); });

  assert.equal(res.status, 502);
});
