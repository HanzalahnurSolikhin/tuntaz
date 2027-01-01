import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const resendApiKey = Deno.env.get("RESEND_API_KEY") ?? "";
const webhookSecret = Deno.env.get("TUNTAZ_WEBHOOK_SECRET") ?? "";
const mailFrom = Deno.env.get("TUNTAZ_MAIL_FROM") ?? "";

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!webhookSecret || request.headers.get("x-tuntaz-webhook-secret") !== webhookSecret) {
    return Response.json({ error: "Unauthorized webhook" }, { status: 401 });
  }
  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !mailFrom) {
    return Response.json({ error: "Email function secrets are incomplete" }, { status: 500 });
  }

  const event = await request.json();
  const taskRow = event.record ?? event.old_record ?? {};
  const task = taskRow.payload ?? {};
  const taskTitle = String(task.title || taskRow.id || "Task Tuntaz");
  const project = String(task.project || "Tanpa project");
  const eventLabel = event.type === "INSERT" ? "Task baru" : event.type === "DELETE" ? "Task dihapus" : "Task diperbarui";
  const recipientsClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: members, error } = await recipientsClient.from("tuntaz_members").select("email");
  if (error) return Response.json({ error: "Could not load notification recipients" }, { status: 500 });
  const recipients = [...new Set((members ?? []).map((member) => String(member.email).trim().toLowerCase()).filter(Boolean))];
  if (!recipients.length) return Response.json({ skipped: true, reason: "No Tuntaz members" });

  const detail = [
    `${eventLabel} di Tuntaz`,
    "",
    `Project: ${project}`,
    `Task: ${taskTitle}`,
    `PIC: ${task.owner || "Belum ditentukan"}`,
    `Status: ${task.status || (event.type === "DELETE" ? "Dihapus" : "—")}`,
    `Progress: ${Number.isFinite(Number(task.progress)) ? `${task.progress}%` : "—"}`,
    "",
    "Buka Tuntaz: https://tuntaz-one.vercel.app/",
  ].join("\n");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendApiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: mailFrom,
      to: mailFrom,
      bcc: recipients,
      subject: `[Tuntaz] ${eventLabel}: ${taskTitle}`,
      text: detail,
    }),
  });
  if (!response.ok) return Response.json({ error: "Email provider rejected notification" }, { status: 502 });
  return Response.json({ sent: true, recipientCount: recipients.length });
});
