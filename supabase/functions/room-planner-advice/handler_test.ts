import { handleRequest } from "./handler.ts";

function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
const syntheticSecret = "synthetic-only-cloud-test-key-not-production";
async function request(body: string, timestamp = Math.floor(Date.now() / 1000), sign = true) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(syntheticSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${nonce}.${body}`)));
  return new Request("https://example.invalid", { method: "POST", headers: { "Content-Type": "application/json", "X-Planner-Timestamp": String(timestamp), "X-Planner-Nonce": nonce, "X-Planner-Signature": sign ? Array.from(signature, (b) => b.toString(16).padStart(2, "0")).join("") : "bad" }, body });
}

Deno.test("rejects unsigned/expired requests and private or invalid geometry before inference", async () => {
  const original = Deno.env.get("SLT_PLANNER_AI_PROXY_SECRET");
  Deno.env.set("SLT_PLANNER_AI_PROXY_SECRET", syntheticSecret);
  try {
    assert((await handleRequest(await request("{}", undefined, false))).status === 403, "unsigned request accepted");
    assert((await handleRequest(await request("{}", Math.floor(Date.now() / 1000) - 120))).status === 403, "expired request accepted");
    assert((await handleRequest(await request(JSON.stringify({ geometry: { company: "synthetic-private", dataUrl: "data:image/hidden" } })))).status === 422, "PII accepted");
    const duplicate = await request("{}");
    assert((await handleRequest(duplicate.clone())).status === 422, "invalid geometry accepted");
    assert((await handleRequest(duplicate)).status === 409, "nonce replay accepted");
  } finally { if (original) Deno.env.set("SLT_PLANNER_AI_PROXY_SECRET", original); else Deno.env.delete("SLT_PLANNER_AI_PROXY_SECRET"); }
});
Deno.test("public preview rejects private fields and unrelated browser origins without inference",async()=>{
 const body=JSON.stringify({geometry:{company:"private",dataUrl:"data:image/private"}});
 assert((await handleRequest(new Request("https://example.invalid",{method:"POST",headers:{Origin:"http://localhost:8080"},body}))).status===422,"public PII accepted");
 assert((await handleRequest(new Request("https://example.invalid",{method:"POST",headers:{Origin:"https://unrelated.example"},body}))).status===403,"unrelated origin accepted");
});
