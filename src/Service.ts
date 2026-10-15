import * as Crypto from "crypto";

// Source
import * as model from "./Model.js";

let cookieName = "";
let validatorBearer: model.TvalidatorBearer | null = null;
let validatorBasic: model.TvalidatorBasic | null = null;
const cookieTokenObject: Record<string, string> = {};

const cookieTokenRead = (request: model.Irequest): string => {
    const cookie = request.cookies[cookieName];

    return cookie ? cookie : "";
};

const responseUnauthorized = (response: model.Iresponse, message: string): void => {
    response.status(401).send({ response: { stdout: "", stderr: message } });
};

export const setCookieName = (value: string): void => {
    cookieName = value;
};

export const setValidatorBearer = (callback: model.TvalidatorBearer): void => {
    validatorBearer = callback;
};

export const setValidatorBasic = (callback: model.TvalidatorBasic): void => {
    validatorBasic = callback;
};

export const writeCookie = (identity: string, response: model.Iresponse): string => {
    const tokenLength = 64;

    const token = Crypto.randomBytes(tokenLength).toString("hex");

    cookieTokenObject[token] = identity;

    response.cookie(cookieName, token, { httpOnly: true, secure: true });

    return token;
};

export const writeIdentity = (request: model.Irequest, identity: string): string => {
    const cookieToken = cookieTokenRead(request);

    if (cookieToken === "" || !Object.hasOwn(cookieTokenObject, cookieToken)) {
        return "";
    }

    cookieTokenObject[cookieToken] = identity;

    return cookieToken;
};

export const deleteCookie = (request: model.Irequest, response: model.Iresponse): void => {
    const cookieToken = cookieTokenRead(request);

    if (cookieToken !== "") {
        delete cookieTokenObject[cookieToken];

        response.cookie(cookieName, "", { expires: new Date(0) });
    }
};

export const readIdentity = (response: model.Iresponse): string => {
    return response.locals["authenticationIdentity"] as string;
};

export const checkCookie = (cookieHeader: string | undefined): boolean => {
    if (typeof cookieHeader !== "string") {
        return false;
    }

    const cookieList = cookieHeader.split(";");

    for (let a = 0; a < cookieList.length; a++) {
        const cookie = cookieList[a].trim();
        const separatorIndex = cookie.indexOf("=");

        if (separatorIndex !== -1 && cookie.substring(0, separatorIndex) === cookieName) {
            const cookieToken = cookie.substring(separatorIndex + 1);

            return cookieToken !== "" && Object.hasOwn(cookieTokenObject, cookieToken);
        }
    }

    return false;
};

export const authenticationMiddleware = async (request: model.Irequest, response: model.Iresponse, next: (error?: Error) => void): Promise<void> => {
    const cookieToken = cookieTokenRead(request);
    const authorization = request.headers["authorization"];

    let identity = "";

    if (cookieToken !== "") {
        if (!Object.hasOwn(cookieTokenObject, cookieToken)) {
            responseUnauthorized(response, "Unauthorized cookie.");

            return;
        }

        identity = cookieTokenObject[cookieToken];
    } else if (typeof authorization === "string" && authorization.startsWith("Bearer ")) {
        const token = authorization.substring(7).trim();

        if (!validatorBearer || token === "") {
            responseUnauthorized(response, "Unauthorized bearer.");

            return;
        }

        identity = await validatorBearer(token);

        if (identity === "") {
            responseUnauthorized(response, "Unauthorized bearer.");

            return;
        }
    } else if (typeof authorization === "string" && authorization.startsWith("Basic ")) {
        const credential = Buffer.from(authorization.substring(6).trim(), "base64").toString();
        const separatorIndex = credential.indexOf(":");
        const username = separatorIndex === -1 ? "" : credential.substring(0, separatorIndex);
        const password = separatorIndex === -1 ? "" : credential.substring(separatorIndex + 1);

        if (!validatorBasic || username === "" || password === "") {
            responseUnauthorized(response, "Unauthorized basic.");

            return;
        }

        identity = await validatorBasic(username, password);

        if (identity === "") {
            responseUnauthorized(response, "Unauthorized basic.");

            return;
        }
    } else {
        responseUnauthorized(response, "Require authorization.");

        return;
    }

    response.locals["authenticationIdentity"] = identity;

    next();
};

export const identityMiddleware = (headerName: string): model.Tmiddleware => {
    return (request: model.Irequest, response: model.Iresponse, next: (error?: Error) => void): void => {
        const value = request.headers[headerName];

        if (typeof value !== "string" || value === "" || value !== readIdentity(response)) {
            responseUnauthorized(response, "Unauthorized identity.");

            return;
        }

        next();
    };
};
