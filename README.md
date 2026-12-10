# Recipe AI (Amplify Gen 3)

React + Vite site with email sign-in (Amplify Gen 3 backend) and a small Node.js API
(`server/index.mjs`) that calls Claude on Amazon Bedrock. Amplify serves `dist/` and
routes `/api/*` to the server.

## Deploy

```bash
aws login
aws amplifygen3 create --name ai-recipe-generator
aws bedrock list-inference-profiles --type-equals SYSTEM_DEFINED --region us-east-2 \
  --query "inferenceProfileSummaries[?contains(inferenceProfileId,'claude-sonnet-4-5')].inferenceProfileArn"
aws amplifygen3 integration connect bedrock --name recipe_ai --arn <profile-arn> --env preview --env production
aws amplifygen3 deploy            # preview environment
```

## Local development

`npm run dev` (site) and `npm run dev:api` (API, reads `.env.local`). Pull a deployed
environment's values with `aws amplifygen3 var download .env.local -e preview` and add
`AMPLIFY_BACKEND_URL` / `AMPLIFY_BACKEND_PUBLISHABLE_KEY` from
`aws amplifygen3 backend info -e preview --output json`.
