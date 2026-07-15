// Supabase Edge Function: manage-farmer
// Handles: create farmer auth account + DB row, delete farmer auth account + DB row
// Requires: caller must be authenticated as admin (verified via JWT)
// Environment: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
//              are auto-injected by Supabase — no manual secret setting needed.

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // ── 1. Verify caller is authenticated ─────────────────────
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Unauthorized — missing Authorization header" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Admin client — bypasses RLS (uses service role)
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Caller client — uses the caller's JWT
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify the caller's JWT
    const {
      data: { user },
      error: userErr,
    } = await callerClient.auth.getUser();

    if (userErr || !user) {
      return json({ error: "Unauthorized — invalid token" }, 401);
    }

    // ── 2. Verify caller is admin ──────────────────────────────
    const { data: callerFarmer, error: roleErr } = await adminClient
      .from("farmers")
      .select("role")
      .eq("id", user.id)
      .single();

    if (roleErr || !callerFarmer || callerFarmer.role !== "admin") {
      return json({ error: "Forbidden — admin access required" }, 403);
    }

    // ── 3. Parse request body ──────────────────────────────────
    const body = await req.json();
    const { action } = body;

    // ── ACTION: create ─────────────────────────────────────────
    if (action === "create") {
      const { username, password, farmerData } = body;

      if (!username || !password || !farmerData) {
        return json({ error: "Missing required fields: username, password, farmerData" }, 400);
      }

      const fakeEmail = `${username.trim().toLowerCase()}@pesticide.local`;

      // Create Supabase Auth user
      const { data: authData, error: authErr } =
        await adminClient.auth.admin.createUser({
          email: fakeEmail,
          password,
          email_confirm: true, // skip confirmation email
        });

      if (authErr) {
        return json({ error: authErr.message }, 400);
      }

      const userId = authData.user.id;

      // Insert farmer record using the auth user's UUID as primary key
      const { error: insertErr } = await adminClient.from("farmers").insert({
        id: userId,
        username: username.trim().toLowerCase(),
        role: "farmer",
        registered_date: new Date().toISOString(),
        ...farmerData,
      });

      if (insertErr) {
        // Rollback: remove the auth user we just created
        await adminClient.auth.admin.deleteUser(userId);
        return json({ error: insertErr.message }, 400);
      }

      return json({ success: true, userId });
    }

    // ── ACTION: delete ─────────────────────────────────────────
    if (action === "delete") {
      const { farmerId } = body;

      if (!farmerId) {
        return json({ error: "Missing required field: farmerId" }, 400);
      }

      // Delete farmer row (ON DELETE CASCADE handles entries + pending_edits)
      const { error: deleteErr } = await adminClient
        .from("farmers")
        .delete()
        .eq("id", farmerId);

      if (deleteErr) {
        return json({ error: deleteErr.message }, 400);
      }

      // Delete Auth user — non-fatal if this fails
      const { error: authDeleteErr } =
        await adminClient.auth.admin.deleteUser(farmerId);
      if (authDeleteErr) {
        console.error("Warning: failed to delete auth user:", authDeleteErr.message);
      }

      return json({ success: true });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    console.error("Edge function error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
