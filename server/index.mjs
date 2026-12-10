// API server for the recipe generator. Amplify Gen 3 runs it through the
// Node.js adapter: requests under /api come here, everything else is served
// from the Vite build in dist/.
import { createServer } from "node:http";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { generateText } from "ai";

const MAX_BODY_BYTES = 10 * 1024;
const MAX_INGREDIENTS_CHARS = 500;

let model;
function getModel() {
  if (!model) {
    const bedrock = createAmazonBedrock({
      region: process.env.BEDROCK_REGION,
      credentialProvider: fromNodeProviderChain(),
    });
    // BEDROCK_MODEL_ID comes from the Bedrock integration when it pins a model
    // (--arn); otherwise set AI_MODEL_ID yourself with `aws amplifygen3 var set`.
    const modelId = process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID;
    if (!modelId) throw new Error("No Bedrock model configured (BEDROCK_MODEL_ID / AI_MODEL_ID)");
    model = bedrock(modelId);
  }
  return model;
}

async function getSignedInUser(req) {
  const auth = createServerAuth({
    baseUrl: `${process.env.AMPLIFY_BACKEND_URL}/auth`,
    publishableKey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
    cookies: req.headers.cookie ?? "",
  });
  const { data } = await auth.getUser();
  return data.user;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request body too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

async function handleRecipe(req, res) {
  const user = await getSignedInUser(req);
  if (!user) return send(res, 401, { error: "Please sign in to generate recipes." });

  const { ingredients } = await readJson(req);
  const text = typeof ingredients === "string" ? ingredients.trim() : "";
  if (!text) return send(res, 400, { error: "Enter at least one ingredient." });
  if (text.length > MAX_INGREDIENTS_CHARS) {
    return send(res, 400, { error: `Keep the ingredient list under ${MAX_INGREDIENTS_CHARS} characters.` });
  }

  const { text: recipe } = await generateText({
    model: getModel(),
    prompt: `Suggest a recipe idea using these ingredients: ${text}.`,
    maxOutputTokens: 1000,
  });
  return send(res, 200, { body: recipe });
}

const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    if (pathname === "/api/recipe" && req.method === "POST") return await handleRecipe(req, res);
    if (pathname === "/api/health") return send(res, 200, { ok: true });
    return send(res, 404, { error: "Not found" });
  } catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, err.status ?? 500, { error: err.status ? err.message : "Something went wrong generating the recipe." });
  }
});

server.listen(Number(process.env.PORT ?? 3001), process.env.HOST ?? "127.0.0.1", () => {
  console.log(`API listening on ${process.env.HOST ?? "127.0.0.1"}:${process.env.PORT ?? 3001}`);
});
