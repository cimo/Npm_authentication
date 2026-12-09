# Npm_authentication
Npm package, authentication middleware. Light, fast and secure.
Writed with native Typescript code and no dependencies are used.

## Pack
1. npm run build
2. Copy the file "/build/package_name-x.x.x.tgz" in the project root folder.
3. In the "package.json" file insert: "@cimo/package_name": "file:package_name-x.x.x.tgz"

## Publish
1. npm run build
2. npm login --auth-type=legacy
3. npm publish --auth-type=legacy --access public

## Installation
1. Link for npm package -> https://www.npmjs.com/package/@cimo/authentication

## Reset
1. Delete this from the root:
    - dist
    - node_modules
    - package-lock.json

## Server
- Server.ts
```
...

import { Ca } from "@cimo/authentication/dist/src/Main.js";

...

Ca.setCookieName("xxx_authentication");

Ca.setValidatorBearer(async (token: string) => {
    return token === "xxx" ? "identity" : "";
});

Ca.setValidatorBasic(async (username: string, password: string) => {
    return username === "xxx" && password === "xxx" ? "identity" : "";
});

app.use(CookieParser());

...

app.get("/login", (_, response: Express.Response) => {
    const token = Ca.writeCookie("identity", response);

    response.json({ stdout: "Token created." });
});

app.get("/verify", Ca.authenticationMiddleware, (request: Express.Request, response: Express.Response) => {
    response.json({ stdout: "Identity updated." });
});

app.get("/profile", Ca.authenticationMiddleware, (_, response: Express.Response) => {
    const identity = Ca.readIdentity(response);

    response.json({ stdout: `Authentication ok: ${identity}` });
});

app.get("/session", Ca.authenticationMiddleware, Ca.identityMiddleware("xxx-session-id"), (_, response: Express.Response) => {
    response.json({ stdout: "Identity ok." });
});

app.get("/logout", Ca.authenticationMiddleware, (request: Express.Request, response: Express.Response) => {
    Ca.deleteCookie(request, response);

    response.json({ stdout: "Token deleted." });
});

server.on("upgrade", (request: Http.IncomingMessage) => {
    const isCookieValid = Ca.checkCookie(request.headers["cookie"]);
});

...
```
