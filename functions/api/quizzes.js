export async function onRequestGet({ env }) {
  if (!env.QUIZ_KV) {
    return Response.json({ error: "QUIZ_KV binding not configured" }, { status: 500 });
  }
  const index = (await env.QUIZ_KV.get("library:index", "json")) || [];
  return Response.json({ quizzes: index });
}

export async function onRequestPost({ request, env }) {
  if (!env.QUIZ_KV) {
    return Response.json({ error: "QUIZ_KV binding not configured" }, { status: 500 });
  }
  const body = await request.json();
  if (!body || !body.id || !body.name) {
    return Response.json({ error: "Invalid quiz payload" }, { status: 400 });
  }

  const cleanRecord = {
    id: String(body.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24),
    name: String(body.name).slice(0, 120),
    updatedAt: Number(body.updatedAt) || Date.now(),
    count: Number(body.count) || 0,
    locked: Boolean(body.locked)
  };
  if (cleanRecord.locked && body.enc) {
    cleanRecord.enc = body.enc;
  } else if (Array.isArray(body.cards)) {
    cleanRecord.cards = body.cards;
  }

  await env.QUIZ_KV.put(`quiz:${cleanRecord.id}`, JSON.stringify(cleanRecord));

  const index = (await env.QUIZ_KV.get("library:index", "json")) || [];
  const meta = {
    id: cleanRecord.id,
    name: cleanRecord.name,
    updatedAt: cleanRecord.updatedAt,
    count: cleanRecord.count,
    locked: cleanRecord.locked
  };
  const existingIdx = index.findIndex((q) => q.id === cleanRecord.id);
  if (existingIdx >= 0) {
    index[existingIdx] = meta;
  } else {
    index.unshift(meta);
  }
  await env.QUIZ_KV.put("library:index", JSON.stringify(index));

  return Response.json({ ok: true, id: cleanRecord.id });
}
