export function devAuth(req, _res, next) {
    const DEMO_USER_ID = process.env.DEMO_USER_ID || "demo-educator";
    req.userId = req.header("x-user-id") || DEMO_USER_ID;
    next();
}
