# Cloud SQL connection test

Open the page and click **Test connection**. The Next.js server connects to PostgreSQL, runs `SELECT CURRENT_TIMESTAMP`, and returns the database time. Credentials stay on the server. An existing database and a login are all the query requires.

## Run locally

1. Enable the Cloud SQL Admin API, give your Google account the Cloud SQL Client role, and install the Google Cloud CLI and Cloud SQL Auth Proxy v2. [Google setup guide](https://docs.cloud.google.com/sql/docs/postgres/connect-auth-proxy)
2. Start the proxy in one terminal, replacing the instance connection name from the Cloud SQL overview page.

   ```sh
   gcloud auth application-default login
   cloud-sql-proxy --port 5432 PROJECT:REGION:INSTANCE
   ```

   For a private-IP-only instance, run the proxy from a machine with access to its VPC and add `--private-ip`.
3. In the project directory, run `cp .env.example .env.local`. Set `DATABASE_URL` in that file using your PostgreSQL username, password, and database name. Percent-encode special characters in credentials.

   ```dotenv
   DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/DATABASE
   ```
4. Run `npm ci` and `npm run dev`, then open [localhost:3000](http://localhost:3000) and click **Test connection**.

## Cloud Run

Deploy with the included Dockerfile and supply `DATABASE_URL` as a runtime secret. The existing `mornlark-git` service uses its bundled CA for direct private-IP connections. For a service using Cloud Run’s built-in Cloud SQL connection, attach the instance, grant the service account the Cloud SQL Client role, and use its mounted socket. [Cloud Run connection guide](https://docs.cloud.google.com/sql/docs/postgres/connect-run)

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@localhost/DATABASE?host=/cloudsql/PROJECT:REGION:INSTANCE
```
