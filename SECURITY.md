# Security and deployment notes

- Keep the repository private unless the mosque approves publication of its source and assets.
- The existing ChatGPT Sites deployment is behind platform-authenticated identity headers. A generic Worker, proxy, or public server must not accept client-provided identity headers as proof of identity.
- Independently hosting requires a properly verified authentication system and role checks. Configure the owner only through a server-side secret. Never trust arbitrary `oai-authenticated-user-id` or `oai-authenticated-user-email` headers on an untrusted network.
- D1 stores data; R2 stores privately mediated media. Do not make the R2 bucket public, because the application enforces publication state and staff access.
- Review new media before it appears publicly. Follow the existing authorized imam approval workflow.
- Test migrations on a separate database before a deployment. Keep live data backups separate from this repository.
- GitHub Actions only builds and tests. A Git push does not deploy the mosque's existing site.
