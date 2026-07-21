import http from "node:http";
import next from "next";

const args = process.argv.slice(2);
const getArgValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const port = Number(getArgValue("--port", process.env.PORT ?? "3000"));
const hostname = getArgValue("--hostname", "127.0.0.1");
const app = next({ dev: true, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

http
  .createServer((req, res) => {
    handle(req, res);
  })
  .listen(port, hostname, () => {
    console.log(`Ready on http://${hostname}:${port}`);
  });
