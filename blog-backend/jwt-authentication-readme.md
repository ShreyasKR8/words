# JWT Authentication — Words Blog API

A reference for understanding how Passport Local, Passport JWT, Express and a separate React frontend work together. The examples assume ESM, Prisma with an integer user ID, bcrypt-hashed passwords, and Bearer tokens. Adapt the Prisma import and field names to your project.

## 1. The mental model

| Component | Responsibility |
| --- | --- |
| `passport-local` | Verify username and password during login |
| `jsonwebtoken` (`jwt.sign`) | Create a signed token after successful login |
| React frontend | Receive, retain and explicitly attach the token to future requests |
| `passport-jwt` | Extract and verify the token on protected requests |
| `req.user` | The authenticated user for the current request |
| `req.isAuthenticated()` | Check whether Passport has already authenticated the current request |

**The JWT is not automatically sent by the browser when using the Authorization header.** The frontend must attach it. The Local Strategy and JWT Strategy do not replace each other.

## 2. Complete flow

```mermaid
sequenceDiagram
    participant C as React client
    participant A as Express API
    participant L as Passport Local
    participant D as Database
    participant J as Passport JWT
    C->>A: POST /auth/login (username, password)
    A->>L: authenticate("local")
    L->>D: Find user
    D-->>L: User with password hash
    L->>L: Verify password with bcrypt
    L-->>A: done(null, user) → req.user
    A->>A: loginPost → jwt.sign()
    A-->>C: 200 JSON { token }
    C->>C: Retain token
    Note over C,A: Login request is finished; no login session
    C->>A: POST /api/posts (Authorization: Bearer token)
    A->>J: authenticate("jwt")
    J->>J: Extract and verify token signature and expiry
    J->>D: Find user using payload.sub
    D-->>J: User
    J-->>A: done(null, user) → req.user
    A->>A: createPost using req.user.id
    A-->>C: 201 Created
```

## 3. Backend setup

Install the relevant packages if they are not already installed:

```bash
npm install passport passport-local passport-jwt jsonwebtoken bcrypt
```

Set `JWT_SECRET` to a strong, randomly generated secret in your backend environment. Never commit it or expose it to React. Load your environment variables before configuring Passport, and fail startup if the secret is missing.

### `config/passport.js`

```js
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import bcrypt from "bcrypt";
import prisma from "../db/prisma.js"; // Adjust to your actual Prisma import

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("JWT_SECRET is missing");

passport.use(new LocalStrategy(async (username, password, done) => {
    try {
        const user = await prisma.user.findUnique({
            where: { userName: username }
        });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return done(null, false);
        }

        // Do not expose the password hash to later controllers.
        const { password: passwordHash, ...safeUser } = user;
        return done(null, safeUser);
    } catch (error) {
        return done(error);
    }
}));

passport.use(new JwtStrategy({
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: secret,
    algorithms: ["HS256"]
}, async (payload, done) => {
    try {
        // sub is a string; Prisma's User.id is an integer in Words.
        const id = Number(payload.sub);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return done(null, false);
        }

        const user = await prisma.user.findUnique({
            where: { id },
            select: { id: true, userName: true }
        });

        if (!user) return done(null, false);
        return done(null, user);
    } catch (error) {
        return done(error);
    }
}));
```

The example assumes the database password hash field is called `password`. If your request body sends `userName` instead of `username`, configure Local Strategy's `usernameField` option accordingly.

The JWT Strategy callback only runs after Passport JWT has successfully verified the token. The database lookup is a choice in this implementation: it ensures the user still exists. A deleted user therefore cannot authenticate even if their token has not expired.

### `app.js`

```js
import express from "express";
import passport from "passport";
import "./config/passport.js";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(passport.initialize());

// Mount your routers after the middleware.
```

No `express-session`, `passport.session()`, `serializeUser()` or `deserializeUser()` is required for this JWT-only setup.

## 4. Login: verify credentials, then issue a token

### `authRouter.js`

```js
authRouter.post(
    "/login",
    passport.authenticate("local", { session: false }),
    loginPost
);
```

- Passport executes the Local Strategy.
- `done(null, user)` causes Passport to populate `req.user` and proceed to `loginPost`.
- `done(null, false)` produces a 401 response by default; `loginPost` never runs.
- `done(error)` forwards the error to Express.
- `session: false` disables persistent Passport login sessions, **not** `req.user`.

### `authController.js`

```js
import jwt from "jsonwebtoken";

export const loginPost = (req, res, next) => {
    try {
        const token = jwt.sign(
            { sub: String(req.user.id) },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        return res.status(200).json({ token });
    } catch (error) {
        return next(error);
    }
};
```

### What exactly does `jwt.sign()` do?

It creates a signed token with three dot-separated parts:

```text
header.payload.signature
```

The decoded payload might look like:

```json
{
    "sub": "8",
    "iat": 1798300800,
    "exp": 1798304400
}
```

- `sub`: subject, the user ID that you chose to include.
- `iat`: issued-at time (Unix seconds).
- `exp`: expiration time (Unix seconds).
- Signature: calculated over the encoded header and payload using the secret and signing algorithm.

The payload is encoded, not encrypted. Anyone holding the token can read it, but changing its contents invalidates the signature unless they can sign it again with the secret. Never put passwords or private information in the payload.

`jwt.sign()` does not authenticate a user, query the database, store the token or set `req.user`. It just returns a signed token string. The Local Strategy has already verified the credentials.

## 5. Frontend: where the token goes

This is the part you must explicitly implement. Passport does not run in React and does not attach tokens to browser requests.

### Login

```js
const API_URL = "http://localhost:3000";

async function login(username, password) {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
    });

    if (!response.ok) throw new Error("Login failed");
    const { token } = await response.json();
    return token;
}
```

Retain the returned token in frontend memory, for example via React state in an authentication context. In-memory storage is a simple learning choice: reloading the page loses the token, and JavaScript-accessible tokens still have XSS risks. This example intentionally does not implement persistent login or refresh tokens.

### Subsequent requests

```js
async function createPost(token, title, content) {
    const response = await fetch(`${API_URL}/api/posts`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title, content })
    });

    if (response.status === 401) {
        // Clear auth state and navigate to login from the React UI.
        return { unauthorized: true };
    }
    if (!response.ok) throw new Error("Could not create post");
    return response.json();
}
```

The important line is `Authorization: Bearer ...`. The client must attach the token to **every request that needs it**. You can later centralize this in an API helper instead of repeating it.

If React and Express are served from different origins, configure Express CORS for your trusted frontend origin (including the Authorization header and required methods). Use HTTPS in production.

## 6. Backend: authenticate protected requests

### `authMiddleware.js`

```js
import passport from "passport";

export const isAuthenticated = passport.authenticate(
    "jwt", { session: false }
);
```

### `postsRouter.js`

```js
postsRouter.post("/", isAuthenticated, createPost);
```

What happens before `createPost` executes?

1. Extract the token from the Authorization header using `ExtractJwt.fromAuthHeaderAsBearerToken()`.
2. Verify the signature and expiration using the configured secret and algorithm.
3. Pass the decoded payload to your JWT Strategy callback.
4. Look up the user using `payload.sub`.
5. Call `done(null, user)` and let Passport populate `req.user`.
6. Execute `createPost`. Use `req.user.id` as the author ID rather than trusting an author ID sent by the client.

A missing, expired, invalid or rejected token returns 401 by default. A valid token does not automatically authorize every action: for example, you must separately verify that a user owns a post before allowing its deletion (403 or an appropriate 404 if denied).

## 7. Why `req.isAuthenticated()` alone is not enough

```js
req.isAuthenticated();
```

This checks existing authentication state, usually whether Passport has populated `req.user`. It does **not** extract or verify a token.

In a session application, `passport.session()` normally populates `req.user` on incoming requests. In the JWT application, the JWT middleware does this for protected requests. After successful JWT authentication, an extra `req.isAuthenticated()` check is redundant.

Note the difference between your middleware named `isAuthenticated` and Passport's method `req.isAuthenticated()` — they are not the same function.

## 8. Sessions vs JWT (Bearer header)

| Topic | Session-based (FileDock) | JWT-based (Words) |
| --- | --- | --- |
| First login | Local Strategy | Local Strategy |
| Credential returned | Session ID cookie | JWT in JSON |
| Client storage | Browser cookie handling | Frontend explicitly retains token |
| Client sends credential | Cookie automatically when allowed | Frontend attaches Authorization header |
| Subsequent authentication | `passport.session()` | `passport.authenticate("jwt")` |
| Source of identity | Session data / `deserializeUser()` | Verified token / JWT verification callback |
| `req.user` populated | Yes | Yes |
| Server-side login session | Yes | Not in this setup |
| Logout | End server session | Remove token from client; existing token remains valid until expiry unless revoked |

JWTs can also be transported using HttpOnly cookies, which changes how the browser sends them and introduces cookie/CSRF considerations. That is a separate design; JWT is a token format, not a storage mechanism.

## 9. API redirects vs authentication responses

For your React frontend, let the API return 401 when authentication fails. React can then clear auth state and navigate to `/login` using its router. A redirect returned to a fetch request does not automatically navigate the browser page.

## 10. Testing without React yet

You can manually simulate the client with curl. Assuming the routes are mounted as shown and the user already exists:

```bash
# 0. If not registered
curl -X POST http://localhost:3000/auth/register \
    -d "name=optional" \  
    -d "username=yourUsername" \
    -d "email=example@gmail.com" \
    -d "password=yourpw"

# 1. Login and copy the token from the JSON response.
curl -i -X POST http://localhost:3000/auth/login \
    -H 'Content-Type: application/json' \
    -d '{"username":"shrey","password":"your-password"}'

# 2. Paste the returned token into a shell variable.
TOKEN='paste-token-here'

# 3. Try a protected request with no token (expect 401).
curl -i -X POST http://localhost:3000/api/posts \
    -H 'Content-Type: application/json' \
    -d '{"title":"Test","content":"Hello"}'

# 4. Try with the token (expect the controller to run).
curl -i -X POST http://localhost:3000/api/posts \
    -H "Authorization: Bearer $TOKEN" \
    -H 'Content-Type: application/json' \
    -d '{"title":"Test","content":"Hello"}'

# 5. Invalid token (expect 401).
curl -i -X POST http://localhost:3000/api/posts \
    -H 'Authorization: Bearer invalid-token' \
    -H 'Content-Type: application/json' \
    -d '{"title":"Test","content":"Hello"}'
```

The fourth request will only create a post if your controller, validation and database are configured correctly. These examples have not been run against your actual project.

## 11. Check your understanding

1. Why does the Local Strategy still exist when using JWTs?
2. Does `jwt.sign()` verify the user's password?
3. What happens if React receives the token but does not send it on the next request?
4. What happens if someone changes `sub` in the token without signing it again?
5. Does `req.isAuthenticated()` verify the JWT itself?
6. When does `payload.sub` become available in the JWT Strategy?
7. Why do you need to check post ownership separately from JWT authentication?

<details>
<summary>Answers</summary>

1. To verify username and password before issuing the token.
2. No, it only creates a signed token.
3. The protected request fails authentication with 401.
4. Signature verification fails.
5. No, it checks existing authentication state.
6. After Passport JWT extracts and verifies the token, it passes the decoded payload to the strategy callback.
7. Authentication establishes identity; authorization determines which operations that identity may perform.

</details>

## Remember

```text
LOGIN: credentials → Local Strategy → req.user → jwt.sign() → token
CLIENT: receive token → retain token → explicitly attach token to request
PROTECTED REQUEST: token → JWT Strategy → req.user → controller
```

Official references: [Passport Local](https://www.passportjs.org/packages/passport-local/), [Passport JWT](https://www.passportjs.org/packages/passport-jwt/), [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken), [Passport middleware](https://www.passportjs.org/concepts/authentication/middleware/).
