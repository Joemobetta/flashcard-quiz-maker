export async function onRequestGet({ params, env }) {
  if (!env.QUIZ_KV) {
    return Response.json({ error: "QUIZ_KV binding not configured" }, { status: 500 });
  }
  const id = String(params.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  const quiz = await env.QUIZ_KV.get(`quiz:${id}`, "json");
  if (!quiz) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json({ quiz });
}

export async function onRequestDelete({ params, env }) {
  if (!env.QUIZ_KV) {
    return Response.json({ error: "QUIZ_KV binding not configured" }, { status: 500 });
  }
  const id = String(params.id || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  await env.QUIZ_KV.delete(`quiz:${id}`);
  const index = (await env.QUIZ_KV.get("library:index", "json")) || [];
  const next = index.filter((q) => q.id !== id);
  await env.QUIZ_KV.put("library:index", JSON.stringify(next));

  return Response.json({ ok: true });
}
