import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

/** The Amplify Gen 3 backend client (sign-in), created on first use. */
export function backend() {
  if (!client) {
    client = createClient(
      import.meta.env.AMPLIFY_BACKEND_URL,
      import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
      // Keep the session in a cookie on this site so /api can check who is signed in.
      { auth: { sessionStore: "cookie" } }
    );
  }
  return client;
}
