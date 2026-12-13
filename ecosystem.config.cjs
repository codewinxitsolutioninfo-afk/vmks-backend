// PM2 config for a Hostinger VPS: pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [{ name: "vyasan-mukti-api", script: "dist/server.js", instances: 1, env: { NODE_ENV: "production" } }],
};
